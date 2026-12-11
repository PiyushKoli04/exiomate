import {
  GitHubApiError,
  decodeBase64Utf8,
  enqueueGitHubPush,
  getRepoFile,
  githubRequest,
  putRepoFile,
  readGitHubAuth,
  readGitHubQueue,
  recordLastGitHubUpdate,
  removeGitHubQueueItem,
} from "./api.js?v=20261211d";
import { checkPagesStatus, ensureGhPagesBranchAndPages } from "./connect.js?v=20261211d";
import {
  PROFILE_BUILD_SCRIPT_PATH,
  PROFILE_DATA_PATH,
  PROFILE_SVG_PATH,
  PROFILE_WORKFLOW_PATH,
  buildProfileDataJson,
  buildProfilePageScript,
  buildProfileSection,
  buildProfileWorkflowYml,
  mergeProfileReadme,
  publicProfileLink,
} from "./profile-readme.js?v=20261211d";
import { renderProfileStatsSvg } from "./render-profile-svg.js?v=20261211d";

export const AUTO_PROFILE_DEBOUNCE_MS = 3 * 60 * 1000;
const AUTO_SYNC_STAMP_PREFIX = "algoverse:github-auto-ts:";

function slugifySegment(value) {
  return (
    String(value || "module")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "module"
  );
}

export function extensionForLanguage(language = "python") {
  const clean = String(language || "python").toLowerCase();
  if (clean === "java") return "java";
  if (clean === "sql") return "sql";
  if (clean === "javascript" || clean === "js" || clean === "web") return "js";
  return "py";
}

export function commentPrefixForExt(ext = "py") {
  if (ext === "sql") return "--";
  if (ext === "js" || ext === "java") return "//";
  return "#";
}

export function formatSolutionSource({ problem, track, code, language = "python", date = "" } = {}) {
  const ext = extensionForLanguage(language || track?.language);
  const prefix = commentPrefixForExt(ext);
  const dateStr = date || new Date().toISOString().slice(0, 10);
  const trackLabel = track?.title || track?.id || problem?.track || "python";
  const header = [
    `${prefix} EXIOMATE · ${problem?.title || problem?.id || "Solution"}`,
    `${prefix} Track: ${trackLabel} | Difficulty: ${problem?.difficulty || "easy"} | Date: ${dateStr}`,
    "",
  ].join("\n");
  const body = String(code ?? "").replace(/\r\n/g, "\n");
  return body.startsWith(header) ? body : `${header}${body.endsWith("\n") ? body : `${body}\n`}`;
}

export function buildProblemFilePath({ problem, topic, track, language = "python" } = {}) {
  const level = String(Math.max(1, Number(topic?.level) || 1)).padStart(2, "0");
  const topicSlug = slugifySegment(topic?.title || problem?.topicId || "module");
  const ext = extensionForLanguage(language || track?.language);
  const idSlug = slugifySegment(problem?.id || "solution");
  return `${level}-${topicSlug}/${idSlug}.${ext}`;
}

export function resolveProgressRepoName(profile = {}, track = null, trackId = "python") {
  const id = track?.id || trackId || "python";
  return (
    profile?.github?.progressRepoByTrack?.[id] ||
    profile?.github?.repoByTrack?.[id] ||
    track?.githubRepoName ||
    `algoverse-${id}`
  );
}

async function ensureProgressRepo(owner, repoName, { token, isPrivate = false, description = "", fetchImpl = null, storage = null } = {}) {
  try {
    const repo = await githubRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`, {
      token,
      fetchImpl,
      storage,
    });
    return {
      owner: repo?.owner?.login || owner,
      repoName: repo?.name || repoName,
      defaultBranch: repo?.default_branch || "main",
      created: false,
      htmlUrl: repo?.html_url || `https://github.com/${owner}/${repoName}`,
    };
  } catch (err) {
    if (!(err instanceof GitHubApiError) || err.status !== 404) throw err;
  }

  const created = await githubRequest("/user/repos", {
    method: "POST",
    token,
    body: {
      name: repoName,
      private: Boolean(isPrivate),
      public: !isPrivate,
      auto_init: true,
      description: description || "EXIOMATE practice solutions and daily progress",
    },
    fetchImpl,
    storage,
  });
  return {
    owner: created?.owner?.login || owner,
    repoName: created?.name || repoName,
    defaultBranch: created?.default_branch || "main",
    created: true,
    htmlUrl: created?.html_url || `https://github.com/${owner}/${repoName}`,
  };
}

