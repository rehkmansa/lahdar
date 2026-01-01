import { Octokit } from "@octokit/rest";
import type {
  CreateIssueInput,
  CreateIssueOutput,
  CommentIssueInput,
  CommentIssueOutput,
  ListIssuesInput,
  ListIssuesOutput,
} from "../../../shared/capabilities/github";

export type GitHubCapability =
  | "github.createIssue"
  | "github.commentIssue"
  | "github.listIssues";

type ExecutorResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; code: string };

function createOctokit(accessToken: string): Octokit {
  return new Octokit({ auth: accessToken });
}

async function createIssue(
  octokit: Octokit,
  input: CreateIssueInput
): Promise<ExecutorResult<CreateIssueOutput>> {
  try {
    const response = await octokit.issues.create({
      owner: input.owner,
      repo: input.repo,
      title: input.title,
      body: input.body,
      labels: input.labels,
      assignees: input.assignees,
    });

    return {
      success: true,
      data: {
        issueNumber: response.data.number,
        url: response.data.html_url,
        state: response.data.state,
        createdAt: response.data.created_at,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function commentIssue(
  octokit: Octokit,
  input: CommentIssueInput
): Promise<ExecutorResult<CommentIssueOutput>> {
  try {
    const response = await octokit.issues.createComment({
      owner: input.owner,
      repo: input.repo,
      issue_number: input.issueNumber,
      body: input.body,
    });

    return {
      success: true,
      data: {
        commentId: response.data.id,
        url: response.data.html_url,
        createdAt: response.data.created_at,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function listIssues(
  octokit: Octokit,
  input: ListIssuesInput
): Promise<ExecutorResult<ListIssuesOutput>> {
  try {
    const response = await octokit.issues.listForRepo({
      owner: input.owner,
      repo: input.repo,
      state: input.state ?? "open",
      labels: input.labels?.join(","),
      per_page: input.perPage ?? 30,
      page: input.page ?? 1,
    });

    const issues = response.data.map((issue) => ({
      number: issue.number,
      title: issue.title,
      state: issue.state,
      url: issue.html_url,
      createdAt: issue.created_at,
      updatedAt: issue.updated_at,
    }));

    return {
      success: true,
      data: {
        issues,
        totalCount: issues.length,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

function handleGitHubError(error: unknown): ExecutorResult<never> {
  if (error instanceof Error) {
    const message = error.message;

    if (message.includes("Bad credentials")) {
      return { success: false, error: "Invalid GitHub credentials", code: "GITHUB_AUTH_ERROR" };
    }
    if (message.includes("Not Found")) {
      return { success: false, error: "Repository not found or inaccessible", code: "GITHUB_NOT_FOUND" };
    }
    if (message.includes("rate limit")) {
      return { success: false, error: "GitHub API rate limit exceeded", code: "GITHUB_RATE_LIMIT" };
    }

    return { success: false, error: message, code: "GITHUB_ERROR" };
  }

  return { success: false, error: "Unknown GitHub error", code: "GITHUB_UNKNOWN_ERROR" };
}

export async function executeGitHubCapability(
  capability: GitHubCapability,
  input: unknown,
  accessToken: string
): Promise<ExecutorResult<unknown>> {
  const octokit = createOctokit(accessToken);

  switch (capability) {
    case "github.createIssue":
      return createIssue(octokit, input as CreateIssueInput);
    case "github.commentIssue":
      return commentIssue(octokit, input as CommentIssueInput);
    case "github.listIssues":
      return listIssues(octokit, input as ListIssuesInput);
    default:
      return { success: false, error: `Unknown GitHub capability: ${capability}`, code: "UNKNOWN_CAPABILITY" };
  }
}
