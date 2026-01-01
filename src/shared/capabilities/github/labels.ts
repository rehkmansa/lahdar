import { z } from "zod";
import type { CapabilityDefinition } from "../types";
import { RepoIdentifierSchema, PaginationInputSchema, GitHubUrlSchema } from "./common";

// ============================================
// LABELS
// ============================================

// --- Input Schemas ---

export const CreateLabelInputSchema = RepoIdentifierSchema.extend({
  name: z.string().min(1, "Label name is required"),
  color: z.string().regex(/^[0-9A-Fa-f]{6}$/, "Color must be a 6-character hex code without #"),
  description: z.string().optional(),
});
export type CreateLabelInput = z.infer<typeof CreateLabelInputSchema>;

export const ListLabelsInputSchema = RepoIdentifierSchema.extend({
  ...PaginationInputSchema.shape,
});
export type ListLabelsInput = z.infer<typeof ListLabelsInputSchema>;

export const DeleteLabelInputSchema = RepoIdentifierSchema.extend({
  name: z.string().min(1, "Label name is required"),
});
export type DeleteLabelInput = z.infer<typeof DeleteLabelInputSchema>;

export const AddLabelsToIssueInputSchema = RepoIdentifierSchema.extend({
  issueNumber: z.number().int().positive("Issue number must be positive"),
  labels: z.array(z.string()).min(1, "At least one label is required"),
});
export type AddLabelsToIssueInput = z.infer<typeof AddLabelsToIssueInputSchema>;

export const RemoveLabelFromIssueInputSchema = RepoIdentifierSchema.extend({
  issueNumber: z.number().int().positive("Issue number must be positive"),
  name: z.string().min(1, "Label name is required"),
});
export type RemoveLabelFromIssueInput = z.infer<typeof RemoveLabelFromIssueInputSchema>;

// --- Output Schemas ---

const LabelSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  color: z.string(),
  description: z.string().nullable(),
  url: GitHubUrlSchema,
});

export const CreateLabelOutputSchema = LabelSchema;
export type CreateLabelOutput = z.infer<typeof CreateLabelOutputSchema>;

export const ListLabelsOutputSchema = z.object({
  labels: z.array(LabelSchema),
  totalCount: z.number().int().nonnegative(),
});
export type ListLabelsOutput = z.infer<typeof ListLabelsOutputSchema>;

export const DeleteLabelOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});
export type DeleteLabelOutput = z.infer<typeof DeleteLabelOutputSchema>;

export const AddLabelsToIssueOutputSchema = z.object({
  labels: z.array(z.string()),
});
export type AddLabelsToIssueOutput = z.infer<typeof AddLabelsToIssueOutputSchema>;

export const RemoveLabelFromIssueOutputSchema = z.object({
  labels: z.array(z.string()),
});
export type RemoveLabelFromIssueOutput = z.infer<typeof RemoveLabelFromIssueOutputSchema>;

// --- Capability Definitions ---

export const githubCreateLabel: CapabilityDefinition<
  typeof CreateLabelInputSchema,
  typeof CreateLabelOutputSchema
> = {
  name: "github.createLabel",
  description: "Create a new label in a GitHub repository.",
  inputSchema: CreateLabelInputSchema,
  outputSchema: CreateLabelOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubListLabels: CapabilityDefinition<
  typeof ListLabelsInputSchema,
  typeof ListLabelsOutputSchema
> = {
  name: "github.listLabels",
  description: "List all labels in a GitHub repository.",
  inputSchema: ListLabelsInputSchema,
  outputSchema: ListLabelsOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

export const githubDeleteLabel: CapabilityDefinition<
  typeof DeleteLabelInputSchema,
  typeof DeleteLabelOutputSchema
> = {
  name: "github.deleteLabel",
  description: "Delete a label from a GitHub repository. WARNING: This may cause organizational disruption.",
  inputSchema: DeleteLabelInputSchema,
  outputSchema: DeleteLabelOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubAddLabelsToIssue: CapabilityDefinition<
  typeof AddLabelsToIssueInputSchema,
  typeof AddLabelsToIssueOutputSchema
> = {
  name: "github.addLabelsToIssue",
  description: "Add labels to an issue or pull request.",
  inputSchema: AddLabelsToIssueInputSchema,
  outputSchema: AddLabelsToIssueOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubRemoveLabelFromIssue: CapabilityDefinition<
  typeof RemoveLabelFromIssueInputSchema,
  typeof RemoveLabelFromIssueOutputSchema
> = {
  name: "github.removeLabelFromIssue",
  description: "Remove a label from an issue or pull request.",
  inputSchema: RemoveLabelFromIssueInputSchema,
  outputSchema: RemoveLabelFromIssueOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

// Export all label capabilities
export const labelCapabilities = {
  "github.createLabel": githubCreateLabel,
  "github.listLabels": githubListLabels,
  "github.deleteLabel": githubDeleteLabel,
  "github.addLabelsToIssue": githubAddLabelsToIssue,
  "github.removeLabelFromIssue": githubRemoveLabelFromIssue,
} as const;
