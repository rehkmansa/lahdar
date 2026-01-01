/**
 * GitHub Capabilities
 *
 * This module exports all GitHub capabilities organized by category.
 * All exports are re-exported from this index for easy imports.
 */

// Re-export common schemas
export * from "./common";

// Re-export all capability types and schemas
export * from "./issues";
export * from "./pulls";
export * from "./content";
export * from "./branches";
export * from "./labels";
export * from "./repositories";

// Re-export capability collections
import { issueCapabilities } from "./issues";
import { pullRequestCapabilities } from "./pulls";
import { contentCapabilities } from "./content";
import { branchCapabilities } from "./branches";
import { labelCapabilities } from "./labels";
import { repositoryCapabilities } from "./repositories";

// Export all GitHub capabilities as a single registry
export const githubCapabilities = {
  ...issueCapabilities,
  ...pullRequestCapabilities,
  ...contentCapabilities,
  ...branchCapabilities,
  ...labelCapabilities,
  ...repositoryCapabilities,
} as const;

// Type-safe list of all GitHub capability names
export type GitHubCapabilityName = keyof typeof githubCapabilities;
