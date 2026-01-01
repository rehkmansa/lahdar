import { Octokit } from "@octokit/rest";
import type {
  // Issues
  CreateIssueInput,
  CreateIssueOutput,
  CommentIssueInput,
  CommentIssueOutput,
  ListIssuesInput,
  ListIssuesOutput,
  // Pull Requests
  CreatePullRequestInput,
  CreatePullRequestOutput,
  ListPullRequestsInput,
  ListPullRequestsOutput,
  GetPullRequestInput,
  GetPullRequestOutput,
  UpdatePullRequestInput,
  UpdatePullRequestOutput,
  MergePullRequestInput,
  MergePullRequestOutput,
  CommentPullRequestInput,
  CommentPullRequestOutput,
  RequestReviewersInput,
  RequestReviewersOutput,
  ListPullRequestFilesInput,
  ListPullRequestFilesOutput,
  // Content
  GetFileContentsInput,
  GetFileContentsOutput,
  CreateOrUpdateFileInput,
  CreateOrUpdateFileOutput,
  DeleteFileInput,
  DeleteFileOutput,
  ListDirectoryContentsInput,
  ListDirectoryContentsOutput,
  // Branches
  ListBranchesInput,
  ListBranchesOutput,
  GetBranchInput,
  GetBranchOutput,
  CreateBranchInput,
  CreateBranchOutput,
  DeleteBranchInput,
  DeleteBranchOutput,
  // Labels
  CreateLabelInput,
  CreateLabelOutput,
  ListLabelsInput,
  ListLabelsOutput,
  DeleteLabelInput,
  DeleteLabelOutput,
  AddLabelsToIssueInput,
  AddLabelsToIssueOutput,
  RemoveLabelFromIssueInput,
  RemoveLabelFromIssueOutput,
  // Repositories
  GetRepositoryInput,
  GetRepositoryOutput,
  ListRepositoriesInput,
  ListRepositoriesOutput,
} from "../../../shared/capabilities/github";

export type GitHubCapability =
  // Issues
  | "github.createIssue"
  | "github.commentIssue"
  | "github.listIssues"
  // Pull Requests
  | "github.createPullRequest"
  | "github.listPullRequests"
  | "github.getPullRequest"
  | "github.updatePullRequest"
  | "github.mergePullRequest"
  | "github.commentPullRequest"
  | "github.requestReviewers"
  | "github.listPullRequestFiles"
  // Content
  | "github.getFileContents"
  | "github.createOrUpdateFile"
  | "github.deleteFile"
  | "github.listDirectoryContents"
  // Branches
  | "github.listBranches"
  | "github.getBranch"
  | "github.createBranch"
  | "github.deleteBranch"
  // Labels
  | "github.createLabel"
  | "github.listLabels"
  | "github.deleteLabel"
  | "github.addLabelsToIssue"
  | "github.removeLabelFromIssue"
  // Repositories
  | "github.getRepository"
  | "github.listRepositories";

type ExecutorResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; code: string };

function createOctokit(accessToken: string): Octokit {
  return new Octokit({ auth: accessToken });
}

// ============================================
// ISSUE EXECUTORS
// ============================================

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

// ============================================
// PULL REQUEST EXECUTORS
// ============================================

