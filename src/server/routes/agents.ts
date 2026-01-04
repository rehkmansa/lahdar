import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db";
import { listCapabilities } from "../../shared/capabilities";

const validCapabilities = listCapabilities().map((c) => c.name);

const CreateAgentSchema = z.object({
  name: z.string().min(1),
  allowedCapabilities: z.array(z.string()).min(1),
});

const UpdateAgentSchema = z.object({
  name: z.string().min(1).optional(),
  allowedCapabilities: z.array(z.string()).min(1).optional(),
});

export async function agentRoutes(server: FastifyInstance) {
  // Create agent
  server.post<{ Params: { appId: string } }>(
    "/apps/:appId/agents",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { appId } = request.params;
      const parsed = CreateAgentSchema.safeParse(request.body);

      if (!parsed.success) {
        reply.status(400);
        return { error: "Invalid request", details: parsed.error.flatten() };
      }

      const app = await prisma.app.findUnique({ where: { id: appId } });
      if (!app) {
        reply.status(404);
        return { error: "App not found" };
      }

      // Ownership check
      if (app.builderId !== request.builder.id) {
        reply.status(403);
        return { error: "Forbidden - can only create agents for own apps" };
      }

      const { name, allowedCapabilities } = parsed.data;

      // Validate capabilities exist
      const invalid = allowedCapabilities.filter((c) => !validCapabilities.includes(c));
      if (invalid.length > 0) {
        reply.status(400);
        return {
          error: "Invalid capabilities",
          invalidCapabilities: invalid,
          validCapabilities,
        };
      }

      const agent = await prisma.agent.create({
        data: { appId, name, allowedCapabilities },
      });

      return agent;
    }
  );

  // List agents for app
  server.get<{ Params: { appId: string } }>(
    "/apps/:appId/agents",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { appId } = request.params;

      const app = await prisma.app.findUnique({ where: { id: appId } });
      if (!app) {
        reply.status(404);
        return { error: "App not found" };
      }

      // Ownership check
      if (app.builderId !== request.builder.id) {
        reply.status(403);
        return { error: "Forbidden - can only list agents for own apps" };
      }

      const agents = await prisma.agent.findMany({
        where: { appId },
        include: { _count: { select: { executions: true } } },
      });

      return agents.map((a) => ({
        id: a.id,
        name: a.name,
        allowedCapabilities: a.allowedCapabilities,
        executionCount: a._count.executions,
        createdAt: a.createdAt,
      }));
    }
  );

  // Get agent by ID
  server.get<{ Params: { appId: string; id: string } }>(
    "/apps/:appId/agents/:id",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { appId, id } = request.params;

      const agent = await prisma.agent.findFirst({
        where: { id, appId },
        include: { app: true, _count: { select: { executions: true } } },
      });

      if (!agent) {
        reply.status(404);
        return { error: "Agent not found" };
      }

      // Ownership check via app
      if (agent.app.builderId !== request.builder.id) {
        reply.status(403);
        return { error: "Forbidden - can only access agents for own apps" };
      }

      return {
        id: agent.id,
        name: agent.name,
        appId: agent.appId,
        allowedCapabilities: agent.allowedCapabilities,
        executionCount: agent._count.executions,
        createdAt: agent.createdAt,
      };
    }
  );

  // Update agent
  server.patch<{ Params: { appId: string; id: string } }>(
    "/apps/:appId/agents/:id",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { appId, id } = request.params;
      const parsed = UpdateAgentSchema.safeParse(request.body);

      if (!parsed.success) {
        reply.status(400);
        return { error: "Invalid request", details: parsed.error.flatten() };
      }

      const agent = await prisma.agent.findFirst({
        where: { id, appId },
        include: { app: true },
      });
      if (!agent) {
        reply.status(404);
        return { error: "Agent not found" };
      }

      // Ownership check via app
      if (agent.app.builderId !== request.builder.id) {
        reply.status(403);
        return { error: "Forbidden - can only update agents for own apps" };
      }

      const { name, allowedCapabilities } = parsed.data;

      if (allowedCapabilities) {
        const invalid = allowedCapabilities.filter((c) => !validCapabilities.includes(c));
        if (invalid.length > 0) {
          reply.status(400);
          return {
            error: "Invalid capabilities",
            invalidCapabilities: invalid,
            validCapabilities,
          };
        }
      }

      const updated = await prisma.agent.update({
        where: { id },
        data: { name, allowedCapabilities },
      });

      return updated;
    }
  );

  // Delete agent
  server.delete<{ Params: { appId: string; id: string } }>(
    "/apps/:appId/agents/:id",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { appId, id } = request.params;

      const agent = await prisma.agent.findFirst({
        where: { id, appId },
        include: { app: true },
      });
      if (!agent) {
        reply.status(404);
        return { error: "Agent not found" };
      }

      // Ownership check via app
      if (agent.app.builderId !== request.builder.id) {
        reply.status(403);
        return { error: "Forbidden - can only delete agents for own apps" };
      }

      await prisma.agent.delete({ where: { id } });

      return { deleted: true };
    }
  );

  // Get agent's allowed tools (MCP format)
  server.get<{ Params: { appId: string; id: string } }>(
    "/apps/:appId/agents/:id/tools",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { appId, id } = request.params;

      const agent = await prisma.agent.findFirst({
        where: { id, appId },
        include: { app: true },
      });
      if (!agent) {
        reply.status(404);
        return { error: "Agent not found" };
      }

      // Ownership check via app
      if (agent.app.builderId !== request.builder.id) {
        reply.status(403);
        return { error: "Forbidden - can only access agents for own apps" };
      }

      const allCapabilities = listCapabilities();
      const tools = allCapabilities
        .filter((c) => agent.allowedCapabilities.includes(c.name))
        .map((c) => ({
          name: c.name,
          description: c.description,
          inputSchema: c.inputSchema,
          outputSchema: c.outputSchema,
        }));

      return { tools };
    }
  );
}
