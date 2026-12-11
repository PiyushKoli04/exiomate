import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  GITHUB_STORAGE_KEY,
  GitHubApiError,
  decodeBase64Utf8,
  encodeBase64Utf8,
  enqueueGitHubPush,
  putRepoFile,
  readGitHubAuth,
  readGitHubQueue,
  readLastGitHubUpdate,
  saveGitHubAuth,
} from "./github/api.js?v=20261211d";
import {
  connectGitHubWithToken,
  createProfileRepo,
  createRepository,
  detectProfileRepo,
  ensureGhPagesBranchAndPages,
  listRepoContents,
  listUserRepos,
} from "./github/connect.js?v=20261211d";
import {
  ALGOVERSE_END,
  ALGOVERSE_START,
  PROFILE_DATA_PATH,
  PROFILE_WORKFLOW_PATH,
  buildProfileDataJson,
  buildProfilePageScript,
  buildProfileSection,
  buildProfileWorkflowYml,
  canonicalPublicProfileLink,
  mergeProfileReadme,
  publicProfileLink,
} from "./github/profile-readme.js?v=20261211d";
import {
  computeHeatmapMetrics,
  heatmapLevel,
  renderProfileStatsSvg,
} from "./github/render-profile-svg.js?v=20261211d";
import {
  buildProblemFilePath,
  flushGitHubRetryQueue,
  formatSolutionSource,
  handleAutoPushAfterSolve,
  markAutoProfileSynced,
  pushCustomRepoFile,
  pushSolvedProblem,
  pushTrackSolutionsBatch,
  syncProfileToGitHub,
} from "./github/sync.js?v=20261211d";
import { isValidCodeSyntax } from "./firebase/premium.js?v=20261211d";
import { sanitizeGithub } from "./firebase/firestore.js?v=20261211d";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

function jsonResponse(status, body) {
  const text = body === null || body === undefined ? "" : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => (String(name).toLowerCase() === "content-type" ? "application/json" : null) },
    async text() {
      return text;
    },
  };
}

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log(`PASS ${name}`);
}

await test("1. UTF-8 base64 handles non-ASCII Python code round-trip", async () => {
  const code = 'print("Olá, 🐍 EXIOMATE — résumé ✓")\n';
  const encoded = encodeBase64Utf8(code);
  const decoded = decodeBase64Utf8(`${encoded.slice(0, 10)}\n${encoded.slice(10)}`);
  assert.equal(decoded, code);
});

await test("2. connectGitHubWithToken saves token only in localStorage and strips tokens in sanitizeGithub", async () => {
  const storage = createMemoryStorage();
  const mockFetch = async (url, init) => {
    assert.equal(url, "https://api.github.com/user");
    assert.equal(init.headers.Authorization, "Bearer pat_test_12345");
    return jsonResponse(200, { login: "AdaLovelace", avatar_url: "https://avatars.githubusercontent.com/u/1?v=4" });
  };
  const saved = await connectGitHubWithToken("pat_test_12345", { fetchImpl: mockFetch, storage });
  assert.equal(saved.login, "AdaLovelace");
  assert.equal(readGitHubAuth(storage).token, "pat_test_12345");

  const sanitized = sanitizeGithub({
    login: "AdaLovelace",
    token: "pat_secret_never_persist",
    accessToken: "gho_secret",
    profileRepo: "AdaLovelace",
    progressRepoByTrack: { python: "exiomate-python" },
    autoPush: true,
    lastSyncedAt: "2026-12-11T10:00:00Z",
  });
  assert.equal(sanitized.token, undefined);
  assert.equal(sanitized.accessToken, undefined);
  assert.equal(sanitized.profileRepo, "AdaLovelace");
  assert.equal(sanitized.progressRepoByTrack.python, "exiomate-python");
  assert.equal(sanitized.autoPush, true);
});