export async function pushSolvedProblem({
  problem,
  topic = null,
  track = null,
  code = "",
  language = "python",
  profile = {},
  uid = "",
  token = "",
  owner = "",
  repoName = "",
  isPrivate = false,
  fetchImpl = null,
  storage = null,
  queueOnFail = true,
} = {}) {
  const auth = readGitHubAuth(storage);
  const resolvedToken = token || auth?.token || "";
  const resolvedOwner = owner || profile?.github?.login || auth?.login || "";
  const trackId = track?.id || problem?.track || "python";
  const resolvedRepo = repoName || resolveProgressRepoName(profile, track, trackId);

  if (!resolvedToken || !resolvedOwner) {
    return { ok: false, authLost: true, error: "Connect GitHub first to push your solution." };
  }
  const sourceText = formatSolutionSource({ problem, track, code, language });
  if (!String(code || "").trim()) {
    return { ok: false, error: "Write a solution before pushing to GitHub." };
  }

  const filePath = buildProblemFilePath({ problem, topic, track, language });
  const message = `solve(${trackId}): ${problem?.title || problem?.id} [${problem?.difficulty || "easy"}]`;
  const queueItem = {
    id: `solve:${resolvedOwner}/${resolvedRepo}:${filePath}`,
    kind: "solve-file",
    owner: resolvedOwner,
    repo: resolvedRepo,
    path: filePath,
    message,
    content: sourceText,
    isPrivate: Boolean(isPrivate),
    trackId,
    problemId: problem?.id || "",
  };

  try {
    const repoInfo = await ensureProgressRepo(resolvedOwner, resolvedRepo, {
      token: resolvedToken,
      isPrivate,
      description: `My EXIOMATE ${track?.title || trackId} solutions`,
      fetchImpl,
      storage,
    });
    const result = await putRepoFile({
      owner: repoInfo.owner,
      repo: repoInfo.repoName,
      path: filePath,
      content: sourceText,
      message,
      branch: repoInfo.defaultBranch,
      token: resolvedToken,
      fetchImpl,
      storage,
    });
    removeGitHubQueueItem(queueItem.id, { uid, storage });
    const lastUpdate = recordLastGitHubUpdate(
      {
        kind: "solve",
        title: result.skipped
          ? `Verified ${problem?.title || problem?.id} up to date`
          : `Pushed "${problem?.title || problem?.id}"`,
        repo: `${repoInfo.owner}/${repoInfo.repoName}`,
        path: filePath,
        url: result.commitUrl || repoInfo.htmlUrl,
        status: result.skipped ? "synced" : "pushed",
      },
      { uid, storage }
    );
    return {
      ok: true,
      skipped: Boolean(result.skipped),
      owner: repoInfo.owner,
      repo: repoInfo.repoName,
      path: filePath,
      commitUrl: result.commitUrl || repoInfo.htmlUrl,
      htmlUrl: result.htmlUrl || `${repoInfo.htmlUrl}/blob/${repoInfo.defaultBranch}/${filePath}`,
      lastUpdate,
    };
  } catch (err) {
    if (err instanceof GitHubApiError && err.status === 401) {
      return { ok: false, authLost: true, error: err.message };
    }
    if (queueOnFail && err instanceof GitHubApiError && (err.status === 0 || err.status === 429 || err.status >= 500)) {
      enqueueGitHubPush(queueItem, { uid, storage });
      recordLastGitHubUpdate(
        {
          kind: "queued",
          title: `Queued "${problem?.title || problem?.id}" for GitHub retry`,
          repo: `${resolvedOwner}/${resolvedRepo}`,
          path: filePath,
          status: "queued",
        },
        { uid, storage }
      );
      return { ok: false, queued: true, error: `${err.message} Saved to retry queue.` };
    }
    return { ok: false, error: err?.message || "Could not push solution to GitHub." };
  }
}

