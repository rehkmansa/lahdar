import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db";

const CreateBuilderSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

export async function builderRoutes(server: FastifyInstance) {
  // Create builder
  server.post("/builders", async (request, reply) => {
    const parsed = CreateBuilderSchema.safeParse(request.body);

    if (!parsed.success) {
      reply.status(400);
      return { error: "Invalid request", details: parsed.error.flatten() };
    }

    const { name, email } = parsed.data;

    const existing = await prisma.builder.findUnique({ where: { email } });
    if (existing) {
      reply.status(409);
      return { error: "Builder with this email already exists" };
    }

    const builder = await prisma.builder.create({
      data: { name, email },
    });

    return builder;
  });

  // Get builder by ID
  server.get<{ Params: { id: string } }>("/builders/:id", async (request, reply) => {
    const { id } = request.params;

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

  // List builders (admin only, for testing)
  server.get("/builders", async () => {
    const builders = await prisma.builder.findMany({
      include: { apps: { select: { id: true, name: true } } },
    });
    return builders;
  });
}
