import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getCapability } from '../shared/capabilities';
import {
  ExecuteRequestSchema,
  type ExecuteRequest,
  type ExecuteResponse,
  type ExecuteErrorResponse,
} from '../shared/api';
import { prisma } from './db';
import { executeGitHubCapability, type GitHubCapability } from './integrations/github';
import { checkQuota, consumeQuota } from './services/quota';

/**
 * Extracts integration name from capability (e.g., "github.createIssue" -> "github")
 */
function getIntegrationFromCapability(capability: string): string {
  return capability.split('.')[0];
}

export async function executeRoute(server: FastifyInstance) {
  server.post<{ Body: ExecuteRequest }>(
    '/execute',
    async (request, reply): Promise<ExecuteResponse | ExecuteErrorResponse> => {
      const startTime = Date.now();

      // 1. App is already validated via auth middleware
      const app = request.app;
      if (!app) {
        reply.status(401);
        return { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' };
      }

      // 2. Validate request shape
      const parseResult = ExecuteRequestSchema.safeParse(request.body);
      if (!parseResult.success) {
        reply.status(400);
        return {
          success: false,
          error: 'Invalid request body',
          code: 'INVALID_REQUEST',
          details: z.treeifyError(parseResult.error),
        };
      }

      const { endUserId: externalUserId, agentId, capability, input } = parseResult.data;

      // 3. Verify capability exists
      const capabilityDef = getCapability(capability);
      if (!capabilityDef) {
        reply.status(404);
        return {
          success: false,
          error: `Capability '${capability}' not found`,
          code: 'CAPABILITY_NOT_FOUND',
        };
      }

      // 3.5. Check quota (rate limiting)
      const builder = await prisma.builder.findUnique({
        where: { id: app.builderId },
        select: { tier: true },
      });

      if (!builder) {
        reply.status(500);
        return {
          success: false,
          error: 'Builder not found',
          code: 'BUILDER_NOT_FOUND',
        };
      }

      const quotaCheck = await checkQuota(app.builderId, app.id, builder.tier);
      if (!quotaCheck.allowed) {
        reply.status(429);
        return {
          success: false,
          error: quotaCheck.error!,
          code: 'QUOTA_EXCEEDED',
        };
      }

      // 4. Validate agent exists and belongs to this app
      const agent = await prisma.agent.findFirst({
        where: { id: agentId, appId: app.id },
      });
      if (!agent) {
        reply.status(404);
        return {
          success: false,
          error: "Agent not found or doesn't belong to this app",
          code: 'AGENT_NOT_FOUND',
        };
      }

      // 5. Verify agent has permission for this capability
      if (!agent.allowedCapabilities.includes(capability)) {
        reply.status(403);
        return {
          success: false,
          error: `Agent '${agent.name}' is not allowed to execute '${capability}'`,
          code: 'CAPABILITY_NOT_ALLOWED',
        };
      }

      // 6. Resolve or create EndUser
      const endUser = await prisma.endUser.upsert({
        where: { appId_externalId: { appId: app.id, externalId: externalUserId } },
        create: { appId: app.id, externalId: externalUserId },
        update: {},
      });

      // 7. Get credential for this user + integration
      const integration = getIntegrationFromCapability(capability);
      const credential = await prisma.credential.findUnique({
        where: { endUserId_integration: { endUserId: endUser.id, integration } },
      });

      if (!credential) {
        reply.status(403);
        return {
          success: false,
          error: `User has not connected ${integration}. OAuth required.`,
          code: 'CREDENTIAL_MISSING',
        };
      }

      // 7.5. Verify OAuth scopes
      const requiredScopes = capabilityDef.oauthScopes;
      const hasPermission = requiredScopes.every((scope) =>
        credential.scopes.includes(scope)
      );

      if (!hasPermission) {
        const missingScopes = requiredScopes.filter(
          (s) => !credential.scopes.includes(s)
        );
        reply.status(403);
        return {
          success: false,
          error: `Missing required OAuth scopes: ${missingScopes.join(', ')}`,
          code: 'INSUFFICIENT_SCOPES',
        };
      }

      // 8. Validate input against capability's schema
      const inputParseResult = capabilityDef.inputSchema.safeParse(input);
      if (!inputParseResult.success) {
        reply.status(400);
        return {
          success: false,
          error: 'Invalid input for capability',
          code: 'INVALID_INPUT',
          details: z.treeifyError(inputParseResult.error),
        };
      }

      const validatedInput = inputParseResult.data;

      // 9. Execute capability
      let result: unknown = null;
      let status: 'success' | 'error' = 'success';
      let errorMessage: string | null = null;

      if (integration === 'github') {
        const execResult = await executeGitHubCapability(
          capability as GitHubCapability,
          validatedInput,
          credential.accessToken
        );

        if (execResult.success) {
          result = execResult.data;
        } else {
          status = 'error';
          errorMessage = execResult.error;

          const durationMs = Date.now() - startTime;

          // Log failed execution
          await prisma.execution.create({
            data: {
              appId: app.id,
              endUserId: endUser.id,
              agentId: agent.id,
              capability,
              input: validatedInput as object,
              output: undefined,
              status: 'error',
              error: errorMessage,
              durationMs,
              executedAt: new Date(),
            },
          });

          reply.status(502);
          return {
            success: false,
            error: errorMessage,
            code: execResult.code,
          };
        }
      }

      const durationMs = Date.now() - startTime;
      const executedAt = new Date();

      // 10. Log execution to database
      const execution = await prisma.execution.create({
        data: {
          appId: app.id,
          endUserId: endUser.id,
          agentId: agent.id,
          capability,
          input: validatedInput as object,
          output: result ? (result as object) : undefined,
          status,
          error: errorMessage,
          durationMs,
          executedAt,
        },
      });

      // 11. Consume quota (increment usage counters)
      await consumeQuota(app.builderId, app.id);

      server.log.info({
        event: 'execution',
        executionId: execution.id,
        appId: app.id,
        endUserId: endUser.id,
        agentId: agent.id,
        capability,
        durationMs,
        quotaRemaining: quotaCheck.remaining! - 1,
      });

      return {
        success: true,
        executionId: execution.id,
        capability,
        result,
        executedAt: executedAt.toISOString(),
        durationMs,
        quotaRemaining: quotaCheck.remaining! - 1,
      };
    }
  );
}
