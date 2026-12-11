export const GITHUB_STORAGE_KEY = "algoverse:github";
export const GITHUB_QUEUE_KEY = "algoverse:github-retry-queue";
export const GITHUB_LAST_UPDATE_KEY = "algoverse:github-last-update";
export const GITHUB_API_ORIGIN = "https://api.github.com";

export class GitHubApiError extends Error {
  constructor(message, { status = 0, code = "", authLost = false, data = null } = {}) {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
    this.code = code;
    this.authLost = authLost;
    this.data = data;
  }
}

export function isGitHubApiError(err) {
  return Boolean(err && (err instanceof GitHubApiError || err.name === "GitHubApiError"));
}

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

export function readGitHubAuth(storage = null) {
  const store = resolveStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(GITHUB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.token !== "string" || !parsed.token.trim()) return null;
    return {
      token: parsed.token.trim(),
      login: String(parsed.login || "").trim(),
      avatarUrl: String(parsed.avatarUrl || "").trim(),
      scope: String(parsed.scope || "public_repo").trim(),
      tokenType: String(parsed.tokenType || "oauth").trim(),
      connectedAt: parsed.connectedAt || null,
    };
  } catch {
    return null;
  }
}

export function saveGitHubAuth(payload, storage = null) {
  const store = resolveStorage(storage);
  if (!store || !payload || typeof payload.token !== "string" || !payload.token.trim()) return null;
  const clean = {
    token: payload.token.trim(),
    login: String(payload.login || "").trim(),
    avatarUrl: String(payload.avatarUrl || "").trim(),
    scope: String(payload.scope || "public_repo").trim(),
    tokenType: String(payload.tokenType || "oauth").trim(),
    connectedAt: payload.connectedAt || new Date().toISOString(),
  };
  try {
    store.setItem(GITHUB_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    /* ignore storage quota failures */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("algoverse:github-changed", { detail: { connected: true, login: clean.login } }));
  }
  return clean;
}

export function clearGitHubAuth(storage = null, { reason = "cleared" } = {}) {
  const store = resolveStorage(storage);
  if (store) {
    try {
      store.removeItem(GITHUB_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("algoverse:github-changed", { detail: { connected: false, reason } }));
    if (reason === "401") {
      window.dispatchEvent(new CustomEvent("algoverse:github-auth-lost"));
    }
  }
}

export function hasGitHubAuth(storage = null) {
  return Boolean(readGitHubAuth(storage)?.token);
}

export function encodeBase64Utf8(text = "") {
  const str = String(text ?? "");
  if (typeof TextEncoder !== "undefined" && typeof btoa === "function") {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }
  if (typeof Buffer !== "undefined") {
    return Buffer.from(str, "utf8").toString("base64");
  }
  throw new Error("Base64 UTF-8 encoder unavailable.");
}

export function decodeBase64Utf8(b64 = "") {
  const clean = String(b64 || "").replace(/\s+/g, "");
  if (!clean) return "";
  if (typeof atob === "function" && typeof TextDecoder !== "undefined") {
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }
  if (typeof Buffer !== "undefined") {
    return Buffer.from(clean, "base64").toString("utf8");
  }
  throw new Error("Base64 UTF-8 decoder unavailable.");
}

export function encodeRepoPath(filePath) {
  return String(filePath || "")
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export async function githubRequest(
  path,
  { method = "GET", token = "", body = undefined, headers = {}, fetchImpl = null, storage = null, signal = undefined } = {}
) {
  const fetcher = fetchImpl || globalThis.fetch;
  if (typeof fetcher !== "function") {
    throw new GitHubApiError("Network fetch is unavailable.", { status: 0, code: "no_fetch" });
  }
  const resolvedToken = token || readGitHubAuth(storage)?.token || "";
  const url = /^https?:\/\//i.test(path) ? path : `${GITHUB_API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;

  const reqHeaders = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...headers,
  };
  if (resolvedToken) reqHeaders.Authorization = `Bearer ${resolvedToken}`;
  const init = { method, headers: reqHeaders };
  if (signal) init.signal = signal;
  if (body !== undefined) {
    if (!reqHeaders["Content-Type"]) reqHeaders["Content-Type"] = "application/json";
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }

  let res;
  try {
    res = await fetcher(url, init);
  } catch (networkErr) {
    throw new GitHubApiError(networkErr?.message || "Network error reaching GitHub.", {
      status: 0,
      code: "network_error",
    });
  }

  let data = null;
  const contentType = typeof res.headers?.get === "function" ? res.headers.get("content-type") || "" : "";
  if (typeof res.text === "function") {
    const raw = await res.text();
    if (raw) {
      if (contentType.includes("json") || raw.trim().startsWith("{") || raw.trim().startsWith("[")) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = { message: raw };
        }
      } else {
        data = { message: raw };
      }
    }
  } else if (typeof res.json === "function") {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  }

  if (res.status === 401) {
    clearGitHubAuth(storage, { reason: "401" });
    throw new GitHubApiError(
      data?.message || "GitHub token expired or revoked. Click Reconnect GitHub to continue.",
      { status: 401, code: "unauthorized", authLost: true, data }
    );
  }

  if (!res.ok) {
    throw new GitHubApiError(data?.message || `GitHub API error (${res.status})`, {
      status: res.status,
      code: res.status === 409 ? "conflict" : res.status === 422 ? "unprocessable" : res.status === 403 ? "forbidden" : "api_error",
      data,
    });
  }

  return data;
}

