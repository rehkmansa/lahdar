import { z } from "zod";
import type { CapabilityDefinition } from "../types";
import {
  RepoIdentifierSchema,
  PaginationInputSchema,
  PullRequestStateSchema,
  MergeMethodSchema,
  GitHubUrlSchema,
  ISODateStringSchema,
} from "./common";

// ============================================
// PULL REQUESTS
// ============================================

// --- Input Schemas ---

export const CreatePullRequestInputSchema = RepoIdentifierSchema.extend({
  title: z.string().min(1, "Title is required"),
  body: z.string().optional(),
  head: z.string().min(1, "Head branch is required").describe("Branch name to merge from"),
  base: z.string().min(1, "Base branch is required").describe("Branch name to merge into"),
  draft: z.boolean().optional(),
  maintainerCanModify: z.boolean().optional(),
});
export type CreatePullRequestInput = z.infer<typeof CreatePullRequestInputSchema>;

export const ListPullRequestsInputSchema = RepoIdentifierSchema.extend({
  state: PullRequestStateSchema.optional(),
  head: z.string().optional().describe("Filter by head user or branch"),
  base: z.string().optional().describe("Filter by base branch"),
  ...PaginationInputSchema.shape,
});
export type ListPullRequestsInput = z.infer<typeof ListPullRequestsInputSchema>;

export const GetPullRequestInputSchema = RepoIdentifierSchema.extend({
  prNumber: z.number().int().positive("PR number must be positive"),
});
export type GetPullRequestInput = z.infer<typeof GetPullRequestInputSchema>;

export const UpdatePullRequestInputSchema = RepoIdentifierSchema.extend({
  prNumber: z.number().int().positive("PR number must be positive"),
  title: z.string().min(1).optional(),
  body: z.string().optional(),
  state: z.enum(["open", "closed"]).optional(),
  base: z.string().optional().describe("New base branch"),
});
export type UpdatePullRequestInput = z.infer<typeof UpdatePullRequestInputSchema>;

export const MergePullRequestInputSchema = RepoIdentifierSchema.extend({
  prNumber: z.number().int().positive("PR number must be positive"),
  commitTitle: z.string().optional(),
  commitMessage: z.string().optional(),
  mergeMethod: MergeMethodSchema.optional().default("merge"),
});
export type MergePullRequestInput = z.infer<typeof MergePullRequestInputSchema>;

export const CommentPullRequestInputSchema = RepoIdentifierSchema.extend({
  prNumber: z.number().int().positive("PR number must be positive"),
  body: z.string().min(1, "Comment body is required"),
});
export type CommentPullRequestInput = z.infer<typeof CommentPullRequestInputSchema>;

export const RequestReviewersInputSchema = RepoIdentifierSchema.extend({
  prNumber: z.number().int().positive("PR number must be positive"),
  reviewers: z.array(z.string()).min(1, "At least one reviewer is required"),
  teamReviewers: z.array(z.string()).optional(),
});
export type RequestReviewersInput = z.infer<typeof RequestReviewersInputSchema>;

export const ListPullRequestFilesInputSchema = RepoIdentifierSchema.extend({
  prNumber: z.number().int().positive("PR number must be positive"),
  ...PaginationInputSchema.shape,
});
export type ListPullRequestFilesInput = z.infer<typeof ListPullRequestFilesInputSchema>;

// --- Output Schemas ---

export const CreatePullRequestOutputSchema = z.object({
  prNumber: z.number().int().positive(),
  url: GitHubUrlSchema,
  state: z.enum(["open", "closed"]),
  draft: z.boolean(),
  createdAt: ISODateStringSchema,
});
export type CreatePullRequestOutput = z.infer<typeof CreatePullRequestOutputSchema>;

const PullRequestSchema = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  body: z.string().nullable(),
  state: z.string(),
  url: GitHubUrlSchema,
  head: z.object({
    ref: z.string(),
    sha: z.string(),
  }),
  base: z.object({
    ref: z.string(),
    sha: z.string(),
  }),
  draft: z.boolean(),
  merged: z.boolean(),
  createdAt: ISODateStringSchema,
  updatedAt: ISODateStringSchema,
});

export const ListPullRequestsOutputSchema = z.object({
  pullRequests: z.array(PullRequestSchema),
  totalCount: z.number().int().nonnegative(),
});
export type ListPullRequestsOutput = z.infer<typeof ListPullRequestsOutputSchema>;

export const GetPullRequestOutputSchema = PullRequestSchema;
export type GetPullRequestOutput = z.infer<typeof GetPullRequestOutputSchema>;

export const UpdatePullRequestOutputSchema = z.object({
  prNumber: z.number().int().positive(),
  url: GitHubUrlSchema,
  state: z.enum(["open", "closed"]),
  updatedAt: ISODateStringSchema,
});
export type UpdatePullRequestOutput = z.infer<typeof UpdatePullRequestOutputSchema>;

