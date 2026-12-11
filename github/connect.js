import {
  GitHubApiError,
  clearGitHubAuth,
  getRepoFile,
  githubRequest,
  readGitHubAuth,
  saveGitHubAuth,
} from "./api.js?v=20261211d";

async function invokeFirebaseGitHubOAuth({ allowPrivateRepos = false, includeWorkflowScope = true } = {}) {
  const authMod = await import("../firebase/auth.js?v=20261211d");
  if (typeof authMod.linkOrSignInGitHub === "function") {
    return authMod.linkOrSignInGitHub({ allowPrivateRepos, includeWorkflowScope });
  }
  if (typeof authMod.isDemo === "function" && authMod.isDemo()) {
    throw new Error("GitHub OAuth popup is unavailable in local demo mode. Use a fine-grained Personal Access Token below.");
  }
  const { auth, api } = await authMod.loadFirebase();
  const provider = new api.GithubAuthProvider();
  provider.addScope("public_repo");
  if (allowPrivateRepos) provider.addScope("repo");
  if (includeWorkflowScope) provider.addScope("workflow");
  provider.setCustomParameters({ allow_signup: "true" });

  let result;
  if (auth.currentUser) {
    try {
      result = await api.linkWithPopup(auth.currentUser, provider);
    } catch (linkErr) {
      if (linkErr?.code === "auth/provider-already-linked") {
        result = await api.reauthenticateWithPopup(auth.currentUser, provider);
      } else {
        throw linkErr;
      }
    }
  } else {
    result = await api.signInWithPopup(auth, provider);
  }
  const credential = api.GithubAuthProvider.credentialFromResult(result);
  const additional = typeof api.getAdditionalUserInfo === "function" ? api.getAdditionalUserInfo(result) : null;
  return {
    user: authMod.mapUser ? authMod.mapUser(result?.user) : result?.user || null,
    accessToken: credential?.accessToken || "",
    loginHint: additional?.username || additional?.profile?.login || "",
    avatarHint: additional?.profile?.avatar_url || result?.user?.photoURL || "",
  };
}

export async function connectGitHubWithToken(token, { fetchImpl = null, storage = null } = {}) {
  const clean = String(token || "").trim();
  if (!clean) {
    throw new GitHubApiError("Paste a GitHub Personal Access Token first.", { status: 400, code: "missing_token" });
  }
  const user = await githubRequest("/user", { token: clean, fetchImpl, storage });
  if (!user?.login) {
    throw new GitHubApiError("Could not read your GitHub username from that token.", { status: 422, code: "invalid_user" });
  }
  return saveGitHubAuth(
    {
      token: clean,
      login: user.login,
      avatarUrl: user.avatar_url || "",
      scope: "pat",
      tokenType: "pat",
    },
    storage
  );
}

export async function connectGitHubOAuth({ allowPrivateRepos = false, fetchImpl = null, storage = null } = {}) {
  const oauth = await invokeFirebaseGitHubOAuth({ allowPrivateRepos });
  const token = oauth?.accessToken || "";
  if (!token) {
    throw new GitHubApiError("GitHub did not return an access token. Try reconnecting or use a Personal Access Token.", {
      status: 401,
      code: "missing_oauth_token",
    });
  }
  let login = oauth?.loginHint || "";
  let avatarUrl = oauth?.avatarHint || "";
  try {
    const ghUser = await githubRequest("/user", { token, fetchImpl, storage });
    if (ghUser?.login) login = ghUser.login;
    if (ghUser?.avatar_url) avatarUrl = ghUser.avatar_url;
  } catch (err) {
    if (err instanceof GitHubApiError && err.status === 401) throw err;
  }
  if (!login) {
    throw new GitHubApiError("Connected to GitHub, but could not determine your GitHub username.", {
      status: 422,
      code: "missing_login",
    });
  }
  return {
    auth: saveGitHubAuth(
      {
        token,
        login,
        avatarUrl,
        scope: allowPrivateRepos ? "public_repo,repo" : "public_repo",
        tokenType: "oauth",
      },
      storage
    ),
    firebaseUser: oauth?.user || null,
  };
}

export function disconnectGitHub({ storage = null } = {}) {
  clearGitHubAuth(storage, { reason: "disconnected" });
}

export function getGitHubConnection({ storage = null } = {}) {
  return readGitHubAuth(storage);
}

function normalizeRepoItem(repo = {}, fallbackOwner = "") {
  const owner = repo?.owner?.login || fallbackOwner;
  return {
    id: repo?.id || `${owner}/${repo?.name || ""}`,
    name: repo?.name || "",
    repoName: repo?.name || "",
    fullName: repo?.full_name || `${owner}/${repo?.name || ""}`,
    owner,
    private: Boolean(repo?.private),
    defaultBranch: repo?.default_branch || "main",
    description: repo?.description || "",
    language: repo?.language || "",
    htmlUrl: repo?.html_url || `https://github.com/${owner}/${repo?.name || ""}`,
    updatedAt: repo?.updated_at || repo?.pushed_at || null,
  };
}