export async function getRepoFile(
  owner,
  repo,
  filePath,
  { token = "", ref = "", fetchImpl = null, storage = null } = {}
) {
  const qs = ref ? `?ref=${encodeURIComponent(ref)}` : "";
  const apiPath = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeRepoPath(filePath)}${qs}`;
  try {
    const data = await githubRequest(apiPath, { token, fetchImpl, storage });
    return {
      exists: true,
      sha: data?.sha || null,
      content: data?.content ? decodeBase64Utf8(data.content) : "",
      htmlUrl: data?.html_url || "",
      raw: data,
    };
  } catch (err) {
    if (err instanceof GitHubApiError && err.status === 404) {
      return { exists: false, sha: null, content: "", htmlUrl: "", raw: null };
    }
    throw err;
  }
}

export async function putRepoFile({
  owner,
  repo,
  path,
  content,
  message,
  branch = "",
  sha = undefined,
  token = "",
  fetchImpl = null,
  storage = null,
  skipIfUnchanged = true,
} = {}) {
  if (!owner || !repo || !path) {
    throw new GitHubApiError("Repository owner, name, and file path are required.", { status: 400, code: "bad_request" });
  }
  let currentSha = sha;
  let existingContent = null;
  if (currentSha === undefined) {
    const existing = await getRepoFile(owner, repo, path, { token, ref: branch, fetchImpl, storage });
    currentSha = existing.exists ? existing.sha : null;
    existingContent = existing.exists ? existing.content : null;
  }
  if (skipIfUnchanged && existingContent !== null && existingContent === String(content ?? "")) {
    return {
      skipped: true,
      reason: "unchanged",
      sha: currentSha,
      commitUrl: "",
      htmlUrl: "",
    };
  }

  const encoded = encodeBase64Utf8(content);
  const apiPath = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeRepoPath(path)}`;
  const sendPut = async (targetSha) => {
    const payload = {
      message: message || `Update ${path}`,
      content: encoded,
    };
    if (branch) payload.branch = branch;
    if (targetSha) payload.sha = targetSha;
    return githubRequest(apiPath, { method: "PUT", token, body: payload, fetchImpl, storage });
  };

  let resData;
  try {
    resData = await sendPut(currentSha);
  } catch (err) {
    if (err instanceof GitHubApiError && (err.status === 409 || err.status === 422)) {
      const fresh = await getRepoFile(owner, repo, path, { token, ref: branch, fetchImpl, storage });
      if (skipIfUnchanged && fresh.exists && fresh.content === String(content ?? "")) {
        return { skipped: true, reason: "unchanged", sha: fresh.sha, commitUrl: "", htmlUrl: "" };
      }
      resData = await sendPut(fresh.sha || undefined);
    } else {
      throw err;
    }
  }

  return {
    skipped: false,
    sha: resData?.content?.sha || currentSha || null,
    commitSha: resData?.commit?.sha || "",
    commitUrl: resData?.commit?.html_url || "",
    htmlUrl: resData?.content?.html_url || "",
    raw: resData,
  };
}

