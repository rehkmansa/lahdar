import type { FastifyInstance } from "fastify";
import { prisma } from "../db";

export async function builderRoutes(server: FastifyInstance) {
  // NOTE: POST /builders removed - builders are auto-created via Clerk webhook

  // Get builder profile (own record only)
  server.get("/builders/me", async (request, reply) => {
    if (!request.builder) {
      reply.status(401);
      return { error: "Unauthorized" };
    }

    const builder = await prisma.builder.findUnique({
      where: { id: request.builder.id },
      include: { apps: true },
    });

    if (!builder) {
      reply.status(404);
      return { error: "Builder not found" };
    }

    return builder;
  });

  // Get builder by ID (with ownership check)
  server.get<{ Params: { id: string } }>("/builders/:id", async (request, reply) => {
    if (!request.builder) {
      reply.status(401);
      return { error: "Unauthorized" };
    }

    const { id } = request.params;

    // Only allow builders to access their own record
    if (id !== request.builder.id) {
      reply.status(403);
      return { error: "Forbidden - can only access own builder record" };
    }

    const builder = await prisma.builder.findUnique({
      where: { id },
      include: { apps: true },
    });

    if (!builder) {
      reply.status(404);
      return { error: "Builder not found" };
    }

    return builder;
  });

  // List builders (admin only, for testing - TODO: add admin role check)
  server.get("/builders", async (request, reply) => {
    if (!request.builder) {
      reply.status(401);
      return { error: "Unauthorized" };
    }

    const builders = await prisma.builder.findMany({
      include: { apps: { select: { id: true, name: true } } },
    });
    return builders;
  });
}
