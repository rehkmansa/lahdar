/**
 * Error codes returned by the /execute endpoint.
 * Used by both server and SDK for consistent error handling.
 */
export const ErrorCode = {
  // Auth errors
  UNAUTHORIZED: "UNAUTHORIZED",

  // Request validation
  INVALID_REQUEST: "INVALID_REQUEST",
  INVALID_INPUT: "INVALID_INPUT",

  // Resource not found
  CAPABILITY_NOT_FOUND: "CAPABILITY_NOT_FOUND",
  AGENT_NOT_FOUND: "AGENT_NOT_FOUND",

  // Permission errors
  CAPABILITY_NOT_ALLOWED: "CAPABILITY_NOT_ALLOWED",
  CREDENTIAL_MISSING: "CREDENTIAL_MISSING",
  INSUFFICIENT_SCOPES: "INSUFFICIENT_SCOPES",

  // Execution errors
  EXECUTION_FAILED: "EXECUTION_FAILED",
  INTEGRATION_ERROR: "INTEGRATION_ERROR",
  RATE_LIMITED: "RATE_LIMITED",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