export async function listUserRepos(login = "", { token = "", fetchImpl = null, storage = null } = {}) {
  const owner = String(login || "").trim();
  const auth = readGitHubAuth(storage);
  const resolvedToken = token || auth?.token || "";
  let list = null;

  if (resolvedToken) {
    try {
      const owned = await githubRequest("/user/repos?sort=updated&affiliation=owner&per_page=100", {
        token: resolvedToken,
        fetchImpl,
        storage,
      });
      if (Array.isArray(owned)) list = owned;
    } catch (err) {
      if (err instanceof GitHubApiError && err.status === 401) throw err;
      list = null;
    }
  }

  if (!list) {
    if (!owner) {
      throw new GitHubApiError("GitHub username is required.", { status: 400, code: "missing_login" });
    }
    const publicList = await githubRequest(`/users/${encodeURIComponent(owner)}/repos?sort=updated&per_page=100`, {
      token: resolvedToken,
      fetchImpl,
      storage,
    });
    list = Array.isArray(publicList) ? publicList : [];
  }

  return list
    .filter((repo) => repo && repo.name)
    .map((repo) => normalizeRepoItem(repo, owner))
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
}

export async function listRepoContents(owner, repo, { path = "", ref = "", token = "", fetchImpl = null, storage = null } = {}) {
  const cleanOwner = encodeURIComponent(String(owner || "").trim());
  const cleanRepo = encodeURIComponent(String(repo || "").trim());
  const cleanPath = String(path || "")
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .filter(Boolean)
    .map((s) => encodeURIComponent(s))
    .join("/");
  const endpoint = `/repos/${cleanOwner}/${cleanRepo}/contents${cleanPath ? `/${cleanPath}` : ""}${ref ? `?ref=${encodeURIComponent(ref)}` : ""}`;
  try {
    const data = await githubRequest(endpoint, { token, fetchImpl, storage });
    const items = Array.isArray(data) ? data : data ? [data] : [];
    return items
      .filter((item) => item && item.path)
      .map((item) => ({
        name: item.name,
        path: item.path,
        type: item.type || "file",
        size: Number(item.size) || 0,
        sha: item.sha || "",
        htmlUrl: item.html_url || "",
      }))
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  } catch (err) {
    if (err instanceof GitHubApiError && err.status === 404) return [];
    throw err;
  }
}

export async function createRepository({
  name,
  description = "Created with EXIOMATE",
  isPrivate = false,
  autoInit = true,
  token = "",
  fetchImpl = null,
  storage = null,
} = {}) {
  const repoName = String(name || "").trim();
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(repoName)) {
    throw new GitHubApiError("Use letters, numbers, dots, underscores, or dashes for repository names.", {
      status: 400,
      code: "invalid_repo_name",
    });
  }
  const created = await githubRequest("/user/repos", {
    method: "POST",
    token,
    body: {
      name: repoName,
      private: Boolean(isPrivate),
      public: !isPrivate,
      auto_init: autoInit !== false,
      description: String(description || "").trim(),
    },
    fetchImpl,
    storage,
  });
  const normalized = normalizeRepoItem(created, created?.owner?.login || "");
  return {
    ...normalized,
    raw: created,
  };
}

export async function detectProfileRepo(login, { token = "", fetchImpl = null, storage = null } = {}) {
  const owner = String(login || "").trim();
  if (!owner) {
    throw new GitHubApiError("GitHub username is required.", { status: 400, code: "missing_login" });
  }
  const repos = await githubRequest(`/users/${encodeURIComponent(owner)}/repos?per_page=100`, {
    token,
    fetchImpl,
    storage,
  });
  const list = Array.isArray(repos) ? repos : [];
  const targetLower = owner.toLowerCase();
  const match = list.find((repo) => String(repo?.name || "").toLowerCase() === targetLower);
  if (!match) {
    return {
      exists: false,
      suggestedName: owner,
      reposCount: list.length,
    };
  }
  const repoOwner = match.owner?.login || owner;
  const defaultBranch = match.default_branch || "main";
  const readme = await getRepoFile(repoOwner, match.name, "README.md", {
    token,
    ref: defaultBranch,
    fetchImpl,
    storage,
  });
  return {
    exists: true,
    owner: repoOwner,
    repoName: match.name,
    defaultBranch,
    private: Boolean(match.private),
    htmlUrl: match.html_url || `https://github.com/${repoOwner}/${match.name}`,
    readme,
  };
}

export async function createProfileRepo(
  login,
  { token = "", description = "My EXIOMATE coding progress and activity heatmap", fetchImpl = null, storage = null } = {}
) {
  const owner = String(login || "").trim();
  if (!owner) {
    throw new GitHubApiError("GitHub username is required to create the profile repository.", {
      status: 400,
      code: "missing_login",
    });
  }
  return createRepository({
    name: owner,
    description,
    isPrivate: false,
    autoInit: true,
    token,
    fetchImpl,
    storage,
  });
}

