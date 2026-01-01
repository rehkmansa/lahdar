/**
 * Core domain types for Lahdar.
 * Types only, no logic.
 */

/** Builder — customer using Lahdar to integrate AI agents with external services. */
export type Builder = {
  id: string;
  name: string;
  tier: "free" | "pro";
  createdAt: Date;
};

/** EndUser — a builder's user who connects their external service accounts via OAuth. */
export type EndUser = {
  id: string;
  builderId: string;
  /** Builder's own identifier for this user. */
  externalId: string;
  createdAt: Date;
};

/** OAuth configuration for an integration. */
export type OAuthConfig = {
  clientId: string;
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
};

/** Integration — external service that Lahdar connects to (e.g., GitHub). */
export type Integration = {
  id: string;
  /** Machine-readable name (e.g., "github"). */
  name: string;
  /** Human-readable name (e.g., "GitHub"). */
  displayName: string;
  oauthConfig: OAuthConfig;
};

/** Capability — atomic action on an integration (e.g., github.createIssue). */
export type Capability = {
  id: string;
  integrationId: string;
  /** Fully qualified name (e.g., "github.createIssue"). */
  name: string;
  description: string;
  /** OAuth scopes required to execute this capability. */
  requiredScopes: string[];
  riskLevel: "read" | "write" | "admin";
};

/** Agent — scoped execution context with an allowlist of capabilities. */
export type Agent = {
  id: string;
  builderId: string;
  name: string;
  /** Capability names this agent is allowed to execute. */
  allowedCapabilities: string[];
  createdAt: Date;
};

/** Execution — log entry for one capability invocation. */
export type Execution = {
  id: string;
  builderId: string;
  endUserId: string;
  agentId: string;
  /** Capability name that was executed. */
  capability: string;
  input: Record<string, unknown>;
  output: Record<string, unknown> | null;
  status: "success" | "error";
  error: string | null;
  executedAt: Date;
  durationMs: number;
};

/** Credential — OAuth token or API key for an end user's integration. */
export type Credential = {
  id: string;
  endUserId: string;
  integrationId: string;
  type: "oauth" | "apiKey";
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
  /** OAuth scopes granted for this credential. */
  scopes: string[];
  createdAt: Date;
};
