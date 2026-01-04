import { z } from "zod";

/**
 * Request schema for POST /execute endpoint.
 * Used by both server (validation) and SDK (request building).
 */
export const ExecuteRequestSchema = z.object({
  endUserId: z.string().min(1, "endUserId is required"),
  agentId: z.string().uuid("agentId must be a valid UUID"),
  capability: z.string().min(1, "capability is required"),
  input: z.record(z.string(), z.unknown()),
});

export type ExecuteRequest = z.infer<typeof ExecuteRequestSchema>;

/**
 * Successful execution response.
 */
export interface ExecuteResponse<TResult = unknown> {
  success: true;
  executionId: string;
  capability: string;
  result: TResult;
  executedAt: string;
  durationMs: number;
  quotaRemaining?: number;
}

/**
 * Failed execution response.
 * Note: code can be a standard ErrorCode or integration-specific (e.g., GITHUB_NOT_FOUND)
 */
export interface ExecuteErrorResponse {
  success: false;
  error: string;
  code?: string;
  details?: unknown;
}

/**
 * Union type for all possible /execute responses.
 */
export type ExecuteResult<TResult = unknown> =
  | ExecuteResponse<TResult>
  | ExecuteErrorResponse;
