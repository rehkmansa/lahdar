import { z } from "zod";
import type { CapabilityDefinition } from "../types";
import { RepoIdentifierSchema, GitHubUrlSchema } from "./common";

// ============================================
// REPOSITORY CONTENT & FILES
// ============================================

// --- Input Schemas ---

export const GetFileContentsInputSchema = RepoIdentifierSchema.extend({
  path: z.string().min(1, "File path is required"),
  ref: z.string().optional().describe("Branch, tag, or commit SHA. Defaults to default branch."),
});
export type GetFileContentsInput = z.infer<typeof GetFileContentsInputSchema>;

export const CreateOrUpdateFileInputSchema = RepoIdentifierSchema.extend({
  path: z.string().min(1, "File path is required"),
  message: z.string().min(1, "Commit message is required"),
  content: z.string().min(1, "File content is required (base64-encoded)"),
  sha: z.string().optional().describe("Required for updates - blob SHA of existing file"),
  branch: z.string().optional().describe("Branch to commit to. Defaults to default branch."),
});
export type CreateOrUpdateFileInput = z.infer<typeof CreateOrUpdateFileInputSchema>;

export const DeleteFileInputSchema = RepoIdentifierSchema.extend({
  path: z.string().min(1, "File path is required"),
  message: z.string().min(1, "Commit message is required"),
  sha: z.string().min(1, "File SHA is required"),
  branch: z.string().optional().describe("Branch to commit to. Defaults to default branch."),
});
export type DeleteFileInput = z.infer<typeof DeleteFileInputSchema>;

export const ListDirectoryContentsInputSchema = RepoIdentifierSchema.extend({
  path: z.string().optional().default("").describe("Directory path. Defaults to root."),
  ref: z.string().optional().describe("Branch, tag, or commit SHA. Defaults to default branch."),
});
export type ListDirectoryContentsInput = z.infer<typeof ListDirectoryContentsInputSchema>;

// --- Output Schemas ---

export const GetFileContentsOutputSchema = z.object({
  content: z.string().describe("File content (UTF-8 decoded)"),
  sha: z.string().describe("Blob SHA of the file"),
  size: z.number().int().nonnegative(),
  url: GitHubUrlSchema,
});
export type GetFileContentsOutput = z.infer<typeof GetFileContentsOutputSchema>;

export const CreateOrUpdateFileOutputSchema = z.object({
  contentSha: z.string().describe("SHA of the file blob"),
  commitSha: z.string().describe("SHA of the commit"),
  commitUrl: GitHubUrlSchema,
});
export type CreateOrUpdateFileOutput = z.infer<typeof CreateOrUpdateFileOutputSchema>;

export const DeleteFileOutputSchema = z.object({
  commitSha: z.string().describe("SHA of the commit"),
  commitUrl: GitHubUrlSchema,
});
export type DeleteFileOutput = z.infer<typeof DeleteFileOutputSchema>;

const ContentItemSchema = z.object({
  name: z.string(),
  path: z.string(),
  type: z.enum(["file", "dir", "symlink", "submodule"]),
  size: z.number().int().nonnegative(),
  sha: z.string(),
  url: GitHubUrlSchema,
});

export const ListDirectoryContentsOutputSchema = z.object({
  contents: z.array(ContentItemSchema),
  totalCount: z.number().int().nonnegative(),
});
export type ListDirectoryContentsOutput = z.infer<typeof ListDirectoryContentsOutputSchema>;

// --- Capability Definitions ---

export const githubGetFileContents: CapabilityDefinition<
  typeof GetFileContentsInputSchema,
  typeof GetFileContentsOutputSchema
> = {
  name: "github.getFileContents",
  description: "Read the contents of a file from a GitHub repository.",
  inputSchema: GetFileContentsInputSchema,
  outputSchema: GetFileContentsOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

export const githubCreateOrUpdateFile: CapabilityDefinition<
  typeof CreateOrUpdateFileInputSchema,
  typeof CreateOrUpdateFileOutputSchema
> = {
  name: "github.createOrUpdateFile",
  description: "Create or update a file in a GitHub repository. Content must be base64-encoded.",
  inputSchema: CreateOrUpdateFileInputSchema,
  outputSchema: CreateOrUpdateFileOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubDeleteFile: CapabilityDefinition<
  typeof DeleteFileInputSchema,
  typeof DeleteFileOutputSchema
> = {
  name: "github.deleteFile",
  description: "Delete a file from a GitHub repository. WARNING: This action is irreversible.",
  inputSchema: DeleteFileInputSchema,
  outputSchema: DeleteFileOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "write",
};

export const githubListDirectoryContents: CapabilityDefinition<
  typeof ListDirectoryContentsInputSchema,
  typeof ListDirectoryContentsOutputSchema
> = {
  name: "github.listDirectoryContents",
  description: "List the contents of a directory in a GitHub repository.",
  inputSchema: ListDirectoryContentsInputSchema,
  outputSchema: ListDirectoryContentsOutputSchema,
  oauthScopes: ["repo"],
  riskLevel: "read",
};

// Export all content capabilities
export const contentCapabilities = {
  "github.getFileContents": githubGetFileContents,
  "github.createOrUpdateFile": githubCreateOrUpdateFile,
  "github.deleteFile": githubDeleteFile,
  "github.listDirectoryContents": githubListDirectoryContents,
} as const;