export async function syncProfileToGitHub({
  profile = {},
  solved = {},
  trackTitles = [],
  activeTrackTitle = "Python Mastery",
  siteOrigin = "",
  token = "",
  owner = "",
  repoName = "",
  defaultBranch = "",
  setupPages = true,
  customReadmeBase = null,
  uid = "",
  fetchImpl = null,
  storage = null,
  queueOnFail = true,
} = {}) {
  const auth = readGitHubAuth(storage);
  const resolvedToken = token || auth?.token || "";
  const resolvedOwner = owner || profile?.github?.login || auth?.login || "";
  const resolvedRepo = repoName || profile?.github?.profileRepo || resolvedOwner;
  const resolvedBranch = defaultBranch || profile?.github?.defaultBranch || "main";

  if (!resolvedToken || !resolvedOwner || !resolvedRepo) {
    return { ok: false, authLost: true, error: "Connect GitHub first to sync your profile." };
  }

  const nowIso = new Date().toISOString();
  const publicUrl = publicProfileLink(profile, { siteOrigin });
  const computedPagesUrl =
    profile?.github?.pagesUrl ||
    `https://${resolvedOwner.toLowerCase()}.github.io/${resolvedRepo}/`;

  const svgContent = renderProfileStatsSvg({
    displayName: profile.displayName || resolvedOwner,
    username: profile.username || resolvedOwner,
    login: resolvedOwner,
    heatmap: profile.heatmap || {},
    currentStreak: profile.currentStreak || 0,
    totalSolved: profile.totalSolved || 0,
    activeTrackTitle,
  });

  const dataJson = JSON.stringify(
    buildProfileDataJson({
      profile,
      solved,
      login: resolvedOwner,
      repo: resolvedRepo,
      activeTrackTitle,
      trackTitles,
      siteOrigin,
      pagesUrl: computedPagesUrl,
      updatedAt: nowIso,
    }),
    null,
    2
  );

  const readmeBlock = buildProfileSection({
    displayName: profile.displayName || resolvedOwner,
    username: profile.username || resolvedOwner,
    uid: profile.uid || uid,
    login: resolvedOwner,
    repo: resolvedRepo,
    branch: resolvedBranch,
    tracks: trackTitles,
    currentStreak: profile.currentStreak || 0,
    totalSolved: profile.totalSolved || 0,
    activeTrackTitle,
    publicProfileUrl: publicUrl,
    siteOrigin,
    lastSyncedAt: nowIso,
  });

  const workflowContent = buildProfileWorkflowYml();
  const buildScriptContent = buildProfilePageScript();

  try {
    let pagesResult = { enabled: false, pagesUrl: computedPagesUrl, status: profile?.github?.pagesStatus || "" };
    let workflowWarning = "";
    if (setupPages) {
      try {
        await putRepoFile({
          owner: resolvedOwner,
          repo: resolvedRepo,
          path: PROFILE_BUILD_SCRIPT_PATH,
          content: buildScriptContent,
          message: "chore(exiomate): add static profile page builder",
          branch: resolvedBranch,
          token: resolvedToken,
          fetchImpl,
          storage,
        });
        await putRepoFile({
          owner: resolvedOwner,
          repo: resolvedRepo,
          path: PROFILE_WORKFLOW_PATH,
          content: workflowContent,
          message: "chore(exiomate): add static profile Pages workflow",
          branch: resolvedBranch,
          token: resolvedToken,
          fetchImpl,
          storage,
        });
      } catch (wfErr) {
        if (wfErr instanceof GitHubApiError && wfErr.status === 401) throw wfErr;
        if (wfErr instanceof GitHubApiError && (wfErr.status === 403 || wfErr.status === 404)) {
          workflowWarning = "Token lacks workflow permission — add .github/workflows/algoverse-profile.yml or grant workflow scope to auto-build GitHub Pages.";
        } else {
          throw wfErr;
        }
      }
      if (!workflowWarning) {
        try {
          pagesResult = await ensureGhPagesBranchAndPages(resolvedOwner, resolvedRepo, {
            defaultBranch: resolvedBranch,
            token: resolvedToken,
            fetchImpl,
            storage,
          });
        } catch (pgErr) {
          if (pgErr instanceof GitHubApiError && pgErr.status === 401) throw pgErr;
          pagesResult = { enabled: false, pagesUrl: computedPagesUrl, status: "pending" };
        }
      }
    }

    const svgRes = await putRepoFile({
      owner: resolvedOwner,
      repo: resolvedRepo,
      path: PROFILE_SVG_PATH,
      content: svgContent,
      message: "docs(exiomate): update activity heatmap SVG",
      branch: resolvedBranch,
      token: resolvedToken,
      fetchImpl,
      storage,
    });

    const dataRes = await putRepoFile({
      owner: resolvedOwner,
      repo: resolvedRepo,
      path: PROFILE_DATA_PATH,
      content: `${dataJson}\n`,
      message: "docs(exiomate): update profile metrics snapshot",
      branch: resolvedBranch,
      token: resolvedToken,
      fetchImpl,
      storage,
    });

    const existingReadme = await getRepoFile(resolvedOwner, resolvedRepo, "README.md", {
      token: resolvedToken,
      ref: resolvedBranch,
      fetchImpl,
      storage,
    });

    const baseContent =
      typeof customReadmeBase === "string"
        ? customReadmeBase
        : existingReadme.exists
        ? existingReadme.content
        : "";
    const mergedReadme = mergeProfileReadme(baseContent, readmeBlock);
    const readmeRes = await putRepoFile({
      owner: resolvedOwner,
      repo: resolvedRepo,
      path: "README.md",
      content: mergedReadme,
      message: "docs(exiomate): update EXIOMATE profile section",
      branch: resolvedBranch,
      sha: existingReadme.exists ? existingReadme.sha : undefined,
      token: resolvedToken,
      fetchImpl,
      storage,
    });

    const pageCheck =
      setupPages && !workflowWarning
        ? await checkPagesStatus(resolvedOwner, resolvedRepo, { token: resolvedToken, fetchImpl, storage }).catch(() => null)
        : null;

    const finalPagesUrl = pageCheck?.pagesUrl || pagesResult?.pagesUrl || computedPagesUrl;
    const finalPagesStatus = workflowWarning
      ? "needs_workflow_permission"
      : pageCheck?.workflowConclusion === "success" || pageCheck?.pagesStatus === "built"
      ? "ready"
      : pageCheck?.pagesEnabled || pagesResult?.enabled
      ? pageCheck?.pagesStatus || pagesResult?.status || "building"
      : "pending";

    removeGitHubQueueItem(`profile:${resolvedOwner}/${resolvedRepo}`, { uid, storage });
    const commitUrl =
      readmeRes?.commitUrl ||
      dataRes?.commitUrl ||
      svgRes?.commitUrl ||
      `https://github.com/${resolvedOwner}/${resolvedRepo}`;
    const skippedAll = Boolean(svgRes?.skipped && dataRes?.skipped && readmeRes?.skipped);
    const lastUpdate = recordLastGitHubUpdate(
      {
        kind: "profile",
        title: skippedAll
          ? "Profile README & animated heatmap already up to date"
          : "Updated profile README & animated heatmap SVG",
        repo: `${resolvedOwner}/${resolvedRepo}`,
        path: "README.md",
        url: commitUrl,
        status: skippedAll ? "synced" : "pushed",
        at: nowIso,
      },
      { uid, storage }
    );

    return {
      ok: true,
      owner: resolvedOwner,
      repo: resolvedRepo,
      branch: resolvedBranch,
      lastSyncedAt: nowIso,
      pagesUrl: finalPagesUrl,
      pagesStatus: finalPagesStatus,
      ...(workflowWarning ? { workflowWarning } : {}),
      commitUrl,
      skippedAll,
      lastUpdate,
    };
  } catch (err) {
    if (err instanceof GitHubApiError && err.status === 401) {
      return { ok: false, authLost: true, error: err.message };
    }
    if (queueOnFail && err instanceof GitHubApiError && (err.status === 0 || err.status === 429 || err.status >= 500)) {
      enqueueGitHubPush(
        {
          id: `profile:${resolvedOwner}/${resolvedRepo}`,
          kind: "profile-sync",
          owner: resolvedOwner,
          repo: resolvedRepo,
          branch: resolvedBranch,
          trackTitles,
          activeTrackTitle,
          siteOrigin,
        },
        { uid, storage }
      );
      recordLastGitHubUpdate(
        {
          kind: "queued",
          title: "Queued profile README & SVG update for retry",
          repo: `${resolvedOwner}/${resolvedRepo}`,
          path: "README.md",
          status: "queued",
        },
        { uid, storage }
      );
      return { ok: false, queued: true, error: `${err.message} Saved to retry queue.` };
    }
    return { ok: false, error: err?.message || "Could not sync profile to GitHub." };
  }
}