await test("3. detectProfileRepo finds existing {login} repo case-insensitively and reads README", async () => {
  const storage = createMemoryStorage();
  const existingReadme = "# Hi there!\n\nMy custom bio.\n";
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    if (url.endsWith("/users/OctoCat/repos?per_page=100")) {
      return jsonResponse(200, [
        { name: "other-repo", default_branch: "main", owner: { login: "octocat" } },
        { name: "octocat", default_branch: "main", private: false, owner: { login: "octocat" }, html_url: "https://github.com/octocat/octocat" },
      ]);
    }
    if (url.includes("/repos/octocat/octocat/contents/README.md")) {
      return jsonResponse(200, {
        sha: "sha_readme_1",
        content: encodeBase64Utf8(existingReadme),
      });
    }
    throw new Error(`Unexpected fetch URL: ${url}`);
  };

  const found = await detectProfileRepo("OctoCat", { token: "tok", fetchImpl: mockFetch, storage });
  assert.equal(found.exists, true);
  assert.equal(found.repoName, "octocat");
  assert.equal(found.defaultBranch, "main");
  assert.equal(found.readme.sha, "sha_readme_1");
  assert.equal(found.readme.content, existingReadme);
  assert.equal(calls.length, 2);
});

await test("4. detectProfileRepo returns not found when missing, and createProfileRepo posts public auto_init repo", async () => {
  const storage = createMemoryStorage();
  const mockFetchNotFound = async (url) => {
    assert.ok(url.endsWith("/users/newdev/repos?per_page=100"));
    return jsonResponse(200, [{ name: "notes", default_branch: "main" }]);
  };
  const notFound = await detectProfileRepo("newdev", { token: "tok", fetchImpl: mockFetchNotFound, storage });
  assert.equal(notFound.exists, false);
  assert.equal(notFound.suggestedName, "newdev");

  let postBody = null;
  const mockFetchCreate = async (url, init) => {
    assert.equal(url, "https://api.github.com/user/repos");
    assert.equal(init.method, "POST");
    postBody = JSON.parse(init.body);
    return jsonResponse(201, {
      name: "newdev",
      default_branch: "main",
      owner: { login: "newdev" },
      html_url: "https://github.com/newdev/newdev",
    });
  };
  const created = await createProfileRepo("newdev", { token: "tok", fetchImpl: mockFetchCreate, storage });
  assert.equal(created.repoName, "newdev");
  assert.equal(postBody.name, "newdev");
  assert.equal(postBody.public, true);
  assert.equal(postBody.private, false);
  assert.equal(postBody.auto_init, true);
});

await test("5. README merge preserves hand-written content outside ALGOVERSE markers on update and append", async () => {
  const section1 = buildProfileSection({
    displayName: "Ada Lovelace",
    login: "ada",
    repo: "ada",
    tracks: ["Python Mastery"],
    currentStreak: 4,
    totalSolved: 12,
    activeTrackTitle: "Python Mastery",
    publicProfileUrl: "https://exiomate.syntaxsyndicate.co.in/profile.html?u=u1",
  });
  assert.ok(section1.startsWith(ALGOVERSE_START));
  assert.ok(section1.endsWith(ALGOVERSE_END));
  assert.ok(section1.includes('src="https://raw.githubusercontent.com/ada/ada/main/algoverse-stats.svg"'));
  assert.ok(!section1.includes("<svg"));

  const handWritten = "# Hello world\n\n- Built analytical engine notes\n\n## Footer notes\nKeep me intact!\n";
  const appended = mergeProfileReadme("# Hello world\n\nKeep me intact!", section1);
  assert.ok(appended.startsWith("# Hello world\n\nKeep me intact!\n\n<!-- ALGOVERSE:START -->"));

  const pre = "# About Me\nI build compilers.\n\n";
  const post = "\n\n## Projects\n- Custom OS\n";
  const existingWithOld = `${pre}${ALGOVERSE_START}\nOLD STALE STATS\n${ALGOVERSE_END}${post}`;
  const updated = mergeProfileReadme(existingWithOld, section1);
  assert.ok(updated.startsWith(pre));
  assert.ok(updated.endsWith(post));
  assert.ok(!updated.includes("OLD STALE STATS"));
  assert.ok(updated.includes("streak-4%20days"));
  assert.ok(handWritten.length > 0);
});

