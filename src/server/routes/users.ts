import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db";

const RegisterUserSchema = z.object({
  externalId: z.string().min(1),
});

export async function userRoutes(server: FastifyInstance) {
  // Register end user (or get existing)
  server.post<{ Params: { appId: string } }>(
    "/apps/:appId/users",
    async (request, reply) => {
      const { appId } = request.params;
      const parsed = RegisterUserSchema.safeParse(request.body);

      if (!parsed.success) {
        reply.status(400);
        return { error: "Invalid request", details: parsed.error.flatten() };
      }

      const app = await prisma.app.findUnique({ where: { id: appId } });
      if (!app) {
        reply.status(404);
        return { error: "App not found" };
      }

      const { externalId } = parsed.data;

      // Upsert - create if not exists
      const user = await prisma.endUser.upsert({
        where: { appId_externalId: { appId, externalId } },
        create: { appId, externalId },
        update: {},
        include: {
          credentials: { select: { integration: true, scopes: true, createdAt: true } },
        },
      });

      return {
        id: user.id,
        appId: user.appId,
        externalId: user.externalId,
        credentials: user.credentials.map((c) => ({
          integration: c.integration,
          scopes: c.scopes,
          connectedAt: c.createdAt,
        })),
        createdAt: user.createdAt,
      };
    }
  );

  // Get user by external ID
  server.get<{ Params: { appId: string; externalId: string } }>(
    "/apps/:appId/users/:externalId",
    async (request, reply) => {
      const { appId, externalId } = request.params;

      const user = await prisma.endUser.findUnique({
        where: { appId_externalId: { appId, externalId } },
        include: {
          credentials: { select: { integration: true, scopes: true, createdAt: true } },
          _count: { select: { executions: true } },
        },
      });

      if (!user) {
        reply.status(404);
        return { error: "User not found" };
      }

      return {
        id: user.id,
        appId: user.appId,
        externalId: user.externalId,
        credentials: user.credentials.map((c) => ({
          integration: c.integration,
          scopes: c.scopes,
          connected: true,
          connectedAt: c.createdAt,
        })),
        executionCount: user._count.executions,
        createdAt: user.createdAt,
      };
    }
  );

  // List users for app
  server.get<{ Params: { appId: string } }>(
    "/apps/:appId/users",
    async (request, reply) => {
      const { appId } = request.params;

      const app = await prisma.app.findUnique({ where: { id: appId } });
      if (!app) {
        reply.status(404);
        return { error: "App not found" };
      }

      const users = await prisma.endUser.findMany({
        where: { appId },
        include: {
          credentials: { select: { integration: true } },
          _count: { select: { executions: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      return users.map((u) => ({
        id: u.id,
        externalId: u.externalId,
        connectedIntegrations: u.credentials.map((c) => c.integration),
        executionCount: u._count.executions,
        createdAt: u.createdAt,
      }));
    }
  );

  // Delete user (and their credentials)
  server.delete<{ Params: { appId: string; externalId: string } }>(
    "/apps/:appId/users/:externalId",
    async (request, reply) => {
      const { appId, externalId } = request.params;

      const user = await prisma.endUser.findUnique({
        where: { appId_externalId: { appId, externalId } },
      });

      if (!user) {
        reply.status(404);
        return { error: "User not found" };
      }

      await prisma.endUser.delete({ where: { id: user.id } });

      return { deleted: true };
    }
  );
}
