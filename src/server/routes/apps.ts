import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db";

function generateApiKey(): string {
  const prefix = "lhd_";
  const randomBytes = crypto.getRandomValues(new Uint8Array(24));
  const base64 = Buffer.from(randomBytes).toString("base64url");
  return prefix + base64;
}

const CreateAppSchema = z.object({
  name: z.string().min(1),
});

export async function appRoutes(server: FastifyInstance) {
  // Create app (returns API key - only shown once)
  server.post("/apps", async (request, reply) => {
    if (!request.builder) {
      reply.status(401);
      return { error: "Unauthorized" };
    }

    const parsed = CreateAppSchema.safeParse(request.body);

    if (!parsed.success) {
      reply.status(400);
      return { error: "Invalid request", details: parsed.error.flatten() };
    }

    const { name } = parsed.data;

    const apiKey = generateApiKey();

    const app = await prisma.app.create({
      data: {
        builderId: request.builder.id,
        name,
        apiKey,
      },
    });

    // Return with API key visible (only time it's shown in full)
    return {
      id: app.id,
      name: app.name,
      builderId: app.builderId,
      apiKey: app.apiKey,
      createdAt: app.createdAt,
      _warning: "Save this API key - it won't be shown again",
    };
  });

  // Get app by ID (API key masked)
  server.get<{ Params: { id: string } }>("/apps/:id", async (request, reply) => {
    if (!request.builder) {
      reply.status(401);
      return { error: "Unauthorized" };
    }

    const { id } = request.params;

    const app = await prisma.app.findUnique({
      where: { id },
      include: {
        agents: { select: { id: true, name: true, allowedCapabilities: true } },
        _count: { select: { endUsers: true } },
      },
    });

    if (!app) {
      reply.status(404);
      return { error: "App not found" };
    }

    // Ownership check
    if (app.builderId !== request.builder.id) {
      reply.status(403);
      return { error: "Forbidden - can only access own apps" };
    }

    return {
      id: app.id,
      name: app.name,
      builderId: app.builderId,
      apiKeyPrefix: app.apiKey.slice(0, 8) + "...",
      agents: app.agents,
      endUserCount: app._count.endUsers,
      createdAt: app.createdAt,
    };
  });

  // Rotate API key
  server.post<{ Params: { id: string } }>("/apps/:id/rotate-key", async (request, reply) => {
    if (!request.builder) {
      reply.status(401);
      return { error: "Unauthorized" };
    }

    const { id } = request.params;

    const app = await prisma.app.findUnique({ where: { id } });
    if (!app) {
      reply.status(404);
      return { error: "App not found" };
    }

    // Ownership check
    if (app.builderId !== request.builder.id) {
      reply.status(403);
      return { error: "Forbidden - can only modify own apps" };
    }

    const newApiKey = generateApiKey();

    await prisma.app.update({
      where: { id },
      data: { apiKey: newApiKey },
    });

    return {
      id: app.id,
      apiKey: newApiKey,
      _warning: "Old API key is now invalid. Save this new key.",
    };
  });

  // Delete app
  server.delete<{ Params: { id: string } }>("/apps/:id", async (request, reply) => {
    if (!request.builder) {
      reply.status(401);
      return { error: "Unauthorized" };
    }

    const { id } = request.params;

    const app = await prisma.app.findUnique({ where: { id } });
    if (!app) {
      reply.status(404);
      return { error: "App not found" };
    }

    // Ownership check
    if (app.builderId !== request.builder.id) {
      reply.status(403);
      return { error: "Forbidden - can only delete own apps" };
    }

    await prisma.app.delete({ where: { id } });

    return { deleted: true };
  });
}
