import type { FastifyInstance } from "fastify";
import { Webhook } from "svix";
import { prisma } from "../db";

interface ClerkWebhookEvent {
  type: string;
  data: {
    id: string;
    email_addresses: Array<{
      id: string;
      email_address: string;
    }>;
    primary_email_address_id: string;
    first_name?: string;
    last_name?: string;
    username?: string;
  };
}

export async function webhookRoutes(server: FastifyInstance) {
  server.post("/webhooks/clerk", async (request, reply) => {
    const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;

    if (!webhookSecret) {
      server.log.error("CLERK_WEBHOOK_SECRET not configured");
      reply.status(500);
      return { error: "Webhook secret not configured" };
    }

    // Extract Svix headers for signature verification
    const svixId = request.headers["svix-id"] as string;
    const svixTimestamp = request.headers["svix-timestamp"] as string;
    const svixSignature = request.headers["svix-signature"] as string;

    if (!svixId || !svixTimestamp || !svixSignature) {
      server.log.warn("Missing Svix headers");
      reply.status(400);
      return { error: "Missing webhook headers" };
    }

    // Verify webhook signature
    const webhook = new Webhook(webhookSecret);
    let event: ClerkWebhookEvent;

    try {
      event = webhook.verify(JSON.stringify(request.body), {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as ClerkWebhookEvent;
    } catch (error) {
      server.log.error({ error }, "Webhook signature verification failed");
      reply.status(400);
      return { error: "Invalid webhook signature" };
    }

    server.log.info({ eventType: event.type }, "Received Clerk webhook");

    // Handle user.created event
    if (event.type === "user.created") {
      const clerkUser = event.data;
      const primaryEmail = clerkUser.email_addresses.find(
        (e) => e.id === clerkUser.primary_email_address_id
      );

      if (!primaryEmail) {
        server.log.error({ clerkUserId: clerkUser.id }, "User has no primary email");
        reply.status(400);
        return { error: "User has no primary email" };
      }

      const name =
        clerkUser.first_name && clerkUser.last_name
          ? `${clerkUser.first_name} ${clerkUser.last_name}`
          : clerkUser.username || primaryEmail.email_address;

      try {
        // Create builder record
        const builder = await prisma.builder.create({
          data: {
            clerkId: clerkUser.id,
            email: primaryEmail.email_address,
            name,
            tier: "free",
          },
        });

        server.log.info(
          { builderId: builder.id, clerkId: clerkUser.id },
          "Builder created from Clerk webhook"
        );

        return { success: true, builderId: builder.id };
      } catch (error) {
        // Check if builder already exists (race condition)
        const existing = await prisma.builder.findUnique({
          where: { clerkId: clerkUser.id },
        });

        if (existing) {
          server.log.info(
            { builderId: existing.id, clerkId: clerkUser.id },
            "Builder already exists (race condition)"
          );
          return { success: true, builderId: existing.id };
        }

        server.log.error({ error, clerkUserId: clerkUser.id }, "Failed to create builder");
        reply.status(500);
        return { error: "Failed to create builder" };
      }
    }

    // Acknowledge other event types
    return { success: true, eventType: event.type };
  });
}