export const MergePullRequestOutputSchema = z.object({
  sha: z.string(),
  merged: z.boolean(),
  message: z.string(),
});
export type MergePullRequestOutput = z.infer<typeof MergePullRequestOutputSchema>;

export const CommentPullRequestOutputSchema = z.object({
  commentId: z.number().int().positive(),
  url: GitHubUrlSchema,
  createdAt: ISODateStringSchema,
});
export type CommentPullRequestOutput = z.infer<typeof CommentPullRequestOutputSchema>;

export const RequestReviewersOutputSchema = z.object({
  url: GitHubUrlSchema,
  requestedReviewers: z.array(z.string()),
});
export type RequestReviewersOutput = z.infer<typeof RequestReviewersOutputSchema>;

const FileChangeSchema = z.object({
  filename: z.string(),
  status: z.string(),
  additions: z.number().int().nonnegative(),
  deletions: z.number().int().nonnegative(),
  changes: z.number().int().nonnegative(),
  patch: z.string().optional(),
});

export const ListPullRequestFilesOutputSchema = z.object({
  files: z.array(FileChangeSchema),
  totalCount: z.number().int().nonnegative(),
});
export type ListPullRequestFilesOutput = z.infer<typeof ListPullRequestFilesOutputSchema>;

// --- Capability Definitions ---

export const githubCreatePullRequest: CapabilityDefinition<
  typeof CreatePullRequestInputSchema,
  typeof CreatePullRequestOutputSchema
> = {
  name: "github.createPullRequest",
  description: "Create a new pull request in a GitHub repository.",
  inputSchema: CreatePullRequestInputSchema,
  outputSchema: CreatePullRequestOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubListPullRequests: CapabilityDefinition<
  typeof ListPullRequestsInputSchema,
  typeof ListPullRequestsOutputSchema
> = {
  name: "github.listPullRequests",
  description: "List pull requests in a GitHub repository with optional filters.",
  inputSchema: ListPullRequestsInputSchema,
  outputSchema: ListPullRequestsOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

export const githubGetPullRequest: CapabilityDefinition<
  typeof GetPullRequestInputSchema,
  typeof GetPullRequestOutputSchema
> = {
  name: "github.getPullRequest",
  description: "Get details of a specific pull request.",
  inputSchema: GetPullRequestInputSchema,
  outputSchema: GetPullRequestOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

export const githubUpdatePullRequest: CapabilityDefinition<
  typeof UpdatePullRequestInputSchema,
  typeof UpdatePullRequestOutputSchema
> = {
  name: "github.updatePullRequest",
  description: "Update a pull request's title, body, state, or base branch.",
  inputSchema: UpdatePullRequestInputSchema,
  outputSchema: UpdatePullRequestOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubMergePullRequest: CapabilityDefinition<
  typeof MergePullRequestInputSchema,
  typeof MergePullRequestOutputSchema
> = {
  name: "github.mergePullRequest",
  description: "Merge a pull request. WARNING: This action is irreversible and will affect the target branch.",
  inputSchema: MergePullRequestInputSchema,
  outputSchema: MergePullRequestOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubCommentPullRequest: CapabilityDefinition<
  typeof CommentPullRequestInputSchema,
  typeof CommentPullRequestOutputSchema
> = {
  name: "github.commentPullRequest",
  description: "Add a comment to a pull request.",
  inputSchema: CommentPullRequestInputSchema,
  outputSchema: CommentPullRequestOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubRequestReviewers: CapabilityDefinition<
  typeof RequestReviewersInputSchema,
  typeof RequestReviewersOutputSchema
> = {
  name: "github.requestReviewers",
  description: "Request reviewers for a pull request.",
  inputSchema: RequestReviewersInputSchema,
  outputSchema: RequestReviewersOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubListPullRequestFiles: CapabilityDefinition<
  typeof ListPullRequestFilesInputSchema,
  typeof ListPullRequestFilesOutputSchema
> = {
  name: "github.listPullRequestFiles",
  description: "List files changed in a pull request.",
  inputSchema: ListPullRequestFilesInputSchema,
  outputSchema: ListPullRequestFilesOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

// Export all pull request capabilities
export const pullRequestCapabilities = {
  "github.createPullRequest": githubCreatePullRequest,
  "github.listPullRequests": githubListPullRequests,
  "github.getPullRequest": githubGetPullRequest,
  "github.updatePullRequest": githubUpdatePullRequest,
  "github.mergePullRequest": githubMergePullRequest,
  "github.commentPullRequest": githubCommentPullRequest,
  "github.requestReviewers": githubRequestReviewers,
  "github.listPullRequestFiles": githubListPullRequestFiles,
} as const;