await test("6. renderProfileStatsSvg builds animated dark/orange SVG with Work activity stats and zero JS", async () => {
  const heatmap = {
    "2026-12-09": 1,
    "2026-12-10": 3,
    "2026-12-11": 7,
  };
  const metrics = computeHeatmapMetrics(heatmap, "2026-12-11");
  assert.equal(metrics.activeDays, 3);
  assert.equal(metrics.totalActions, 11);
  assert.equal(metrics.actionsThisWeek, 11);
  assert.equal(metrics.bestEntry[0], "2026-12-11");
  assert.equal(heatmapLevel(0), 0);
  assert.equal(heatmapLevel(7), 4);

  const svg = renderProfileStatsSvg(
    {
      displayName: "Ada & Grace <Dev>",
      login: "ada",
      heatmap,
      currentStreak: 3,
      totalSolved: 9,
      activeTrackTitle: "Python Mastery",
    },
    { today: "2026-12-11" }
  );
  assert.ok(svg.startsWith("<svg "));
  assert.ok(svg.includes("EXIOMATE WORK ACTIVITY"));
  assert.ok(svg.includes("Ada &amp; Grace &lt;Dev&gt;"));
  assert.ok(svg.includes("@keyframes cellIn"));
  assert.ok(svg.includes("@keyframes activePulse"));
  assert.ok(svg.includes("#ef743c"));
  assert.ok(svg.includes(">3<"));
  assert.ok(svg.includes(">11<"));
  assert.ok(svg.includes("actions this week"));
  assert.ok(svg.includes("busiest"));
  assert.ok(!/<script/i.test(svg));
});

await test("7. putRepoFile fetches sha, retries once on 409 conflict, and never sets custom author", async () => {
  const storage = createMemoryStorage();
  let putCalls = 0;
  let getCalls = 0;
  const mockFetch = async (url, init = {}) => {
    if (!init.method || init.method === "GET") {
      getCalls += 1;
      return jsonResponse(200, {
        sha: getCalls === 1 ? "stale_sha_1" : "fresh_sha_2",
        content: encodeBase64Utf8("print('old')\n"),
      });
    }
    assert.equal(init.method, "PUT");
    putCalls += 1;
    const body = JSON.parse(init.body);
    assert.equal(body.author, undefined);
    assert.equal(body.committer, undefined);
    if (putCalls === 1) {
      assert.equal(body.sha, "stale_sha_1");
      return jsonResponse(409, { message: "sha does not match" });
    }
    assert.equal(body.sha, "fresh_sha_2");
    return jsonResponse(200, {
      content: { sha: "committed_sha_3", html_url: "https://github.com/ada/repo/blob/main/01-intro/p.py" },
      commit: { sha: "commit_123", html_url: "https://github.com/ada/repo/commit/commit_123" },
    });
  };

  const result = await putRepoFile({
    owner: "ada",
    repo: "exiomate-python",
    path: "01-intro/p.py",
    content: "print('hello')\n",
    message: "solve(python): Hello [easy]",
    branch: "main",
    token: "tok",
    fetchImpl: mockFetch,
    storage,
  });
  assert.equal(getCalls, 2);
  assert.equal(putCalls, 2);
  assert.equal(result.skipped, false);
  assert.equal(result.sha, "committed_sha_3");
  assert.equal(result.commitUrl, "https://github.com/ada/repo/commit/commit_123");
});

await test("8. 401 response clears stored GitHub auth token immediately", async () => {
  const storage = createMemoryStorage();
  saveGitHubAuth({ token: "expired_tok", login: "ada" }, storage);
  assert.equal(JSON.parse(storage.getItem(GITHUB_STORAGE_KEY)).token, "expired_tok");

  const mockFetch = async () => jsonResponse(401, { message: "Bad credentials" });
  await assert.rejects(
    () => detectProfileRepo("ada", { fetchImpl: mockFetch, storage }),
    (err) => err instanceof GitHubApiError && err.status === 401 && err.authLost === true
  );
  assert.equal(readGitHubAuth(storage), null);
  assert.equal(storage.getItem(GITHUB_STORAGE_KEY), null);
});

