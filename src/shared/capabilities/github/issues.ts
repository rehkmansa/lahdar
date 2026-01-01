import { z } from "zod";
import type { CapabilityDefinition } from "../types";
import {
  RepoIdentifierSchema,
  PaginationInputSchema,
  IssueStateSchema,
  GitHubUrlSchema,
  ISODateStringSchema,
} from "./common";

// ============================================
// ISSUES
// ============================================

// --- Input Schemas ---

export const CreateIssueInputSchema = RepoIdentifierSchema.extend({
  title: z.string().min(1, "Title is required"),
  body: z.string().optional(),
  labels: z.array(z.string()).optional(),
  assignees: z.array(z.string()).optional(),
});
export type CreateIssueInput = z.infer<typeof CreateIssueInputSchema>;

export const CommentIssueInputSchema = RepoIdentifierSchema.extend({
  issueNumber: z.number().int().positive("Issue number must be positive"),
  body: z.string().min(1, "Comment body is required"),
});
export type CommentIssueInput = z.infer<typeof CommentIssueInputSchema>;

export const ListIssuesInputSchema = RepoIdentifierSchema.extend({
  state: IssueStateSchema.optional(),
  labels: z.array(z.string()).optional(),
  ...PaginationInputSchema.shape,
});
export type ListIssuesInput = z.infer<typeof ListIssuesInputSchema>;

// --- Output Schemas ---

export const CreateIssueOutputSchema = z.object({
  issueNumber: z.number().int().positive(),
  url: GitHubUrlSchema,
  state: z.string(),
  createdAt: ISODateStringSchema,
});
export type CreateIssueOutput = z.infer<typeof CreateIssueOutputSchema>;

export const CommentIssueOutputSchema = z.object({
  commentId: z.number().int().positive(),
  url: GitHubUrlSchema,
  createdAt: ISODateStringSchema,
});
export type CommentIssueOutput = z.infer<typeof CommentIssueOutputSchema>;

const IssueSchema = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  state: z.string(),
  url: GitHubUrlSchema,
  createdAt: ISODateStringSchema,
  updatedAt: ISODateStringSchema,
});

export const ListIssuesOutputSchema = z.object({
  issues: z.array(IssueSchema),
  totalCount: z.number().int().nonnegative(),
});
export type ListIssuesOutput = z.infer<typeof ListIssuesOutputSchema>;

// --- Capability Definitions ---

export const githubCreateIssue: CapabilityDefinition<
  typeof CreateIssueInputSchema,
  typeof CreateIssueOutputSchema
> = {
  name: "github.createIssue",
  description: "Create a new issue in a GitHub repository.",
  inputSchema: CreateIssueInputSchema,
  outputSchema: CreateIssueOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubCommentIssue: CapabilityDefinition<
  typeof CommentIssueInputSchema,
  typeof CommentIssueOutputSchema
> = {
  name: "github.commentIssue",
  description: "Add a comment to an existing GitHub issue.",
  inputSchema: CommentIssueInputSchema,
  outputSchema: CommentIssueOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubListIssues: CapabilityDefinition<
  typeof ListIssuesInputSchema,
  typeof ListIssuesOutputSchema
> = {
  name: "github.listIssues",
  description: "List issues in a GitHub repository with optional filters.",
  inputSchema: ListIssuesInputSchema,
  outputSchema: ListIssuesOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

//Export all issue capabilities for easy access
export const issueCapabilities = {
  "github.createIssue": githubCreateIssue,
  "github.commentIssue": githubCommentIssue,
  "github.listIssues": githubListIssues,
} as const;
