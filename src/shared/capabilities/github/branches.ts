import { z } from "zod";
import type { CapabilityDefinition } from "../types";
import { RepoIdentifierSchema, PaginationInputSchema, GitHubUrlSchema } from "./common";

// ============================================
// BRANCHES & REFERENCES
// ============================================

// --- Input Schemas ---

export const ListBranchesInputSchema = RepoIdentifierSchema.extend({
  protected: z.boolean().optional().describe("Filter by protected branches"),
  ...PaginationInputSchema.shape,
});
export type ListBranchesInput = z.infer<typeof ListBranchesInputSchema>;

export const GetBranchInputSchema = RepoIdentifierSchema.extend({
  branch: z.string().min(1, "Branch name is required"),
});
export type GetBranchInput = z.infer<typeof GetBranchInputSchema>;

export const CreateBranchInputSchema = RepoIdentifierSchema.extend({
  branch: z.string().min(1, "Branch name is required"),
  sha: z.string().min(1, "Commit SHA is required").describe("SHA of the commit to point the new branch to"),
});
export type CreateBranchInput = z.infer<typeof CreateBranchInputSchema>;

export const DeleteBranchInputSchema = RepoIdentifierSchema.extend({
  branch: z.string().min(1, "Branch name is required"),
});
export type DeleteBranchInput = z.infer<typeof DeleteBranchInputSchema>;

// --- Output Schemas ---

const BranchSchema = z.object({
  name: z.string(),
  commitSha: z.string(),
  protected: z.boolean(),
});

export const ListBranchesOutputSchema = z.object({
  branches: z.array(BranchSchema),
  totalCount: z.number().int().nonnegative(),
});
export type ListBranchesOutput = z.infer<typeof ListBranchesOutputSchema>;

export const GetBranchOutputSchema = z.object({
  name: z.string(),
  commitSha: z.string(),
  protected: z.boolean(),
  protectionUrl: z.string().optional(),
});
export type GetBranchOutput = z.infer<typeof GetBranchOutputSchema>;

export const CreateBranchOutputSchema = z.object({
  ref: z.string().describe("Full git reference (refs/heads/branch-name)"),
  url: GitHubUrlSchema,
  sha: z.string().describe("Commit SHA the branch points to"),
});
export type CreateBranchOutput = z.infer<typeof CreateBranchOutputSchema>;

export const DeleteBranchOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});
export type DeleteBranchOutput = z.infer<typeof DeleteBranchOutputSchema>;

// --- Capability Definitions ---

export const githubListBranches: CapabilityDefinition<
  typeof ListBranchesInputSchema,
  typeof ListBranchesOutputSchema
> = {
  name: "github.listBranches",
  description: "List all branches in a GitHub repository.",
  inputSchema: ListBranchesInputSchema,
  outputSchema: ListBranchesOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

export const githubGetBranch: CapabilityDefinition<
  typeof GetBranchInputSchema,
  typeof GetBranchOutputSchema
> = {
  name: "github.getBranch",
  description: "Get details of a specific branch in a GitHub repository.",
  inputSchema: GetBranchInputSchema,
  outputSchema: GetBranchOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

export const githubCreateBranch: CapabilityDefinition<
  typeof CreateBranchInputSchema,
  typeof CreateBranchOutputSchema
> = {
  name: "github.createBranch",
  description: "Create a new branch in a GitHub repository from a specific commit.",
  inputSchema: CreateBranchInputSchema,
  outputSchema: CreateBranchOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubDeleteBranch: CapabilityDefinition<
  typeof DeleteBranchInputSchema,
  typeof DeleteBranchOutputSchema
> = {
  name: "github.deleteBranch",
  description: "Delete a branch from a GitHub repository. WARNING: This action is irreversible and may break workflows.",
  inputSchema: DeleteBranchInputSchema,
  outputSchema: DeleteBranchOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

// Export all branch capabilities
export const branchCapabilities = {
  "github.listBranches": githubListBranches,
  "github.getBranch": githubGetBranch,
  "github.createBranch": githubCreateBranch,
  "github.deleteBranch": githubDeleteBranch,
} as const;