await test("9. Offline/network failure queues solved file push and flushGitHubRetryQueue replays it", async () => {
  const storage = createMemoryStorage();
  saveGitHubAuth({ token: "tok_ok", login: "ada" }, storage);

  const failingFetch = async () => {
    throw new Error("Failed to fetch");
  };

  const problem = { id: "py-hello", topicId: "py-intro", title: "Hello World", difficulty: "easy", track: "python" };
  const topic = { id: "py-intro", level: 1, title: "Introduction to Python" };
  const track = { id: "python", title: "Python Mastery", language: "python", githubRepoName: "exiomate-python" };

  const failRes = await pushSolvedProblem({
    problem,
    topic,
    track,
    code: 'print("Hello, World!")\n',
    profile: { uid: "u1", github: { login: "ada" } },
    uid: "u1",
    fetchImpl: failingFetch,
    storage,
  });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.queued, true);
  assert.equal(readGitHubQueue({ uid: "u1", storage }).length, 1);

  const replayFetch = async (url, init = {}) => {
    if (url.endsWith("/repos/ada/exiomate-python") && (!init.method || init.method === "GET")) {
      return jsonResponse(200, { name: "exiomate-python", default_branch: "main", owner: { login: "ada" }, html_url: "https://github.com/ada/exiomate-python" });
    }
    if (url.includes("/contents/") && (!init.method || init.method === "GET")) {
      return jsonResponse(404, { message: "Not Found" });
    }
    if (url.includes("/contents/") && init.method === "PUT") {
      return jsonResponse(201, { content: { sha: "s1" }, commit: { sha: "c1", html_url: "https://github.com/ada/exiomate-python/commit/c1" } });
    }
    throw new Error(`Unexpected replay url: ${url}`);
  };

  const flushed = await flushGitHubRetryQueue({ uid: "u1", fetchImpl: replayFetch, storage });
  assert.equal(flushed.flushed, 1);
  assert.equal(flushed.remaining, 0);
  assert.equal(readGitHubQueue({ uid: "u1", storage }).length, 0);
});

await test("10. Auto-push respects premium gate and debounces profile README/SVG bursts", async () => {
  const storage = createMemoryStorage();
  saveGitHubAuth({ token: "tok_ok", login: "ada" }, storage);

  const problem = { id: "py-vars", topicId: "py-v", title: "Save Score", difficulty: "easy", track: "python" };
  const topic = { id: "py-v", level: 2, title: "Variables" };
  const track = { id: "python", title: "Python Mastery", language: "python", githubRepoName: "exiomate-python" };

  const gated = await handleAutoPushAfterSolve({
    canAutoPush: false,
    profile: { uid: "u1", github: { login: "ada", profileRepo: "ada", autoPush: true } },
    problem,
    topic,
    track,
    code: "score = 10\n",
    uid: "u1",
    storage,
  });
  assert.equal(gated.pushed, false);
  assert.equal(gated.reason, "auto_push_disabled");

  const putPaths = [];
  const mockFetch = async (url, init = {}) => {
    if (url.endsWith("/repos/ada/exiomate-python")) {
      return jsonResponse(200, { name: "exiomate-python", default_branch: "main", owner: { login: "ada" } });
    }
    if (url.includes("/contents/") && (!init.method || init.method === "GET")) {
      return jsonResponse(404, { message: "Not Found" });
    }
    if (url.includes("/contents/") && init.method === "PUT") {
      putPaths.push(url);
      return jsonResponse(201, { content: { sha: "s1" }, commit: { sha: "c1", html_url: "https://github.com/ada/c1" } });
    }
    throw new Error(`Unexpected url: ${url}`);
  };

  markAutoProfileSynced("u1", { nowMs: Date.now(), storage });
  const burstRes = await handleAutoPushAfterSolve({
    canAutoPush: true,
    profile: { uid: "u1", github: { login: "ada", profileRepo: "ada", defaultBranch: "main", autoPush: true } },
    problem,
    topic,
    track,
    code: "score = 10\n",
    uid: "u1",
    fetchImpl: mockFetch,
    storage,
    debounceMs: 180000,
  });
  assert.equal(burstRes.pushed, true);
  assert.equal(burstRes.profileDebounced, true);
  assert.equal(putPaths.length, 1);
  assert.ok(putPaths[0].includes("/repos/ada/exiomate-python/contents/02-variables/py-vars.py"));
});

