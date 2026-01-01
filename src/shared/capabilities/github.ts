import { z } from "zod";
import type { CapabilityDefinition } from "./types";

// --- Input Schemas ---

export const CreateIssueInputSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
  title: z.string().min(1),
  body: z.string().optional(),
  labels: z.array(z.string()).optional(),
  assignees: z.array(z.string()).optional(),
});
export type CreateIssueInput = z.infer<typeof CreateIssueInputSchema>;

export const CommentIssueInputSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
  issueNumber: z.number().int().positive(),
  body: z.string().min(1),
});
export type CommentIssueInput = z.infer<typeof CommentIssueInputSchema>;

export const ListIssuesInputSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
  state: z.enum(["open", "closed", "all"]).optional(),
  labels: z.array(z.string()).optional(),
  perPage: z.number().int().min(1).max(100).optional(),
  page: z.number().int().min(1).optional(),
});
export type ListIssuesInput = z.infer<typeof ListIssuesInputSchema>;

// --- Output Schemas ---

export const CreateIssueOutputSchema = z.object({
  issueNumber: z.number().int().positive(),
  url: z.string().url(),
  state: z.string(),
  createdAt: z.string(),
});
export type CreateIssueOutput = z.infer<typeof CreateIssueOutputSchema>;

export const CommentIssueOutputSchema = z.object({
  commentId: z.number().int().positive(),
  url: z.string().url(),
  createdAt: z.string(),
});
export type CommentIssueOutput = z.infer<typeof CommentIssueOutputSchema>;

const IssueSchema = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  state: z.string(),
  url: z.string().url(),
  createdAt: z.string(),
  updatedAt: z.string(),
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
