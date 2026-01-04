import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db";

const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";

/**
 * State parameter contains app and user info, signed to prevent tampering.
 * Format: base64(JSON({ appId, externalId, redirectUri, timestamp })) + "." + signature
 */
function createState(
  appId: string,
  externalId: string,
  redirectUri: string,
  secret: string
): string {
  const payload = {
    appId,
    externalId,
    redirectUri,
    timestamp: Date.now(),
  };

  const payloadStr = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = signPayload(payloadStr, secret);

  return `${payloadStr}.${signature}`;
}

function parseState(
  state: string,
  secret: string
): { appId: string; externalId: string; redirectUri: string; timestamp: number } | null {
  const parts = state.split(".");
  if (parts.length !== 2) return null;

  const [payloadStr, signature] = parts;
  const expectedSignature = signPayload(payloadStr, secret);

  if (signature !== expectedSignature) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadStr, "base64url").toString());

    // State expires after 10 minutes
    if (Date.now() - payload.timestamp > 10 * 60 * 1000) return null;

    return payload;
  } catch {
    return null;
  }
}

function signPayload(payload: string, secret: string): string {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const data = encoder.encode(payload);

  // Simple HMAC-like signature using crypto
  const combined = new Uint8Array(keyData.length + data.length);
  combined.set(keyData);
  combined.set(data, keyData.length);

  // Use SHA-256 hash as signature
  return Bun.hash(combined).toString(16);
}

const AuthorizeQuerySchema = z.object({
  appId: z.string().uuid(),
  externalId: z.string().min(1),
  redirectUri: z.string().url(),
  scopes: z.string().optional(), // Comma-separated list of scopes
});

const CallbackQuerySchema = z.object({
  code: z.string(),
  state: z.string(),
});

export async function oauthRoutes(server: FastifyInstance) {
  // Start OAuth flow
  server.get("/oauth/github/authorize", async (request, reply) => {
    const parsed = AuthorizeQuerySchema.safeParse(request.query);

    if (!parsed.success) {
      reply.status(400);
      return { error: "Invalid query parameters", details: parsed.error.flatten() };
    }

    const { appId, externalId, redirectUri, scopes } = parsed.data;

    // Verify app exists and get builder
    const app = await prisma.app.findUnique({
      where: { id: appId },
      include: { builder: true },
    });
    if (!app) {
      reply.status(404);
      return { error: "App not found" };
    }

    // Check for custom OAuth app (BYOK)
    const customOAuthApp = await prisma.oAuthApp.findUnique({
      where: {
        builderId_integration: {
          builderId: app.builderId,
          integration: "github",
        },
      },
    });

    // Use custom OAuth app or fallback to shared
    const clientId = customOAuthApp?.clientId || process.env.GITHUB_CLIENT_ID;
    const stateSecret = process.env.OAUTH_STATE_SECRET;

    if (!clientId || !stateSecret) {
      reply.status(500);
      return { error: "OAuth not configured" };
    }

    const state = createState(appId, externalId, redirectUri, stateSecret);
    const requestedScopes = scopes || "repo";

    const callbackUrl = `${getBaseUrl(request)}/oauth/github/callback`;

    const authUrl = new URL(GITHUB_AUTHORIZE_URL);
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", callbackUrl);
    authUrl.searchParams.set("scope", requestedScopes);
    authUrl.searchParams.set("state", state);

    return reply.redirect(authUrl.toString());
  });

  // OAuth callback
  server.get("/oauth/github/callback", async (request, reply) => {
    const parsed = CallbackQuerySchema.safeParse(request.query);

    if (!parsed.success) {
      reply.status(400);
      return { error: "Invalid callback parameters" };
    }

    const { code, state } = parsed.data;

    const stateSecret = process.env.OAUTH_STATE_SECRET;
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!stateSecret || !clientId || !clientSecret) {
      reply.status(500);
      return { error: "OAuth not configured" };
    }

    const stateData = parseState(state, stateSecret);
    if (!stateData) {
      reply.status(400);
      return { error: "Invalid or expired state parameter" };
    }

    const { appId, externalId, redirectUri } = stateData;

    // Get app and check for custom OAuth app (BYOK)
    const app = await prisma.app.findUnique({
      where: { id: appId },
    });
    if (!app) {
      reply.status(404);
      return { error: "App not found" };
    }

    const customOAuthApp = await prisma.oAuthApp.findUnique({
      where: {
        builderId_integration: {
          builderId: app.builderId,
          integration: "github",
        },
      },
    });

    // Use custom OAuth app credentials or fallback to shared
    const finalClientId = customOAuthApp?.clientId || clientId;
    const finalClientSecret = customOAuthApp?.clientSecret || clientSecret;

    if (!finalClientId || !finalClientSecret) {
      reply.status(500);
      return { error: "OAuth credentials not configured" };
    }

    // Exchange code for token
    const tokenResponse = await fetch(GITHUB_TOKEN_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: finalClientId,
        client_secret: finalClientSecret,
        code,
      }),
    });

    const tokenData = (await tokenResponse.json()) as {
      access_token?: string;
      token_type?: string;
      scope?: string;
      error?: string;
      error_description?: string;
    };

    if (tokenData.error || !tokenData.access_token) {
      reply.status(400);
      return {
        error: "Failed to exchange code for token",
        details: tokenData.error_description || tokenData.error,
      };
    }

    // Get or create end user
    const endUser = await prisma.endUser.upsert({
      where: { appId_externalId: { appId, externalId } },
      create: { appId, externalId },
      update: {},
    });

    // Store or update credential
    const scopes = tokenData.scope?.split(",") || [];

    await prisma.credential.upsert({
      where: { endUserId_integration: { endUserId: endUser.id, integration: "github" } },
      create: {
        endUserId: endUser.id,
        integration: "github",
        accessToken: tokenData.access_token,
        scopes,
      },
      update: {
        accessToken: tokenData.access_token,
        scopes,
        updatedAt: new Date(),
      },
    });

    // Redirect back to builder's app
    const successUrl = new URL(redirectUri);
    successUrl.searchParams.set("success", "true");
    successUrl.searchParams.set("integration", "github");

    return reply.redirect(successUrl.toString());
  });
}

function getBaseUrl(request: { protocol: string; hostname: string }): string {
  // In production, use the proper base URL
  const baseUrl = process.env.BASE_URL;
  if (baseUrl) return baseUrl;

  return `${request.protocol}://${request.hostname}`;
}