await test("11. syncProfileToGitHub pushes workflow, build script, enables Pages, and builds real SEO HTML", async () => {
  const storage = createMemoryStorage();
  saveGitHubAuth({ token: "tok_ok", login: "ada" }, storage);
  const written = new Map();
  let pagesCreated = false;
  let ghPagesRefCreated = false;

  const mockFetch = async (url, init = {}) => {
    if ((!init.method || init.method === "GET") && url.includes("/git/ref/heads/gh-pages")) {
      return jsonResponse(404, { message: "Not Found" });
    }
    if (init.method === "POST" && url.includes("/git/trees")) {
      return jsonResponse(201, { sha: "tree_sha_0" });
    }
    if (init.method === "POST" && url.includes("/git/commits")) {
      return jsonResponse(201, { sha: "commit_sha_0" });
    }
    if (init.method === "POST" && url.includes("/git/refs")) {
      ghPagesRefCreated = true;
      return jsonResponse(201, { ref: "refs/heads/gh-pages", object: { sha: "commit_sha_0" } });
    }
    if (init.method === "POST" && url.endsWith("/repos/ada/ada/pages")) {
      pagesCreated = true;
      return jsonResponse(201, { html_url: "https://ada.github.io/ada/", status: "building" });
    }
    if ((!init.method || init.method === "GET") && url.endsWith("/repos/ada/ada/pages")) {
      return jsonResponse(200, { html_url: "https://ada.github.io/ada/", status: "built" });
    }
    if ((!init.method || init.method === "GET") && url.includes("/actions/workflows/algoverse-profile.yml/runs")) {
      return jsonResponse(200, { workflow_runs: [{ status: "completed", conclusion: "success", html_url: "https://github.com/ada/ada/actions/runs/1" }] });
    }
    if ((!init.method || init.method === "GET") && url.includes("/contents/")) {
      if (url.includes("README.md")) {
        return jsonResponse(200, { sha: "old_r", content: encodeBase64Utf8("# Personal Bio\nHello!\n") });
      }
      return jsonResponse(404, { message: "Not Found" });
    }
    if (init.method === "PUT" && url.includes("/contents/")) {
      const m = url.match(/\/contents\/([^?]+)/);
      const body = JSON.parse(init.body);
      written.set(decodeURIComponent(m[1]), decodeBase64Utf8(body.content));
      return jsonResponse(201, { content: { sha: "new_sha" }, commit: { sha: "c_sha", html_url: "https://github.com/ada/ada/commit/c_sha" } });
    }
    throw new Error(`Unexpected url: ${url}`);
  };

  const syncRes = await syncProfileToGitHub({
    profile: {
      uid: "u1",
      displayName: "Ada Lovelace",
      username: "ada-dev",
      bio: "Studying algorithms.",
      currentStreak: 5,
      longestStreak: 9,
      totalSolved: 4,
      solvedByDifficulty: { easy: 3, medium: 1, hard: 0 },
      heatmap: { "2026-12-11": 4 },
      github: { login: "ada", profileRepo: "ada", defaultBranch: "main" },
    },
    solved: { "py-hello": { problemId: "py-hello", title: "Hello World", difficulty: "easy", status: "solved", solvedAt: "2026-12-11T10:00:00Z" } },
    trackTitles: ["Python Mastery"],
    activeTrackTitle: "Python Mastery",
    setupPages: true,
    uid: "u1",
    fetchImpl: mockFetch,
    storage,
  });

  assert.equal(syncRes.ok, true);
  assert.equal(ghPagesRefCreated, true);
  assert.equal(pagesCreated, true);
  assert.equal(syncRes.pagesUrl, "https://ada.github.io/ada/");
  assert.equal(syncRes.pagesStatus, "ready");
  assert.ok(syncRes.lastUpdate);
  assert.equal(readLastGitHubUpdate({ uid: "u1", storage }).repo, "ada/ada");
  assert.ok(written.has(PROFILE_WORKFLOW_PATH));
  assert.ok(written.get(PROFILE_WORKFLOW_PATH).includes("GITHUB_TOKEN") === false || written.get(PROFILE_WORKFLOW_PATH).includes("contents: write"));
  assert.ok(written.get("README.md").startsWith("# Personal Bio\nHello!"));
  assert.ok(written.get("README.md").includes(ALGOVERSE_START));

  // Verify the generated Node builder produces SEO HTML from algoverse-data.json
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "exio-pages-"));
  try {
    fs.mkdirSync(path.join(tmpDir, "scripts"), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, PROFILE_DATA_PATH), written.get(PROFILE_DATA_PATH), "utf8");
    fs.writeFileSync(path.join(tmpDir, "algoverse-stats.svg"), written.get("algoverse-stats.svg"), "utf8");
    fs.writeFileSync(path.join(tmpDir, "scripts/build-profile-page.js"), written.get("scripts/build-profile-page.js"), "utf8");
    execFileSync(process.execPath, [path.join(tmpDir, "scripts/build-profile-page.js")], { cwd: tmpDir });
    const builtHtml = fs.readFileSync(path.join(tmpDir, "dist/index.html"), "utf8");
    assert.ok(builtHtml.includes("<title>Ada Lovelace (@ada-dev)"));
    assert.ok(builtHtml.includes('"@type":"ProfilePage"'));
    assert.ok(builtHtml.includes('"@type":"Person"'));
    assert.ok(builtHtml.includes("Hello World"));
    assert.ok(builtHtml.includes('href="https://exiomate.syntaxsyndicate.co.in/profile.html?user=ada-dev"'));
    assert.equal(publicProfileLink({ uid: "u1", username: "ada-dev" }), "https://exiomate.syntaxsyndicate.co.in/profile.html?user=ada-dev");
    assert.equal(publicProfileLink({ uid: "u1" }), "https://exiomate.syntaxsyndicate.co.in/profile.html?u=u1");
    assert.equal(canonicalPublicProfileLink({ uid: "u1", username: "ada-dev" }), "https://exiomate.syntaxsyndicate.co.in/profile.html?user=ada-dev");
    assert.ok(fs.existsSync(path.join(tmpDir, "dist/algoverse-stats.svg")));
    assert.ok(fs.existsSync(path.join(tmpDir, "dist/.nojekyll")));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Verify workflow YAML + Crockford check + path helper
  const wf = buildProfileWorkflowYml();
  assert.ok(wf.includes('paths:\n      - "algoverse-data.json"'));
  assert.ok(wf.includes("workflow_dispatch:"));
  assert.equal(isValidCodeSyntax("ALGO-2345-6789-ABCD"), true);
  assert.equal(isValidCodeSyntax("ALGO-1234-5678-90IO"), false);
  assert.equal(buildProblemFilePath({ problem: { id: "p1", topicId: "t1" }, topic: { level: 3, title: "Data Types" }, track: { language: "python" } }), "03-data-types/p1.py");
  assert.ok(formatSolutionSource({ problem: { title: "Demo", difficulty: "easy" }, code: "x=1" }).startsWith("# EXIOMATE"));
});

