import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import fp from "fastify-plugin";
import { createClerkClient } from "@clerk/backend";
import { prisma } from "../db";

declare module "fastify" {
  interface FastifyRequest {
    builder?: {
      id: string;
      clerkId: string;
      name: string;
      email: string;
      tier: string;
    };
  }
}

async function clerkAuthMiddlewarePlugin(server: FastifyInstance) {
  const clerkClient = createClerkClient({
    secretKey: process.env.CLERK_SECRET_KEY!,
  });

  server.decorateRequest("builder", undefined);

  server.addHook("preHandler", async (request: FastifyRequest, reply: FastifyReply) => {
    // Only protect /builders and /apps routes
    if (!request.url.startsWith("/builders") && !request.url.startsWith("/apps")) {
      return;
    }

    // Extract token from Authorization header or cookies
    const authHeader = request.headers.authorization;
    const sessionToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : request.cookies?.["__session"];

    if (!sessionToken) {
      return reply.status(401).send({
        error: "Missing Clerk session token",
        code: "UNAUTHORIZED",
      });
    }

    try {
      // Verify session with Clerk
      const session = await clerkClient.sessions.verifySession(sessionToken, process.env.CLERK_SECRET_KEY!);

      if (!session.userId) {
        return reply.status(401).send({
          error: "Invalid session token",
          code: "UNAUTHORIZED",
        });
      }

      // Get Clerk user data
      const clerkUser = await clerkClient.users.getUser(session.userId);

      const email = clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress;
      const name = clerkUser.firstName && clerkUser.lastName
        ? `${clerkUser.firstName} ${clerkUser.lastName}`
        : clerkUser.username || email || "Unknown";

      if (!email) {
        return reply.status(401).send({
          error: "Clerk user has no email address",
          code: "UNAUTHORIZED",
        });
      }

      // Auto-upsert builder (sync from Clerk)
      const builder = await prisma.builder.upsert({
        where: { clerkId: session.userId },
        create: {
          clerkId: session.userId,
          email,
          name,
          tier: "free",
        },
        update: {
          name,
          email,
        },
        select: {
          id: true,
          clerkId: true,
          name: true,
          email: true,
          tier: true,
        },
      });

      // Attach builder to request
      request.builder = {
        id: builder.id,
        clerkId: builder.clerkId!,
        name: builder.name,
        email: builder.email,
        tier: builder.tier,
      };
    } catch (error) {
      server.log.error({ error }, "Clerk authentication failed");
      return reply.status(401).send({
        error: "Failed to verify Clerk session",
        code: "UNAUTHORIZED",
      });
    }
  });
}

export const clerkAuthMiddleware = fp(clerkAuthMiddlewarePlugin, {
  name: "clerk-auth-middleware",
});
