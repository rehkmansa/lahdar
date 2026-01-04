import type { FastifyInstance } from "fastify";
import { prisma } from "../db";
import { getQuotaUsage } from "../services/quota";

export async function quotaRoutes(server: FastifyInstance) {
  // Get quota usage for an app
  server.get<{ Params: { appId: string } }>(
    "/apps/:appId/quota",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { appId } = request.params;

      // Verify app exists and belongs to builder
      const app = await prisma.app.findUnique({
        where: { id: appId },
        include: { builder: true },
      });

      if (!app) {
        reply.status(404);
        return { error: "App not found" };
      }

      // Ownership check
      if (app.builderId !== request.builder.id) {
        reply.status(403);
        return { error: "Forbidden - can only view quota for own apps" };
      }

      const quotaUsage = await getQuotaUsage(app.builderId, app.id, app.builder.tier);

      return quotaUsage;
    }
  );
}