await test("12. listUserRepos, createRepository, listRepoContents, pushCustomRepoFile, and pushTrackSolutionsBatch work together", async () => {
  const storage = createMemoryStorage();
  const repoFiles = new Map();
  let createdPayload = null;
  const mockFetch = async (url, init = {}) => {
    const method = (init.method || "GET").toUpperCase();
    if (url.startsWith("https://api.github.com/user/repos?")) {
      return jsonResponse(200, [
        { id: 1, name: "existing-notes", private: true, default_branch: "main", updated_at: "2026-12-10T10:00:00Z", owner: { login: "ada" }, html_url: "https://github.com/ada/existing-notes" },
      ]);
    }
    if (url === "https://api.github.com/user/repos" && method === "POST") {
      createdPayload = JSON.parse(init.body);
      return jsonResponse(201, {
        id: 2,
        name: createdPayload.name,
        private: createdPayload.private,
        default_branch: "main",
        owner: { login: "ada" },
        html_url: `https://github.com/ada/${createdPayload.name}`,
      });
    }
    if (url.startsWith("https://api.github.com/repos/ada/existing-notes/contents?ref=main")) {
      return jsonResponse(200, [
        { name: "README.md", path: "README.md", type: "file", size: 40, sha: "r_sha" },
      ]);
    }
    if (url.startsWith("https://api.github.com/repos/ada/custom-repo") && method === "GET" && !url.includes("/contents/")) {
      return jsonResponse(200, { name: "custom-repo", default_branch: "main", owner: { login: "ada" }, html_url: "https://github.com/ada/custom-repo" });
    }
    const mCont = url.match(/\/repos\/ada\/([^/]+)\/contents\/([^?]+)/);
    if (mCont) {
      const key = `${mCont[1]}:${decodeURIComponent(mCont[2])}`;
      if (method === "GET") {
        if (repoFiles.has(key)) {
          const item = repoFiles.get(key);
          return jsonResponse(200, { sha: item.sha, content: encodeBase64Utf8(item.text) });
        }
        return jsonResponse(404, { message: "Not Found" });
      }
      if (method === "PUT") {
        const body = JSON.parse(init.body);
        repoFiles.set(key, { sha: "sha_1", text: decodeBase64Utf8(body.content) });
        return jsonResponse(201, {
          content: { sha: "sha_1", html_url: `https://github.com/ada/${mCont[1]}/blob/main/${mCont[2]}` },
          commit: { sha: "c_1", html_url: `https://github.com/ada/${mCont[1]}/commit/c_1` },
        });
      }
    }
    throw new Error(`Unexpected mock url: ${method} ${url}`);
  };

  const repos = await listUserRepos("ada", { token: "tok", fetchImpl: mockFetch, storage });
  assert.equal(repos.length, 1);
  assert.equal(repos[0].name, "existing-notes");
  assert.equal(repos[0].private, true);

  const created = await createRepository({ name: "custom-repo", isPrivate: true, token: "tok", fetchImpl: mockFetch, storage });
  assert.equal(created.name, "custom-repo");
  assert.equal(createdPayload.private, true);
  assert.equal(createdPayload.auto_init, true);

  const entries = await listRepoContents("ada", "existing-notes", { ref: "main", token: "tok", fetchImpl: mockFetch, storage });
  assert.equal(entries[0].path, "README.md");

  const customPush = await pushCustomRepoFile({
    owner: "ada",
    repo: "existing-notes",
    path: "study.md",
    content: "# Notes\nDay 1",
    message: "add study notes",
    token: "tok",
    uid: "u1",
    fetchImpl: mockFetch,
    storage,
  });
  assert.equal(customPush.ok, true);
  assert.equal(repoFiles.get("existing-notes:study.md").text, "# Notes\nDay 1");

  const batchRes = await pushTrackSolutionsBatch({
    profile: { uid: "u1", github: { login: "ada" } },
    track: { id: "python", title: "Python Mastery", language: "python" },
    items: [{ problem: { id: "py-hello", topicId: "py-intro", title: "Hello", difficulty: "easy" }, topic: { level: 1, title: "Intro" }, code: 'print("Hi")' }],
    repoName: "custom-repo",
    owner: "ada",
    token: "tok",
    uid: "u1",
    fetchImpl: mockFetch,
    storage,
  });
  assert.equal(batchRes.ok, true);
  assert.equal(batchRes.pushed, 1);
  assert.ok(repoFiles.get("custom-repo:01-intro/py-hello.py").text.includes('print("Hi")'));
});

console.log(`\nGitHub test suite: ${passed} passed, 0 failed.`);

