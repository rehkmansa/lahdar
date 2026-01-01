import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getCapability } from '../shared/capabilities';
import { prisma } from './db';
import { executeGitHubCapability, type GitHubCapability } from './integrations/github';

/**
 * Request schema for /execute endpoint.
 * Note: App is validated via auth middleware (API key in Authorization header)
 */
const ExecuteRequestSchema = z.object({
  endUserId: z.string().min(1, 'endUserId is required'),
  agentId: z.uuid('agentId must be a valid UUID'),
  capability: z.string().min(1, 'capability is required'),
  input: z.record(z.string(), z.unknown()),
});

type ExecuteRequest = z.infer<typeof ExecuteRequestSchema>;

interface ExecuteResponse {
  success: true;
  executionId: string;
  capability: string;
  result: unknown;
  executedAt: string;
  durationMs: number;
}

interface ExecuteErrorResponse {
  success: false;
  error: string;
  code?: string;
  details?: unknown;
}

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
          details: parseResult.error.flatten(),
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
          details: inputParseResult.error.flatten(),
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

      server.log.info({
        event: 'execution',
        executionId: execution.id,
        appId: app.id,
        endUserId: endUser.id,
        agentId: agent.id,
        capability,
        durationMs,
      });

      return {
        success: true,
        executionId: execution.id,
        capability,
        result,
        executedAt: executedAt.toISOString(),
        durationMs,
      };
    }
  );
}
