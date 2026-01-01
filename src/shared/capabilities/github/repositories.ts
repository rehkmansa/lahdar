import { z } from "zod";
import type { CapabilityDefinition } from "../types";
import { RepoIdentifierSchema, PaginationInputSchema, GitHubUrlSchema, ISODateStringSchema } from "./common";

// ============================================
// REPOSITORIES
// ============================================

// --- Input Schemas ---

export const GetRepositoryInputSchema = RepoIdentifierSchema;
export type GetRepositoryInput = z.infer<typeof GetRepositoryInputSchema>;

export const ListRepositoriesInputSchema = z.object({
  visibility: z.enum(["all", "public", "private"]).optional(),
  affiliation: z.enum(["owner", "collaborator", "organization_member"]).optional(),
  sort: z.enum(["created", "updated", "pushed", "full_name"]).optional(),
  direction: z.enum(["asc", "desc"]).optional(),
  ...PaginationInputSchema.shape,
});
export type ListRepositoriesInput = z.infer<typeof ListRepositoriesInputSchema>;

// --- Output Schemas ---

const RepositorySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  fullName: z.string(),
  description: z.string().nullable(),
  url: GitHubUrlSchema,
  defaultBranch: z.string(),
  visibility: z.enum(["public", "private", "internal"]),
  private: z.boolean(),
  fork: z.boolean(),
  archived: z.boolean(),
  disabled: z.boolean(),
  createdAt: ISODateStringSchema,
  updatedAt: ISODateStringSchema,
  pushedAt: ISODateStringSchema.nullable(),
  language: z.string().nullable(),
  stargazersCount: z.number().int().nonnegative(),
  watchersCount: z.number().int().nonnegative(),
  forksCount: z.number().int().nonnegative(),
  openIssuesCount: z.number().int().nonnegative(),
});

export const GetRepositoryOutputSchema = RepositorySchema;
export type GetRepositoryOutput = z.infer<typeof GetRepositoryOutputSchema>;

export const ListRepositoriesOutputSchema = z.object({
  repositories: z.array(RepositorySchema),
  totalCount: z.number().int().nonnegative(),
});
export type ListRepositoriesOutput = z.infer<typeof ListRepositoriesOutputSchema>;

// --- Capability Definitions ---

export const githubGetRepository: CapabilityDefinition<
  typeof GetRepositoryInputSchema,
  typeof GetRepositoryOutputSchema
> = {
  name: "github.getRepository",
  description: "Get detailed information about a GitHub repository.",
  inputSchema: GetRepositoryInputSchema,
  outputSchema: GetRepositoryOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

export const githubListRepositories: CapabilityDefinition<
  typeof ListRepositoriesInputSchema,
  typeof ListRepositoriesOutputSchema
> = {
  name: "github.listRepositories",
  description: "List repositories accessible to the authenticated user.",
  inputSchema: ListRepositoriesInputSchema,
  outputSchema: ListRepositoriesOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

// Export all repository capabilities
export const repositoryCapabilities = {
  "github.getRepository": githubGetRepository,
  "github.listRepositories": githubListRepositories,
} as const;