export async function ensureGhPagesBranchAndPages(
  owner,
  repo,
  { defaultBranch = "main", token = "", fetchImpl = null, storage = null } = {}
) {
  const cleanOwner = encodeURIComponent(owner);
  const cleanRepo = encodeURIComponent(repo);

  let branchExists = false;
  try {
    await githubRequest(`/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/gh-pages`, {
      token,
      fetchImpl,
      storage,
    });
    branchExists = true;
  } catch (err) {
    if (!(err instanceof GitHubApiError) || err.status !== 404) {
      throw err;
    }
  }

  if (!branchExists) {
    let createdOrphan = false;
    try {
      const tree = await githubRequest(`/repos/${cleanOwner}/${cleanRepo}/git/trees`, {
        method: "POST",
        token,
        body: {
          tree: [
            {
              path: ".nojekyll",
              mode: "100644",
              type: "blob",
              content: "",
            },
          ],
        },
        fetchImpl,
        storage,
      });
      if (tree?.sha) {
        const commit = await githubRequest(`/repos/${cleanOwner}/${cleanRepo}/git/commits`, {
          method: "POST",
          token,
          body: {
            message: "chore(exiomate): initialize empty gh-pages branch",
            tree: tree.sha,
            parents: [],
          },
          fetchImpl,
          storage,
        });
        if (commit?.sha) {
          await githubRequest(`/repos/${cleanOwner}/${cleanRepo}/git/refs`, {
            method: "POST",
            token,
            body: {
              ref: "refs/heads/gh-pages",
              sha: commit.sha,
            },
            fetchImpl,
            storage,
          });
          createdOrphan = true;
        }
      }
    } catch {
      createdOrphan = false;
    }

    if (!createdOrphan) {
      const headRef = await githubRequest(
        `/repos/${cleanOwner}/${cleanRepo}/git/ref/heads/${encodeURIComponent(defaultBranch || "main")}`,
        { token, fetchImpl, storage }
      );
      const baseSha = headRef?.object?.sha;
      if (baseSha) {
        try {
          await githubRequest(`/repos/${cleanOwner}/${cleanRepo}/git/refs`, {
            method: "POST",
            token,
            body: {
              ref: "refs/heads/gh-pages",
              sha: baseSha,
            },
            fetchImpl,
            storage,
          });
        } catch (err) {
          if (!(err instanceof GitHubApiError) || err.status !== 422) throw err;
        }
      }
    }
  }

  const fallbackPagesUrl = `https://${String(owner).toLowerCase()}.github.io/${repo}/`;
  let pagesData = null;
  try {
    pagesData = await githubRequest(`/repos/${cleanOwner}/${cleanRepo}/pages`, {
      method: "POST",
      token,
      body: {
        source: {
          branch: "gh-pages",
          path: "/",
        },
      },
      fetchImpl,
      storage,
    });
  } catch (err) {
    if (err instanceof GitHubApiError && (err.status === 409 || err.status === 422)) {
      try {
        pagesData = await githubRequest(`/repos/${cleanOwner}/${cleanRepo}/pages`, {
          token,
          fetchImpl,
          storage,
        });
      } catch {
        pagesData = null;
      }
    } else if (err instanceof GitHubApiError && err.status === 403) {
      return { enabled: false, reason: "forbidden", pagesUrl: fallbackPagesUrl };
    } else {
      throw err;
    }
  }

  return {
    enabled: true,
    pagesUrl: pagesData?.html_url || fallbackPagesUrl,
    status: pagesData?.status || "building",
  };
}

export async function checkPagesStatus(owner, repo, { token = "", fetchImpl = null, storage = null } = {}) {
  const cleanOwner = encodeURIComponent(owner);
  const cleanRepo = encodeURIComponent(repo);
  const fallbackPagesUrl = `https://${String(owner).toLowerCase()}.github.io/${repo}/`;

  let pagesUrl = fallbackPagesUrl;
  let pagesStatus = "";
  let pagesEnabled = false;
  try {
    const pageInfo = await githubRequest(`/repos/${cleanOwner}/${cleanRepo}/pages`, {
      token,
      fetchImpl,
      storage,
    });
    pagesEnabled = Boolean(pageInfo?.html_url || pageInfo?.status);
    if (pageInfo?.html_url) pagesUrl = pageInfo.html_url;
    pagesStatus = pageInfo?.status || "";
  } catch {
    pagesEnabled = false;
  }

  let latestRun = null;
  try {
    const runs = await githubRequest(
      `/repos/${cleanOwner}/${cleanRepo}/actions/workflows/algoverse-profile.yml/runs?per_page=1`,
      { token, fetchImpl, storage }
    );
    latestRun = Array.isArray(runs?.workflow_runs) ? runs.workflow_runs[0] || null : null;
  } catch {
    latestRun = null;
  }

  return {
    pagesEnabled,
    pagesUrl,
    pagesStatus,
    workflowStatus: latestRun?.status || "",
    workflowConclusion: latestRun?.conclusion || "",
    workflowUrl: latestRun?.html_url || "",
  };
}