export function queueKeyFor(uid = "anon") {
  return uid ? `${GITHUB_QUEUE_KEY}:${uid}` : GITHUB_QUEUE_KEY;
}

export function readGitHubQueue({ uid = "", storage = null } = {}) {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(queueKeyFor(uid));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeGitHubQueue(items = [], { uid = "", storage = null } = {}) {
  const store = resolveStorage(storage);
  if (!store) return [];
  const trimmed = Array.isArray(items) ? items.slice(-50) : [];
  try {
    store.setItem(queueKeyFor(uid), JSON.stringify(trimmed));
  } catch {
    /* ignore */
  }
  return trimmed;
}

export function enqueueGitHubPush(item, { uid = "", storage = null } = {}) {
  if (!item || !item.id) return [];
  const current = readGitHubQueue({ uid, storage });
  const existing = current.find((entry) => entry.id === item.id);
  const next = current.filter((entry) => entry.id !== item.id);
  next.push({
    ...item,
    attempts: (Number(existing?.attempts) || 0) + 1,
    queuedAt: existing?.queuedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  return writeGitHubQueue(next, { uid, storage });
}

export function removeGitHubQueueItem(id, { uid = "", storage = null } = {}) {
  const current = readGitHubQueue({ uid, storage });
  const next = current.filter((entry) => entry.id !== id);
  return writeGitHubQueue(next, { uid, storage });
}

export function clearGitHubQueue({ uid = "", storage = null } = {}) {
  return writeGitHubQueue([], { uid, storage });
}

export function lastUpdateKeyFor(uid = "anon") {
  return uid ? `${GITHUB_LAST_UPDATE_KEY}:${uid}` : GITHUB_LAST_UPDATE_KEY;
}

export function sanitizeGitHubUpdate(update = {}) {
  if (!update || typeof update !== "object" || Array.isArray(update)) return null;
  const rawUrl = typeof update.url === "string" ? update.url.trim() : "";
  return {
    kind: String(update.kind || "sync").trim().slice(0, 24),
    title: String(update.title || "").trim().slice(0, 140),
    repo: String(update.repo || "").trim().slice(0, 120),
    path: String(update.path || "").trim().slice(0, 160),
    url: /^https:\/\//i.test(rawUrl) ? rawUrl.slice(0, 250) : "",
    status: String(update.status || "pushed").trim().slice(0, 24),
    at: update.at ? String(update.at).slice(0, 40) : new Date().toISOString(),
  };
}

export function recordLastGitHubUpdate(update, { uid = "", storage = null } = {}) {
  const clean = sanitizeGitHubUpdate(update);
  if (!clean) return null;
  const store = resolveStorage(storage);
  if (store) {
    try {
      store.setItem(lastUpdateKeyFor(uid), JSON.stringify(clean));
    } catch {
      /* ignore */
    }
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("algoverse:github-updated", { detail: clean }));
  }
  return clean;
}

export function readLastGitHubUpdate({ uid = "", profile = null, storage = null } = {}) {
  const store = resolveStorage(storage);
  let localUpdate = null;
  if (store) {
    try {
      const raw = store.getItem(lastUpdateKeyFor(uid));
      localUpdate = raw ? sanitizeGitHubUpdate(JSON.parse(raw)) : null;
    } catch {
      localUpdate = null;
    }
  }
  const remoteUpdate = profile?.github?.lastUpdate ? sanitizeGitHubUpdate(profile.github.lastUpdate) : null;
  if (!localUpdate && !remoteUpdate) return null;
  if (!localUpdate) return remoteUpdate;
  if (!remoteUpdate) return localUpdate;
  const localTs = Date.parse(localUpdate.at || "") || 0;
  const remoteTs = Date.parse(remoteUpdate.at || "") || 0;
  return localTs >= remoteTs ? localUpdate : remoteUpdate;
}


