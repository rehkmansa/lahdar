export * from "./types";
export * from "./github";

import type { CapabilityDefinition } from "./types";
import { githubCapabilities } from "./github";

/**
 * Registry mapping capability name to its definition.
 * All GitHub capabilities (26 total) are automatically imported from the github module.
 */
export const CAPABILITY_REGISTRY = {
  ...githubCapabilities,
} as const;

export type CapabilityName = keyof typeof CAPABILITY_REGISTRY;

/**
 * Returns all registered capabilities.
 */
export function listCapabilities(): CapabilityDefinition[] {
  return Object.values(CAPABILITY_REGISTRY);
}

/**
 * Retrieves a capability by name.
 * Returns undefined if the capability does not exist.
 */
export function getCapability(
  name: string
): CapabilityDefinition | undefined {
  return CAPABILITY_REGISTRY[name as CapabilityName];
}