export async function flushGitHubRetryQueue({
  uid = "",
  profile = {},
  solved = {},
  token = "",
  fetchImpl = null,
  storage = null,
} = {}) {
  const queue = readGitHubQueue({ uid, storage });
  if (!queue.length) return { flushed: 0, remaining: 0, authLost: false };
  const resolvedToken = token || readGitHubAuth(storage)?.token || "";
  if (!resolvedToken) return { flushed: 0, remaining: queue.length, authLost: true };

  let flushed = 0;
  let authLost = false;
  for (const item of queue) {
    if (item.kind === "solve-file") {
      try {
        const repoInfo = await ensureProgressRepo(item.owner, item.repo, {
          token: resolvedToken,
          isPrivate: Boolean(item.isPrivate),
          fetchImpl,
          storage,
        });
        await putRepoFile({
          owner: repoInfo.owner,
          repo: repoInfo.repoName,
          path: item.path,
          content: item.content,
          message: item.message,
          branch: repoInfo.defaultBranch,
          token: resolvedToken,
          fetchImpl,
          storage,
        });
        removeGitHubQueueItem(item.id, { uid, storage });
        flushed += 1;
      } catch (err) {
        if (err instanceof GitHubApiError && err.status === 401) {
          authLost = true;
          break;
        }
      }
    } else if (item.kind === "profile-sync") {
      const res = await syncProfileToGitHub({
        profile,
        solved,
        trackTitles: item.trackTitles || [],
        activeTrackTitle: item.activeTrackTitle || "Python Mastery",
        siteOrigin: item.siteOrigin || "",
        token: resolvedToken,
        owner: item.owner,
        repoName: item.repo,
        defaultBranch: item.branch || "main",
        setupPages: false,
        uid,
        fetchImpl,
        storage,
        queueOnFail: false,
      });
      if (res.ok) {
        removeGitHubQueueItem(item.id, { uid, storage });
        flushed += 1;
      } else if (res.authLost) {
        authLost = true;
        break;
      }
    }
  }
  const remaining = readGitHubQueue({ uid, storage }).length;
  if (flushed > 0) {
    recordLastGitHubUpdate(
      {
        kind: "retry",
        title: `Retried ${flushed} queued GitHub push${flushed === 1 ? "" : "es"}`,
        repo: profile?.github?.login ? `${profile.github.login}/${profile.github.profileRepo || profile.github.login}` : "",
        status: "pushed",
      },
      { uid, storage }
    );
  }
  return { flushed, remaining, authLost };
}

