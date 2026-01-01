import { z } from "zod";

/**
 * Common Zod schemas shared across GitHub capabilities.
 * These patterns are extracted to avoid duplication and ensure consistency.
 */

// Repository identifier - used in nearly every GitHub capability
export const RepoIdentifierSchema = z.object({
  owner: z.string().min(1, "Owner is required"),
  repo: z.string().min(1, "Repository name is required"),
});

// Pagination parameters - used in all list operations
export const PaginationInputSchema = z.object({
  perPage: z.number().int().min(1).max(100).optional(),
  page: z.number().int().min(1).optional(),
});

// Common enums
export const IssueStateSchema = z.enum(["open", "closed", "all"]);
export const PullRequestStateSchema = z.enum(["open", "closed", "all"]);
export const MergeMethodSchema = z.enum(["merge", "squash", "rebase"]);

// Common output fields
export const GitHubUrlSchema = z.string().url();
export const ISODateStringSchema = z.string(); // ISO 8601 date string from GitHub API

// Git SHA (40-character hex string)
export const GitShaSchema = z.string().length(40, "Git SHA must be 40 characters");

// Git reference (e.g., "refs/heads/main")
export const GitRefSchema = z.string().regex(/^refs\/(heads|tags)\//, "Invalid git reference format");
