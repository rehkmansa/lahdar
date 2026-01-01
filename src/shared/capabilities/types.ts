import { z } from "zod";

/**
 * Risk level for a capability.
 * - "read": Read-only operations (e.g., listing issues)
 * - "write": Operations that modify data (e.g., creating issues)
 */
export const RiskLevelSchema = z.enum(["read", "write"]);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

/**
 * Definition of an atomic capability.
 * Used for validation, MCP discovery, and execution.
 */
export type CapabilityDefinition<
  TInput extends z.ZodTypeAny = z.ZodTypeAny,
  TOutput extends z.ZodTypeAny = z.ZodTypeAny,
> = {
  /** Fully qualified name (e.g., "github.createIssue"). */
  name: string;
  /** Human-readable description for AI agents and docs. */
  description: string;
  /** Zod schema for input validation. */
  inputSchema: TInput;
  /** Zod schema for output validation. */
  outputSchema: TOutput;
  /** OAuth scopes required to execute this capability. */
  oauthScopes: string[];
  /** Risk classification. */
  riskLevel: RiskLevel;
};
