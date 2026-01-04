import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db";

const UpsertOAuthAppSchema = z.object({
  clientId: z.string().min(1),
  clientSecret: z.string().min(1),
});

export async function oauthAppRoutes(server: FastifyInstance) {
  // Create or update custom OAuth app for an integration
  server.put<{ Params: { integration: string } }>(
    "/oauth-apps/:integration",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { integration } = request.params;

      // Only support GitHub for now
      if (integration !== "github") {
        reply.status(400);
        return { error: "Unsupported integration. Only 'github' is supported." };
      }

      const parsed = UpsertOAuthAppSchema.safeParse(request.body);

      if (!parsed.success) {
        reply.status(400);
        return { error: "Invalid request", details: parsed.error.flatten() };
      }

      const { clientId, clientSecret } = parsed.data;

      // Upsert OAuth app
      const oauthApp = await prisma.oAuthApp.upsert({
        where: {
          builderId_integration: {
            builderId: request.builder.id,
            integration,
          },
        },
        create: {
          builderId: request.builder.id,
          integration,
          clientId,
          clientSecret,
        },
        update: {
          clientId,
          clientSecret,
        },
      });

      return {
        id: oauthApp.id,
        integration: oauthApp.integration,
        clientId: oauthApp.clientId,
        clientSecret: "***REDACTED***", // Never expose full secret
        createdAt: oauthApp.createdAt,
        updatedAt: oauthApp.updatedAt,
      };
    }
  );

  // Get custom OAuth app for an integration
  server.get<{ Params: { integration: string } }>(
    "/oauth-apps/:integration",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { integration } = request.params;

      const oauthApp = await prisma.oAuthApp.findUnique({
        where: {
          builderId_integration: {
            builderId: request.builder.id,
            integration,
          },
        },
      });

      if (!oauthApp) {
        reply.status(404);
        return {
          error: "Custom OAuth app not found",
          fallback: "Using Lahdar's shared OAuth app",
        };
      }

      return {
        id: oauthApp.id,
        integration: oauthApp.integration,
        clientId: oauthApp.clientId,
        clientSecret: oauthApp.clientSecret.slice(0, 8) + "...", // Masked
        createdAt: oauthApp.createdAt,
        updatedAt: oauthApp.updatedAt,
      };
    }
  );

  // Delete custom OAuth app (revert to shared app)
  server.delete<{ Params: { integration: string } }>(
    "/oauth-apps/:integration",
    async (request, reply) => {
      if (!request.builder) {
        reply.status(401);
        return { error: "Unauthorized" };
      }

      const { integration } = request.params;

      const oauthApp = await prisma.oAuthApp.findUnique({
        where: {
          builderId_integration: {
            builderId: request.builder.id,
            integration,
          },
        },
      });

      if (!oauthApp) {
        reply.status(404);
        return { error: "Custom OAuth app not found" };
      }

      await prisma.oAuthApp.delete({ where: { id: oauthApp.id } });

      return {
        deleted: true,
        message: "Custom OAuth app deleted. Future OAuth flows will use Lahdar's shared app.",
      };
    }
  );
}