export function shouldAutoSyncProfile(uid = "", { nowMs = Date.now(), debounceMs = AUTO_PROFILE_DEBOUNCE_MS, storage = null } = {}) {
  const store = storage || (typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null);
  if (!store) return true;
  try {
    const prev = Number(store.getItem(`${AUTO_SYNC_STAMP_PREFIX}${uid || "anon"}`)) || 0;
    return nowMs - prev >= debounceMs;
  } catch {
    return true;
  }
}

export function markAutoProfileSynced(uid = "", { nowMs = Date.now(), storage = null } = {}) {
  const store = storage || (typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null);
  if (!store) return;
  try {
    store.setItem(`${AUTO_SYNC_STAMP_PREFIX}${uid || "anon"}`, String(nowMs));
  } catch {
    /* ignore */
  }
}

export async function handleAutoPushAfterSolve({
  canAutoPush = false,
  profile = {},
  solved = {},
  problem,
  topic,
  track,
  code,
  language = "python",
  trackTitles = [],
  activeTrackTitle = "",
  siteOrigin = "",
  uid = "",
  token = "",
  fetchImpl = null,
  storage = null,
  debounceMs = AUTO_PROFILE_DEBOUNCE_MS,
} = {}) {
  if (!canAutoPush || !profile?.github?.autoPush) {
    return { pushed: false, reason: "auto_push_disabled" };
  }
  const auth = readGitHubAuth(storage);
  if (!token && !auth?.token) {
    return { pushed: false, reason: "not_connected" };
  }

  const fileRes = await pushSolvedProblem({
    problem,
    topic,
    track,
    code,
    language,
    profile,
    uid,
    token,
    isPrivate: Boolean(profile?.github?.privateRepos),
    fetchImpl,
    storage,
  });

  if (fileRes.authLost) {
    return { pushed: false, authLost: true, error: fileRes.error };
  }

  let profileRes = null;
  if (profile?.github?.profileRepo && shouldAutoSyncProfile(uid, { debounceMs, storage })) {
    profileRes = await syncProfileToGitHub({
      profile,
      solved,
      trackTitles,
      activeTrackTitle: activeTrackTitle || track?.title || "Python Mastery",
      siteOrigin,
      token,
      owner: profile.github.login || auth?.login || "",
      repoName: profile.github.profileRepo,
      defaultBranch: profile.github.defaultBranch || "main",
      setupPages: false,
      uid,
      fetchImpl,
      storage,
    });
    if (profileRes.ok) {
      markAutoProfileSynced(uid, { storage });
    }
  }

  let combinedUpdate = fileRes.lastUpdate || null;
  if (fileRes.ok && profileRes?.ok) {
    combinedUpdate = recordLastGitHubUpdate(
      {
        kind: "solve",
        title: `Pushed "${problem?.title || problem?.id}" & updated profile heatmap`,
        repo: `${fileRes.owner}/${fileRes.repo}`,
        path: fileRes.path,
        url: fileRes.commitUrl || profileRes.commitUrl || "",
        status: "pushed",
      },
      { uid, storage }
    );
  }

  return {
    pushed: Boolean(fileRes.ok),
    queued: Boolean(fileRes.queued || profileRes?.queued),
    fileResult: fileRes,
    profileResult: profileRes,
    profileDebounced: Boolean(profile?.github?.profileRepo && !profileRes),
    lastUpdate: combinedUpdate || profileRes?.lastUpdate || fileRes.lastUpdate || null,
  };
}

