import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import fp from "fastify-plugin";
import { prisma } from "../db";

declare module "fastify" {
  interface FastifyRequest {
    app?: {
      id: string;
      builderId: string;
      name: string;
    };
  }
}

async function authMiddlewarePlugin(server: FastifyInstance) {
  server.decorateRequest("app", undefined);

  server.addHook("preHandler", async (request: FastifyRequest, reply: FastifyReply) => {
    // Skip auth for non-execute routes and health checks
    if (!request.url.startsWith("/execute")) {
      return;
    }

    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return reply.status(401).send({ error: "Missing or invalid Authorization header" });
    }

    const apiKey = authHeader.slice(7); // Remove "Bearer "

    const app = await prisma.app.findUnique({
      where: { apiKey },
      select: { id: true, builderId: true, name: true },
    });

    if (!app) {
      return reply.status(401).send({ error: "Invalid API key" });
    }

    request.app = app;
  });
}

export const authMiddleware = fp(authMiddlewarePlugin, {
  name: "auth-middleware",
});