async function createPullRequest(
  octokit: Octokit,
  input: CreatePullRequestInput
): Promise<ExecutorResult<CreatePullRequestOutput>> {
  try {
    const response = await octokit.pulls.create({
      owner: input.owner,
      repo: input.repo,
      title: input.title,
      body: input.body,
      head: input.head,
      base: input.base,
      draft: input.draft,
      maintainer_can_modify: input.maintainerCanModify,
    });

    return {
      success: true,
      data: {
        prNumber: response.data.number,
        url: response.data.html_url,
        state: response.data.state as "open" | "closed",
        draft: response.data.draft ?? false,
        createdAt: response.data.created_at,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function listPullRequests(
  octokit: Octokit,
  input: ListPullRequestsInput
): Promise<ExecutorResult<ListPullRequestsOutput>> {
  try {
    const response = await octokit.pulls.list({
      owner: input.owner,
      repo: input.repo,
      state: input.state ?? "open",
      head: input.head,
      base: input.base,
      per_page: input.perPage ?? 30,
      page: input.page ?? 1,
    });

    const pullRequests = response.data.map((pr) => ({
      number: pr.number,
      title: pr.title,
      body: pr.body,
      state: pr.state,
      url: pr.html_url,
      head: {
        ref: pr.head.ref,
        sha: pr.head.sha,
      },
      base: {
        ref: pr.base.ref,
        sha: pr.base.sha,
      },
      draft: pr.draft ?? false,
      merged: pr.state === "closed" && (pr as any).merged_at !== null,
      createdAt: pr.created_at,
      updatedAt: pr.updated_at,
    }));

    return {
      success: true,
      data: {
        pullRequests,
        totalCount: pullRequests.length,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function getPullRequest(
  octokit: Octokit,
  input: GetPullRequestInput
): Promise<ExecutorResult<GetPullRequestOutput>> {
  try {
    const response = await octokit.pulls.get({
      owner: input.owner,
      repo: input.repo,
      pull_number: input.prNumber,
    });

    return {
      success: true,
      data: {
        number: response.data.number,
        title: response.data.title,
        body: response.data.body,
        state: response.data.state,
        url: response.data.html_url,
        head: {
          ref: response.data.head.ref,
          sha: response.data.head.sha,
        },
        base: {
          ref: response.data.base.ref,
          sha: response.data.base.sha,
        },
        draft: response.data.draft ?? false,
        merged: response.data.merged ?? false,
        createdAt: response.data.created_at,
        updatedAt: response.data.updated_at,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function updatePullRequest(
  octokit: Octokit,
  input: UpdatePullRequestInput
): Promise<ExecutorResult<UpdatePullRequestOutput>> {
  try {
    const response = await octokit.pulls.update({
      owner: input.owner,
      repo: input.repo,
      pull_number: input.prNumber,
      title: input.title,
      body: input.body,
      state: input.state,
      base: input.base,
    });

    return {
      success: true,
      data: {
        prNumber: response.data.number,
        url: response.data.html_url,
        state: response.data.state as "open" | "closed",
        updatedAt: response.data.updated_at,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function mergePullRequest(
  octokit: Octokit,
  input: MergePullRequestInput
): Promise<ExecutorResult<MergePullRequestOutput>> {
  try {
    const response = await octokit.pulls.merge({
      owner: input.owner,
      repo: input.repo,
      pull_number: input.prNumber,
      commit_title: input.commitTitle,
      commit_message: input.commitMessage,
      merge_method: input.mergeMethod,
    });

    return {
      success: true,
      data: {
        sha: response.data.sha,
        merged: response.data.merged,
        message: response.data.message,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function commentPullRequest(
  octokit: Octokit,
  input: CommentPullRequestInput
): Promise<ExecutorResult<CommentPullRequestOutput>> {
  try {
    const response = await octokit.issues.createComment({
      owner: input.owner,
      repo: input.repo,
      issue_number: input.prNumber,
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

async function requestReviewers(
  octokit: Octokit,
  input: RequestReviewersInput
): Promise<ExecutorResult<RequestReviewersOutput>> {
  try {
    const response = await octokit.pulls.requestReviewers({
      owner: input.owner,
      repo: input.repo,
      pull_number: input.prNumber,
      reviewers: input.reviewers,
      team_reviewers: input.teamReviewers,
    });

    return {
      success: true,
      data: {
        url: response.data.html_url,
        requestedReviewers: response.data.requested_reviewers?.map((r) => r.login) ?? [],
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function listPullRequestFiles(
  octokit: Octokit,
  input: ListPullRequestFilesInput
): Promise<ExecutorResult<ListPullRequestFilesOutput>> {
  try {
    const response = await octokit.pulls.listFiles({
      owner: input.owner,
      repo: input.repo,
      pull_number: input.prNumber,
      per_page: input.perPage ?? 30,
      page: input.page ?? 1,
    });

    const files = response.data.map((file) => ({
      filename: file.filename,
      status: file.status,
      additions: file.additions,
      deletions: file.deletions,
      changes: file.changes,
      patch: file.patch,
    }));

    return {
      success: true,
      data: {
        files,
        totalCount: files.length,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

// ============================================
// CONTENT/FILE EXECUTORS
// ============================================

async function getFileContents(
  octokit: Octokit,
  input: GetFileContentsInput
): Promise<ExecutorResult<GetFileContentsOutput>> {
  try {
    const response = await octokit.repos.getContent({
      owner: input.owner,
      repo: input.repo,
      path: input.path,
      ref: input.ref,
    });

    // Handle directory vs file
    if (Array.isArray(response.data)) {
      return {
        success: false,
        error: "Path is a directory. Use listDirectoryContents instead.",
        code: "GITHUB_PATH_IS_DIRECTORY",
      };
    }

    const file = response.data as {
      content?: string;
      encoding?: string;
      sha: string;
      size: number;
      html_url: string;
    };

    if (!file.content) {
      return {
        success: false,
        error: "File content not available (may be too large)",
        code: "GITHUB_CONTENT_UNAVAILABLE",
      };
    }

    return {
      success: true,
      data: {
        content:
          file.encoding === "base64"
            ? Buffer.from(file.content, "base64").toString("utf-8")
            : file.content,
        sha: file.sha,
        size: file.size,
        url: file.html_url,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function createOrUpdateFile(
  octokit: Octokit,
  input: CreateOrUpdateFileInput
): Promise<ExecutorResult<CreateOrUpdateFileOutput>> {
  try {
    const response = await octokit.repos.createOrUpdateFileContents({
      owner: input.owner,
      repo: input.repo,
      path: input.path,
      message: input.message,
      content: input.content,
      sha: input.sha,
      branch: input.branch,
    });

    return {
      success: true,
      data: {
        contentSha: response.data.content?.sha ?? "",
        commitSha: response.data.commit.sha ?? "",
        commitUrl: response.data.commit.html_url ?? "",
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function deleteFile(
  octokit: Octokit,
  input: DeleteFileInput
): Promise<ExecutorResult<DeleteFileOutput>> {
  try {
    const response = await octokit.repos.deleteFile({
      owner: input.owner,
      repo: input.repo,
      path: input.path,
      message: input.message,
      sha: input.sha,
      branch: input.branch,
    });

    return {
      success: true,
      data: {
        commitSha: response.data.commit?.sha ?? "",
        commitUrl: response.data.commit?.html_url ?? "",
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function listDirectoryContents(
  octokit: Octokit,
  input: ListDirectoryContentsInput
): Promise<ExecutorResult<ListDirectoryContentsOutput>> {
  try {
    const response = await octokit.repos.getContent({
      owner: input.owner,
      repo: input.repo,
      path: input.path ?? "",
      ref: input.ref,
    });

    if (!Array.isArray(response.data)) {
      return {
        success: false,
        error: "Path is a file. Use getFileContents instead.",
        code: "GITHUB_PATH_IS_FILE",
      };
    }

    const contents = response.data.map((item) => ({
      name: item.name,
      path: item.path,
      type: item.type as "file" | "dir" | "symlink" | "submodule",
      size: item.size,
      sha: item.sha,
      url: item.html_url ?? "",
    }));

    return {
      success: true,
      data: {
        contents,
        totalCount: contents.length,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

// ============================================
// BRANCH EXECUTORS
// ============================================

async function listBranches(
  octokit: Octokit,
  input: ListBranchesInput
): Promise<ExecutorResult<ListBranchesOutput>> {
  try {
    const response = await octokit.repos.listBranches({
      owner: input.owner,
      repo: input.repo,
      protected: input.protected,
      per_page: input.perPage ?? 30,
      page: input.page ?? 1,
    });

    const branches = response.data.map((branch) => ({
      name: branch.name,
      commitSha: branch.commit.sha,
      protected: branch.protected,
    }));

    return {
      success: true,
      data: {
        branches,
        totalCount: branches.length,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function getBranch(
  octokit: Octokit,
  input: GetBranchInput
): Promise<ExecutorResult<GetBranchOutput>> {
  try {
    const response = await octokit.repos.getBranch({
      owner: input.owner,
      repo: input.repo,
      branch: input.branch,
    });

    return {
      success: true,
      data: {
        name: response.data.name,
        commitSha: response.data.commit.sha,
        protected: response.data.protected,
        protectionUrl: response.data.protection_url,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function createBranch(
  octokit: Octokit,
  input: CreateBranchInput
): Promise<ExecutorResult<CreateBranchOutput>> {
  try {
    const ref = `refs/heads/${input.branch}`;
    const response = await octokit.git.createRef({
      owner: input.owner,
      repo: input.repo,
      ref,
      sha: input.sha,
    });

    return {
      success: true,
      data: {
        ref: response.data.ref,
        url: response.data.url,
        sha: response.data.object.sha,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function deleteBranch(
  octokit: Octokit,
  input: DeleteBranchInput
): Promise<ExecutorResult<DeleteBranchOutput>> {
  try {
    const ref = `heads/${input.branch}`;
    await octokit.git.deleteRef({
      owner: input.owner,
      repo: input.repo,
      ref,
    });

    return {
      success: true,
      data: {
        success: true,
        message: `Branch '${input.branch}' deleted successfully`,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

// ============================================
// LABEL EXECUTORS
// ============================================

async function createLabel(
  octokit: Octokit,
  input: CreateLabelInput
): Promise<ExecutorResult<CreateLabelOutput>> {
  try {
    const response = await octokit.issues.createLabel({
      owner: input.owner,
      repo: input.repo,
      name: input.name,
      color: input.color,
      description: input.description,
    });

    return {
      success: true,
      data: {
        id: response.data.id,
        name: response.data.name,
        color: response.data.color,
        description: response.data.description ?? null,
        url: response.data.url,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function listLabels(
  octokit: Octokit,
  input: ListLabelsInput
): Promise<ExecutorResult<ListLabelsOutput>> {
  try {
    const response = await octokit.issues.listLabelsForRepo({
      owner: input.owner,
      repo: input.repo,
      per_page: input.perPage ?? 30,
      page: input.page ?? 1,
    });

    const labels = response.data.map((label) => ({
      id: label.id,
      name: label.name,
      color: label.color,
      description: label.description ?? null,
      url: label.url,
    }));

    return {
      success: true,
      data: {
        labels,
        totalCount: labels.length,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function deleteLabel(
  octokit: Octokit,
  input: DeleteLabelInput
): Promise<ExecutorResult<DeleteLabelOutput>> {
  try {
    await octokit.issues.deleteLabel({
      owner: input.owner,
      repo: input.repo,
      name: input.name,
    });

    return {
      success: true,
      data: {
        success: true,
        message: `Label '${input.name}' deleted successfully`,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function addLabelsToIssue(
  octokit: Octokit,
  input: AddLabelsToIssueInput
): Promise<ExecutorResult<AddLabelsToIssueOutput>> {
  try {
    const response = await octokit.issues.addLabels({
      owner: input.owner,
      repo: input.repo,
      issue_number: input.issueNumber,
      labels: input.labels,
    });

    return {
      success: true,
      data: {
        labels: response.data.map((label) => label.name),
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function removeLabelFromIssue(
  octokit: Octokit,
  input: RemoveLabelFromIssueInput
): Promise<ExecutorResult<RemoveLabelFromIssueOutput>> {
  try {
    const response = await octokit.issues.removeLabel({
      owner: input.owner,
      repo: input.repo,
      issue_number: input.issueNumber,
      name: input.name,
    });

    return {
      success: true,
      data: {
        labels: response.data.map((label) => label.name),
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

// ============================================
// REPOSITORY EXECUTORS
// ============================================

async function getRepository(
  octokit: Octokit,
  input: GetRepositoryInput
): Promise<ExecutorResult<GetRepositoryOutput>> {
  try {
    const response = await octokit.repos.get({
      owner: input.owner,
      repo: input.repo,
    });

    return {
      success: true,
      data: {
        id: response.data.id,
        name: response.data.name,
        fullName: response.data.full_name,
        description: response.data.description,
        url: response.data.html_url,
        defaultBranch: response.data.default_branch,
        visibility: response.data.visibility as "public" | "private" | "internal",
        private: response.data.private,
        fork: response.data.fork,
        archived: response.data.archived,
        disabled: response.data.disabled,
        createdAt: response.data.created_at,
        updatedAt: response.data.updated_at,
        pushedAt: response.data.pushed_at,
        language: response.data.language,
        stargazersCount: response.data.stargazers_count,
        watchersCount: response.data.watchers_count,
        forksCount: response.data.forks_count,
        openIssuesCount: response.data.open_issues_count,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

async function listRepositories(
  octokit: Octokit,
  input: ListRepositoriesInput
): Promise<ExecutorResult<ListRepositoriesOutput>> {
  try {
    const response = await octokit.repos.listForAuthenticatedUser({
      visibility: input.visibility,
      affiliation: input.affiliation,
      sort: input.sort,
      direction: input.direction,
      per_page: input.perPage ?? 30,
      page: input.page ?? 1,
    });

    const repositories = response.data.map((repo) => ({
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description,
      url: repo.html_url,
      defaultBranch: repo.default_branch ?? "main",
      visibility: (repo.visibility ?? (repo.private ? "private" : "public")) as
        | "public"
        | "private"
        | "internal",
      private: repo.private,
      fork: repo.fork,
      archived: repo.archived ?? false,
      disabled: repo.disabled ?? false,
      createdAt: repo.created_at ?? new Date().toISOString(),
      updatedAt: repo.updated_at ?? new Date().toISOString(),
      pushedAt: repo.pushed_at,
      language: repo.language,
      stargazersCount: repo.stargazers_count ?? 0,
      watchersCount: repo.watchers_count ?? 0,
      forksCount: repo.forks_count ?? 0,
      openIssuesCount: repo.open_issues_count ?? 0,
    }));

    return {
      success: true,
      data: {
        repositories,
        totalCount: repositories.length,
      },
    };
  } catch (error: unknown) {
    return handleGitHubError(error);
  }
}

// ============================================
// ERROR HANDLING
// ============================================

function handleGitHubError(error: unknown): ExecutorResult<never> {
  if (error instanceof Error) {
    const message = error.message;

    // Enhanced error handling with new error codes
    if (message.includes("Bad credentials")) {
      return {
        success: false,
        error: "Invalid GitHub credentials",
        code: "GITHUB_AUTH_ERROR",
      };
    }
    if (message.includes("403") || message.includes("Forbidden")) {
      return {
        success: false,
        error: "Insufficient permissions",
        code: "GITHUB_FORBIDDEN",
      };
    }
    if (message.includes("Not Found") || message.includes("404")) {
      return {
        success: false,
        error: "Repository not found or inaccessible",
        code: "GITHUB_NOT_FOUND",
      };
    }
    if (message.includes("rate limit")) {
      return {
        success: false,
        error: "GitHub API rate limit exceeded",
        code: "GITHUB_RATE_LIMIT",
      };
    }
    if (message.includes("Validation Failed")) {
      return {
        success: false,
        error: "GitHub validation failed",
        code: "GITHUB_VALIDATION_ERROR",
      };
    }
    if (message.includes("merge conflict")) {
      return {
        success: false,
        error: "Merge conflict detected",
        code: "GITHUB_MERGE_CONFLICT",
      };
    }

    return { success: false, error: message, code: "GITHUB_ERROR" };
  }

  return {
    success: false,
    error: "Unknown GitHub error",
    code: "GITHUB_UNKNOWN_ERROR",
  };
}

// ============================================
// EXECUTOR MAP & MAIN FUNCTION
// ============================================

const executorMap: Record<
  GitHubCapability,
  (octokit: Octokit, input: any) => Promise<ExecutorResult<any>>
> = {
  // Issues
  "github.createIssue": createIssue,
  "github.commentIssue": commentIssue,
  "github.listIssues": listIssues,
  // Pull Requests
  "github.createPullRequest": createPullRequest,
  "github.listPullRequests": listPullRequests,
  "github.getPullRequest": getPullRequest,
  "github.updatePullRequest": updatePullRequest,
  "github.mergePullRequest": mergePullRequest,
  "github.commentPullRequest": commentPullRequest,
  "github.requestReviewers": requestReviewers,
  "github.listPullRequestFiles": listPullRequestFiles,
  // Content
  "github.getFileContents": getFileContents,
  "github.createOrUpdateFile": createOrUpdateFile,
  "github.deleteFile": deleteFile,
  "github.listDirectoryContents": listDirectoryContents,
  // Branches
  "github.listBranches": listBranches,
  "github.getBranch": getBranch,
  "github.createBranch": createBranch,
  "github.deleteBranch": deleteBranch,
  // Labels
  "github.createLabel": createLabel,
  "github.listLabels": listLabels,
  "github.deleteLabel": deleteLabel,
  "github.addLabelsToIssue": addLabelsToIssue,
  "github.removeLabelFromIssue": removeLabelFromIssue,
  // Repositories
  "github.getRepository": getRepository,
  "github.listRepositories": listRepositories,
};

export async function executeGitHubCapability(
  capability: GitHubCapability,
  input: unknown,
  accessToken: string
): Promise<ExecutorResult<unknown>> {
  const octokit = createOctokit(accessToken);
  const executor = executorMap[capability];

  if (!executor) {
    return {
      success: false,
      error: `Unknown GitHub capability: ${capability}`,
      code: "UNKNOWN_CAPABILITY",
    };
  }

  return executor(octokit, input);
}