export async function pushTrackSolutionsBatch({
  profile = {},
  track,
  items = [],
  repoName = "",
  isPrivate = false,
  owner = "",
  token = "",
  uid = "",
  fetchImpl = null,
  storage = null,
} = {}) {
  const auth = readGitHubAuth(storage);
  const resolvedToken = token || auth?.token || "";
  const resolvedOwner = owner || profile?.github?.login || auth?.login || "";
  const resolvedRepo = repoName || resolveProgressRepoName(profile, track, track?.id || "python");

  if (!resolvedToken || !resolvedOwner) {
    return { ok: false, authLost: true, error: "Connect GitHub first to push your solutions." };
  }
  const validItems = (items || []).filter((item) => item?.problem && String(item.code || "").trim());
  if (!validItems.length) {
    return {
      ok: false,
      empty: true,
      error: "No solved files with local code found for this course yet. Solve a problem first, then push here.",
    };
  }

  let pushed = 0;
  let skipped = 0;
  let lastCommitUrl = "";
  let lastPath = "";
  for (const item of validItems) {
    const res = await pushSolvedProblem({
      problem: item.problem,
      topic: item.topic || null,
      track,
      code: item.code,
      language: item.language || track?.language || "python",
      profile,
      uid,
      token: resolvedToken,
      owner: resolvedOwner,
      repoName: resolvedRepo,
      isPrivate: Boolean(isPrivate),
      fetchImpl,
      storage,
      queueOnFail: false,
    });
    if (res.authLost) return res;
    if (!res.ok) return res;
    if (res.skipped) skipped += 1;
    else pushed += 1;
    lastCommitUrl = res.commitUrl || lastCommitUrl;
    lastPath = res.path || lastPath;
  }

  const lastUpdate = recordLastGitHubUpdate(
    {
      kind: "batch",
      title:
        pushed > 0
          ? `Pushed ${pushed} ${track?.title || "course"} solution${pushed === 1 ? "" : "s"} to ${resolvedRepo}`
          : `Verified ${skipped} ${track?.title || "course"} file${skipped === 1 ? "" : "s"} in ${resolvedRepo} up to date`,
      repo: `${resolvedOwner}/${resolvedRepo}`,
      path: lastPath,
      url: lastCommitUrl || `https://github.com/${resolvedOwner}/${resolvedRepo}`,
      status: pushed > 0 ? "pushed" : "synced",
    },
    { uid, storage }
  );

  return {
    ok: true,
    pushed,
    skipped,
    owner: resolvedOwner,
    repo: resolvedRepo,
    commitUrl: lastCommitUrl,
    lastUpdate,
  };
}

