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
  builderId: z.string().uuid(),
  name: z.string().min(1),
});

export async function appRoutes(server: FastifyInstance) {
  // Create app (returns API key - only shown once)
  server.post("/apps", async (request, reply) => {
    const parsed = CreateAppSchema.safeParse(request.body);

    if (!parsed.success) {
      reply.status(400);
      return { error: "Invalid request", details: parsed.error.flatten() };
    }

    const { builderId, name } = parsed.data;

    const builder = await prisma.builder.findUnique({ where: { id: builderId } });
    if (!builder) {
      reply.status(404);
      return { error: "Builder not found" };
    }

    const apiKey = generateApiKey();

    const app = await prisma.app.create({
      data: { builderId, name, apiKey },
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
    const { id } = request.params;

    const app = await prisma.app.findUnique({ where: { id } });
    if (!app) {
      reply.status(404);
      return { error: "App not found" };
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
    const { id } = request.params;

    const app = await prisma.app.findUnique({ where: { id } });
    if (!app) {
      reply.status(404);
      return { error: "App not found" };
    }

    await prisma.app.delete({ where: { id } });

    return { deleted: true };
  });
}