export async function pushCustomRepoFile({
  owner = "",
  repo = "",
  path = "README.md",
  content = "",
  message = "chore(exiomate): update file",
  branch = "main",
  token = "",
  uid = "",
  fetchImpl = null,
  storage = null,
} = {}) {
  const auth = readGitHubAuth(storage);
  const resolvedToken = token || auth?.token || "";
  const resolvedOwner = owner || auth?.login || "";
  const cleanPath = String(path || "").trim().replace(/^\/+/, "");
  if (!resolvedToken || !resolvedOwner || !repo || !cleanPath) {
    return { ok: false, error: "Choose a repository and valid file path first." };
  }
  try {
    const res = await putRepoFile({
      owner: resolvedOwner,
      repo,
      path: cleanPath,
      content: String(content ?? ""),
      message: String(message || `update ${cleanPath}`).trim(),
      branch: branch || "main",
      token: resolvedToken,
      fetchImpl,
      storage,
    });
    const lastUpdate = recordLastGitHubUpdate(
      {
        kind: "file",
        title: res.skipped ? `Verified ${cleanPath} up to date` : `Pushed ${cleanPath} to ${repo}`,
        repo: `${resolvedOwner}/${repo}`,
        path: cleanPath,
        url: res.commitUrl || `https://github.com/${resolvedOwner}/${repo}/blob/${branch || "main"}/${cleanPath}`,
        status: res.skipped ? "synced" : "pushed",
      },
      { uid, storage }
    );
    return {
      ok: true,
      skipped: Boolean(res.skipped),
      sha: res.sha || "",
      commitUrl: res.commitUrl || "",
      htmlUrl: res.htmlUrl || "",
      lastUpdate,
    };
  } catch (err) {
    if (err instanceof GitHubApiError && err.status === 401) {
      return { ok: false, authLost: true, error: err.message };
    }
    return { ok: false, error: err?.message || `Could not push ${cleanPath}.` };
  }
}
