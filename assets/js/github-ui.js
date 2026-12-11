import { getPublicTracks, getTopic, getTrack } from "../../data/catalog.js";
import { ensurePublicUsername, getProfile, getPublicProfile, getSolved, saveProfile } from "../../firebase/firestore.js?v=20261211d";
import { can as canFeature, getEntitlementSync, requirePremium } from "../../firebase/premium.js?v=20261211d";
import {
  getRepoFile,
  readGitHubAuth,
  readGitHubQueue,
  recordLastGitHubUpdate,
  readLastGitHubUpdate,
} from "../../github/api.js?v=20261211d";
import {
  checkPagesStatus,
  connectGitHubOAuth,
  connectGitHubWithToken,
  createProfileRepo,
  createRepository,
  detectProfileRepo,
  disconnectGitHub,
  listRepoContents,
  listUserRepos,
} from "../../github/connect.js?v=20261211d";
import {
  ALGOVERSE_END,
  ALGOVERSE_START,
  buildProfileSection,
  canonicalPublicProfileLink,
  publicProfileLink,
} from "../../github/profile-readme.js?v=20261211d";
import { renderProfileStatsSvg } from "../../github/render-profile-svg.js?v=20261211d";
import {
  buildProblemFilePath,
  flushGitHubRetryQueue,
  pushCustomRepoFile,
  pushTrackSolutionsBatch,
  resolveProgressRepoName,
  syncProfileToGitHub,
} from "../../github/sync.js?v=20261211d";
import { activeTrack } from "./track-context.js";
import { copyText, escapeHTML, formatDate, formatRelative, icon, toast, wireAvatarFallbacks } from "./utils.js";

const PUBLIC_NOTICE_PREFIX = "algoverse:public-notice-seen:";

export function hasSeenPublicNotice(uid = "") {
  if (!uid) return true;
  try {
    return localStorage.getItem(`${PUBLIC_NOTICE_PREFIX}${uid}`) === "1";
  } catch {
    return false;
  }
}

export function markPublicNoticeSeen(uid = "") {
  if (!uid) return;
  try {
    localStorage.setItem(`${PUBLIC_NOTICE_PREFIX}${uid}`, "1");
  } catch {
    /* ignore */
  }
}

export function mountPublicDefaultNotice(container, { profile = getProfile(), onChange = null } = {}) {
  if (!container) return;
  if (!profile?.uid || !profile.public || hasSeenPublicNotice(profile.uid)) {
    container.innerHTML = "";
    container.hidden = true;
    return;
  }
  container.hidden = false;
  container.innerHTML = `
    <div class="public-default-notice" role="region" aria-label="Public profile notice">
      <div class="public-default-notice-copy">
        <span class="public-default-notice-icon">${icon("globe", 16)}</span>
        <div>
          <strong>Your EXIOMATE profile is public by default, including to search engines.</strong>
          <span>Make it private anytime in Settings or with the switch right here.</span>
        </div>
      </div>
      <div class="public-default-notice-actions">
        <button class="btn btn-soft btn-sm" type="button" data-notice-private>Make private</button>
        <button class="btn btn-ghost btn-sm" type="button" data-notice-dismiss>Got it</button>
      </div>
    </div>`;

  container.querySelector("[data-notice-private]")?.addEventListener("click", async () => {
    try {
      const updated = await saveProfile({ public: false });
      markPublicNoticeSeen(profile.uid);
      container.hidden = true;
      container.innerHTML = "";
      toast("Your profile is now private.", "success");
      if (typeof onChange === "function") onChange(updated);
    } catch (err) {
      toast(err?.message || "Could not update privacy.", "error");
    }
  });

  container.querySelector("[data-notice-dismiss]")?.addEventListener("click", () => {
    markPublicNoticeSeen(profile.uid);
    container.hidden = true;
    container.innerHTML = "";
  });
}

function trackTitleList(profile = {}, currentTrack = null) {
  const ids = Array.isArray(profile?.onboarding?.tracks) && profile.onboarding.tracks.length
    ? profile.onboarding.tracks
    : [currentTrack?.id || "python"];
  const titles = ids.map((id) => getTrack(id)?.title || id).filter(Boolean);
  return [...new Set(titles)];
}

function stripAlgoverseMarkers(markdown = "") {
  const source = String(markdown || "");
  const startIdx = source.indexOf(ALGOVERSE_START);
  const endIdx = source.indexOf(ALGOVERSE_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx >= startIdx) {
    const before = source.slice(0, startIdx).replace(/\s+$/, "");
    const after = source.slice(endIdx + ALGOVERSE_END.length).replace(/^\s+/, "");
    return [before, after].filter(Boolean).join("\n\n");
  }
  return source.trim();
}

function collectReadyTrackSolutions(track, solvedMap = {}) {
  if (!track) return [];
  const list = [];
  for (const problem of track.problems || []) {
    const rec = solvedMap?.[problem.id];
    if (!rec || rec.status === "attempted") continue;
    let code = "";
    try {
      code = localStorage.getItem(`algoverse:draft:${problem.id}`) || "";
    } catch {
      code = "";
    }
    if (!code.trim()) continue;
    const topic = getTopic(problem.topicId) || null;
    const language = rec.language || track.language || "python";
    list.push({
      problem,
      topic,
      code,
      language,
      path: buildProblemFilePath({ problem, topic, track, language }),
    });
  }
  return list;
}

export function mountGitHubCard(
  container,
  {
    profile: initialProfile = null,
    demo = false,
    compact = false,
    onProfileUpdated = null,
    onConnected = null,
  } = {}
) {
  if (!container) return;
  let profile = initialProfile || getProfile() || {};
  let pendingCreateRepo = false;
  let showPatBox = Boolean(demo);
  let busyMessage = "";
  let endpointCheck = null;

  const currentTrack = activeTrack();
  let courseTrackId = currentTrack?.id || "python";

  // Workbench state
  let userRepos = [];
  let reposLoadedFor = "";
  let loadingRepos = false;
  let repoSearch = "";
  let selectedRepoName = "";
  let showCreateForm = false;
  let newRepoForm = {
    name: "",
    description: "",
    isPrivate: false,
    assignAs: "profile",
  };

  let activeEditorTab = "readme"; // "readme" | "course" | "files"
  let inspectedRepoKey = "";
  let inspectingRepo = false;
  let repoFiles = [];
  let readmeDraftIntro = "";
  let readmeLoadedFor = "";
  let customFilePath = "README.md";
  let customFileContent = "";
  let customFileMessage = "docs: update README.md via EXIOMATE";
  let loadingCustomFile = false;

  async function saveGithubMeta(patch = {}) {
    const prev = profile?.github || {};
    const next = {
      login: patch.login !== undefined ? patch.login : prev.login || "",
      avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : prev.avatarUrl || "",
      profileRepo: patch.profileRepo !== undefined ? patch.profileRepo : prev.profileRepo || "",
      defaultBranch: patch.defaultBranch !== undefined ? patch.defaultBranch : prev.defaultBranch || "",
      progressRepoByTrack: patch.progressRepoByTrack || prev.progressRepoByTrack || prev.repoByTrack || {},
      repoByTrack: patch.progressRepoByTrack || prev.progressRepoByTrack || prev.repoByTrack || {},
      autoPush: patch.autoPush !== undefined ? patch.autoPush : Boolean(prev.autoPush),
      privateRepos: patch.privateRepos !== undefined ? patch.privateRepos : Boolean(prev.privateRepos),
      pagesUrl: patch.pagesUrl !== undefined ? patch.pagesUrl : prev.pagesUrl || "",
      pagesStatus: patch.pagesStatus !== undefined ? patch.pagesStatus : prev.pagesStatus || "",
      lastSyncedAt: patch.lastSyncedAt !== undefined ? patch.lastSyncedAt : prev.lastSyncedAt || null,
      lastUpdate: patch.lastUpdate !== undefined ? patch.lastUpdate : prev.lastUpdate || null,
    };
    profile = await saveProfile({ github: next });
    if (typeof onProfileUpdated === "function") onProfileUpdated(profile);
    return profile;
  }

  function findSelectedRepo(login) {
    const meta = profile?.github || {};
    const targetName = selectedRepoName || meta.profileRepo || userRepos[0]?.name || login || "";
    const match = userRepos.find((r) => r.name.toLowerCase() === String(targetName).toLowerCase());
    if (match) return match;
    if (!targetName) return null;
    return {
      name: targetName,
      owner: login,
      fullName: `${login}/${targetName}`,
      private: false,
      defaultBranch: meta.profileRepo === targetName && meta.defaultBranch ? meta.defaultBranch : "main",
      description: "",
      htmlUrl: `https://github.com/${login}/${targetName}`,
      updatedAt: null,
    };
  }

  async function loadRepositories({ force = false } = {}) {
    const auth = readGitHubAuth();
    const login = profile?.github?.login || auth?.login || "";
    if (!auth?.token || !login) return;
    if (loadingRepos) return;
    if (!force && reposLoadedFor === login && userRepos.length) return;
    loadingRepos = true;
    render();
    try {
      const list = await listUserRepos(login, { token: auth.token });
      userRepos = list;
      reposLoadedFor = login;
      if (!selectedRepoName) {
        selectedRepoName = profile?.github?.profileRepo || list[0]?.name || login;
      }
      if (selectedRepoName) {
        void inspectRepo(selectedRepoName, { force: true });
      }
    } catch (err) {
      if (err?.status !== 401) {
        toast(err?.message || "Could not load your GitHub repositories.", "warn", 3500);
      }
    } finally {
      loadingRepos = false;
      render();
    }
  }

  async function inspectRepo(repoName, { force = false } = {}) {
    const auth = readGitHubAuth();
    const login = profile?.github?.login || auth?.login || "";
    if (!auth?.token || !login || !repoName) return;
    const key = `${login}/${repoName}`;
    if (!force && inspectedRepoKey === key) return;
    inspectedRepoKey = key;
    inspectingRepo = true;
    const repoObj = findSelectedRepo(login);
    const branch = repoObj?.defaultBranch || "main";
    try {
      const [contents, readme] = await Promise.all([
        listRepoContents(login, repoName, { ref: branch, token: auth.token }).catch(() => []),
        getRepoFile(login, repoName, "README.md", { ref: branch, token: auth.token }).catch(() => ({ exists: false })),
      ]);
      repoFiles = contents;
      readmeDraftIntro = readme?.exists ? stripAlgoverseMarkers(readme.content) : `# ${repoName}\n\nTracking my EXIOMATE coding progress.`;
      readmeLoadedFor = key;
      if (customFilePath === "README.md" || !customFileContent) {
        customFilePath = "README.md";
        customFileContent = readme?.exists ? readme.content : readmeDraftIntro;
        customFileMessage = `docs: update README.md in ${repoName}`;
      }
    } finally {
      inspectingRepo = false;
      render();
    }
  }

  async function loadSpecificFile(pathToLoad) {
    const auth = readGitHubAuth();
    const login = profile?.github?.login || auth?.login || "";
    const repoObj = findSelectedRepo(login);
    const repoName = repoObj?.name || "";
    const cleanPath = String(pathToLoad || "").trim().replace(/^\/+/, "");
    if (!auth?.token || !login || !repoName || !cleanPath) return;
    loadingCustomFile = true;
    render();
    try {
      const res = await getRepoFile(login, repoName, cleanPath, {
        ref: repoObj?.defaultBranch || "main",
        token: auth.token,
      });
      customFilePath = cleanPath;
      customFileContent = res.exists ? res.content : "";
      customFileMessage = res.exists ? `chore: update ${cleanPath}` : `feat: add ${cleanPath}`;
      if (!res.exists) {
        toast(`${cleanPath} does not exist yet in ${repoName} — write content below to create and push it.`, "info", 3200);
      }
    } catch (err) {
      toast(err?.message || `Could not read ${cleanPath}.`, "error");
    } finally {
      loadingCustomFile = false;
      render();
    }
  }

  async function runDetect(login, authToken) {
    busyMessage = `Checking ${login} repositories…`;
    render();
    try {
      const detected = await detectProfileRepo(login, { token: authToken });
      await loadRepositories({ force: true });
      if (detected.exists) {
        pendingCreateRepo = false;
        selectedRepoName = detected.repoName;
        const upd = recordLastGitHubUpdate(
          {
            kind: "connect",
            title: `Connected @${login} (${detected.owner}/${detected.repoName})`,
            repo: `${detected.owner}/${detected.repoName}`,
            url: detected.htmlUrl,
            status: "connected",
          },
          { uid: profile?.uid || "" }
        );
        await saveGithubMeta({
          login,
          profileRepo: detected.repoName,
          defaultBranch: detected.defaultBranch,
          lastUpdate: upd,
        });
        void inspectRepo(detected.repoName, { force: true });
        toast(`Detected profile repo ${detected.owner}/${detected.repoName}.`, "success");
      } else {
        pendingCreateRepo = true;
      }
    } catch (err) {
      toast(err?.message || "Could not check your GitHub repositories.", "error");
    } finally {
      busyMessage = "";
      render();
    }
  }

  async function handleOAuthConnect() {
    busyMessage = "Waiting for GitHub sign-in…";
    render();
    try {
      const allowPrivate = Boolean(profile?.github?.privateRepos);
      const { auth } = await connectGitHubOAuth({ allowPrivateRepos: allowPrivate });
      pendingCreateRepo = false;
      await saveGithubMeta({ login: auth.login, avatarUrl: auth.avatarUrl });
      await runDetect(auth.login, auth.token);
      if (typeof onConnected === "function") onConnected(auth, profile);
    } catch (err) {
      busyMessage = "";
      toast(err?.message || "GitHub OAuth failed. You can use a Personal Access Token instead.", "error", 4500);
      showPatBox = true;
      render();
    }
  }

  async function handleTokenConnect(rawToken) {
    busyMessage = "Verifying GitHub token…";
    render();
    try {
      const auth = await connectGitHubWithToken(rawToken);
      pendingCreateRepo = false;
      await saveGithubMeta({ login: auth.login, avatarUrl: auth.avatarUrl });
      await runDetect(auth.login, auth.token);
      if (typeof onConnected === "function") onConnected(auth, profile);
    } catch (err) {
      busyMessage = "";
      toast(err?.message || "Invalid GitHub token.", "error", 4000);
      render();
    }
  }

  async function handleCreateProfileRepo(login) {
    const auth = readGitHubAuth();
    if (!auth?.token) {
      toast("Reconnect GitHub first.", "warn");
      render();
      return;
    }
    busyMessage = `Creating public repo ${login}…`;
    render();
    try {
      const created = await createProfileRepo(login, { token: auth.token });
      pendingCreateRepo = false;
      selectedRepoName = created.repoName;
      userRepos = [created, ...userRepos.filter((r) => r.name.toLowerCase() !== created.repoName.toLowerCase())];
      const upd = recordLastGitHubUpdate(
        {
          kind: "repo",
          title: `Created profile repo ${created.owner}/${created.repoName}`,
          repo: `${created.owner}/${created.repoName}`,
          url: created.htmlUrl,
          status: "created",
        },
        { uid: profile?.uid || "" }
      );
      await saveGithubMeta({
        login,
        profileRepo: created.repoName,
        defaultBranch: created.defaultBranch,
        lastUpdate: upd,
      });
      void inspectRepo(created.repoName, { force: true });
      toast(`Created ${login}/${created.repoName}. Ready to push!`, "success");
    } catch (err) {
      toast(err?.message || "Could not create repository.", "error", 4200);
    } finally {
      busyMessage = "";
      render();
    }
  }

  async function handleCreateCustomRepo() {
    const auth = readGitHubAuth();
    const login = profile?.github?.login || auth?.login || "";
    if (!auth?.token || !login) {
      toast("Reconnect GitHub first.", "warn");
      return;
    }
    const name = String(newRepoForm.name || "").trim();
    if (!name) {
      toast("Enter a repository name first.", "warn");
      return;
    }
    busyMessage = `Creating repository ${login}/${name}…`;
    render();
    try {
      const created = await createRepository({
        name,
        description: newRepoForm.description || `EXIOMATE repository (${newRepoForm.isPrivate ? "private" : "public"})`,
        isPrivate: Boolean(newRepoForm.isPrivate),
        autoInit: true,
        token: auth.token,
      });
      showCreateForm = false;
      pendingCreateRepo = false;
      selectedRepoName = created.name;
      userRepos = [created, ...userRepos.filter((r) => r.name.toLowerCase() !== created.name.toLowerCase())];
      const upd = recordLastGitHubUpdate(
        {
          kind: "repo",
          title: `Created repository ${created.owner}/${created.name}`,
          repo: `${created.owner}/${created.name}`,
          url: created.htmlUrl,
          status: "created",
        },
        { uid: profile?.uid || "" }
      );
      const patch = { lastUpdate: upd };
      if (newRepoForm.assignAs === "profile") {
        patch.profileRepo = created.name;
        patch.defaultBranch = created.defaultBranch;
        activeEditorTab = "readme";
      } else if (newRepoForm.assignAs === "course") {
        const trackId = courseTrackId || currentTrack?.id || "python";
        const nextMap = { ...(profile?.github?.progressRepoByTrack || profile?.github?.repoByTrack || {}), [trackId]: created.name };
        patch.progressRepoByTrack = nextMap;
        patch.repoByTrack = nextMap;
        activeEditorTab = "course";
      }
      await saveGithubMeta(patch);
      newRepoForm = { name: "", description: "", isPrivate: false, assignAs: "profile" };
      void inspectRepo(created.name, { force: true });
      toast(`Created ${created.owner}/${created.name}!`, "success");
    } catch (err) {
      toast(err?.message || "Could not create repository.", "error", 4200);
    } finally {
      busyMessage = "";
      render();
    }
  }

  async function handlePushProfileNow(targetRepoOverride = "") {
    const auth = readGitHubAuth();
    const login = profile?.github?.login || auth?.login || "";
    const repoObj = findSelectedRepo(login);
    const repo = targetRepoOverride || repoObj?.name || profile?.github?.profileRepo || login;
    const branch = repoObj?.defaultBranch || profile?.github?.defaultBranch || "main";
    if (!auth?.token || !login || !repo) {
      toast("Connect GitHub and choose a repository first.", "warn");
      render();
      return;
    }
    busyMessage = `Pushing README & SVG to ${login}/${repo}…`;
    render();
    try {
      const repoKey = `${login}/${repo}`;
      const res = await syncProfileToGitHub({
        profile,
        solved: getSolved(),
        trackTitles: trackTitleList(profile, currentTrack),
        activeTrackTitle: currentTrack?.title || "Python Mastery",
        siteOrigin: window.location.origin,
        token: auth.token,
        owner: login,
        repoName: repo,
        defaultBranch: branch,
        setupPages: true,
        customReadmeBase: readmeLoadedFor === repoKey ? readmeDraftIntro : null,
        uid: profile?.uid || "",
      });
      if (res.authLost) {
        toast(res.error || "GitHub session expired. Reconnect.", "error");
      } else if (res.queued) {
        toast("GitHub unavailable — push saved to retry queue.", "warn");
      } else if (res.ok) {
        await saveGithubMeta({
          login,
          profileRepo: res.repo,
          defaultBranch: res.branch,
          pagesUrl: res.pagesUrl,
          pagesStatus: res.pagesStatus,
          lastSyncedAt: res.lastSyncedAt,
          lastUpdate: res.lastUpdate || readLastGitHubUpdate({ uid: profile?.uid || "", profile }),
        });
        toast(
          res.workflowWarning
            ? `Pushed README & SVG to ${res.repo}!`
            : res.skippedAll
            ? `${res.repo} is already up to date.`
            : `Pushed README & SVG to ${res.repo}!`,
          res.workflowWarning ? "info" : "success",
          4200
        );
      } else {
        toast(res.error || "Push failed.", "error");
      }
    } finally {
      busyMessage = "";
      render();
    }
  }

  async function handlePushTrackSolutions(repoNameOverride = "") {
    const auth = readGitHubAuth();
    const login = profile?.github?.login || auth?.login || "";
    const track = getTrack(courseTrackId) || currentTrack;
    const repoObj = findSelectedRepo(login);
    const targetRepo = repoNameOverride || repoObj?.name || resolveProgressRepoName(profile, track);
    if (!auth?.token || !login || !targetRepo) {
      toast("Connect GitHub and pick a repository first.", "warn");
      return;
    }
    const readyItems = collectReadyTrackSolutions(track, getSolved());
    if (!readyItems.length) {
      toast(`No solved ${track?.title || "course"} files ready locally yet. Solve a problem in Practice first.`, "info", 3800);
      return;
    }
    busyMessage = `Pushing ${readyItems.length} file(s) to ${login}/${targetRepo}…`;
    render();
    try {
      const res = await pushTrackSolutionsBatch({
        profile,
        track,
        items: readyItems,
        repoName: targetRepo,
        isPrivate: Boolean(repoObj?.private ?? profile?.github?.privateRepos),
        owner: login,
        token: auth.token,
        uid: profile?.uid || "",
      });
      if (res.authLost) {
        toast(res.error || "GitHub session expired.", "error");
        return;
      }
      if (res.ok) {
        const nextMap = { ...(profile?.github?.progressRepoByTrack || profile?.github?.repoByTrack || {}), [track.id]: targetRepo };
        await saveGithubMeta({
          progressRepoByTrack: nextMap,
          repoByTrack: nextMap,
          lastUpdate: res.lastUpdate,
        });
        toast(
          res.pushed > 0
            ? `Pushed ${res.pushed} solved file${res.pushed === 1 ? "" : "s"} to ${login}/${targetRepo}!`
            : `All ${res.skipped} solved file${res.skipped === 1 ? "" : "s"} already up to date in ${targetRepo}.`,
          "success",
          4200
        );
      } else {
        toast(res.error || "Could not push course solutions.", "error");
      }
    } finally {
      busyMessage = "";
      render();
    }
  }

  async function handlePushCustomFile() {
    const auth = readGitHubAuth();
    const login = profile?.github?.login || auth?.login || "";
    const repoObj = findSelectedRepo(login);
    const repoName = repoObj?.name || "";
    if (!auth?.token || !login || !repoName) {
      toast("Choose a repository first.", "warn");
      return;
    }
    if (!customFilePath.trim()) {
      toast("Enter a file path (for example README.md or notes.md).", "warn");
      return;
    }
    busyMessage = `Pushing ${customFilePath} to ${login}/${repoName}…`;
    render();
    try {
      const res = await pushCustomRepoFile({
        owner: login,
        repo: repoName,
        path: customFilePath,
        content: customFileContent,
        message: customFileMessage || `chore: update ${customFilePath}`,
        branch: repoObj?.defaultBranch || "main",
        token: auth.token,
        uid: profile?.uid || "",
      });
      if (res.authLost) {
        toast(res.error || "GitHub session expired.", "error");
        return;
      }
      if (res.ok) {
        await saveGithubMeta({ lastUpdate: res.lastUpdate });
        toast(res.skipped ? `${customFilePath} had no new changes.` : `Pushed ${customFilePath} to ${login}/${repoName}!`, "success", 3800);
        void inspectRepo(repoName, { force: true });
      } else {
        toast(res.error || "Push failed.", "error");
      }
    } finally {
      busyMessage = "";
      render();
    }
  }

  async function handleCheckPublicEndpoint() {
    busyMessage = "Checking public profile endpoint…";
    render();
    try {
      await ensurePublicUsername().catch(() => "");
      profile = getProfile() || profile || {};
      if (typeof onProfileUpdated === "function") onProfileUpdated(profile);
      const targetHref = publicProfileLink(profile, { siteOrigin: window.location.origin });
      const checkedAt = new Date().toISOString();
      if (!profile.public) {
        endpointCheck = {
          ok: false,
          badge: "Private",
          url: targetHref,
          checkedAt,
          message: "Profile is set to private — enable Public profile in Settings to publish this endpoint.",
        };
        toast("Profile is private. Make it public in Settings to publish this endpoint.", "warn", 4200);
        return;
      }
      const resp = await fetch(targetHref, { method: "GET", cache: "no-store" });
      if (!resp.ok) {
        endpointCheck = {
          ok: false,
          badge: `HTTP ${resp.status}`,
          url: targetHref,
          checkedAt,
          message: `Domain returned HTTP ${resp.status} for ${targetHref}.`,
        };
        toast(`Endpoint check failed (HTTP ${resp.status}).`, "error", 4200);
        return;
      }
      const lookupId = profile.username || profile.uid;
      await getPublicProfile(lookupId, { byUsername: Boolean(profile.username) });
      endpointCheck = {
        ok: true,
        badge: `Live · HTTP ${resp.status}`,
        httpStatus: resp.status,
        url: targetHref,
        checkedAt,
        message: `Verified HTTP ${resp.status} and public profile lookup for @${profile.username || profile.uid}.`,
      };
      toast(`Public endpoint is live (HTTP ${resp.status}) at ${targetHref}`, "success", 4200);
    } catch (err) {
      endpointCheck = {
        ok: false,
        badge: "Unavailable",
        url: publicProfileLink(profile, { siteOrigin: window.location.origin }),
        checkedAt: new Date().toISOString(),
        message: err?.message || "Could not verify public profile data yet.",
      };
      toast(err?.message || "Public endpoint verification failed.", "error", 4500);
    } finally {
      busyMessage = "";
      render();
    }
  }

  function renderConnectState(authLost, meta) {
    const progressRepo = resolveProgressRepoName(profile, currentTrack);
    const patMarkup = showPatBox
      ? `<form class="gh-pat-form" data-gh-pat-form>
          <label class="field">
            <span>Personal Access Token (stored in localStorage only)</span>
            <div class="gh-pat-row">
              <input class="input" type="password" data-gh-pat-input autocomplete="off" placeholder="github_pat_... or ghp_..." />
              <button class="btn btn-soft btn-sm" type="submit" ${busyMessage ? "disabled" : ""}>Save token</button>
            </div>
          </label>
          <p class="gh-help-text">Fine-grained PAT scope: <b>Contents: Read &amp; write</b> (plus <b>Administration: Read &amp; write</b> if you want EXIOMATE to create new repositories for you).</p>
        </form>`
      : "";

    if (authLost) {
      return `
        <div class="side-confirm-card gh-reconnect-box">
          <div class="side-confirm-top">
            <span class="side-confirm-icon">${icon("github", 18)}</span>
            <span class="chip chip-danger">Needs reconnect</span>
          </div>
          <strong>Your GitHub token for @${escapeHTML(meta.login)} expired or was cleared</strong>
          <p>We cleared the stored token after GitHub returned 401. Reconnect to browse your repositories and push commits.</p>
          <div class="gh-connect-actions">
            ${demo ? "" : `<button class="btn btn-primary btn-sm" type="button" data-gh-oauth ${busyMessage ? "disabled" : ""}>${icon("refresh", 14)} Reconnect GitHub</button>`}
            <button class="btn btn-soft btn-sm" type="button" data-gh-toggle-pat>${showPatBox ? "Hide token input" : "Paste new token"}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-gh-clear-meta>Forget @${escapeHTML(meta.login)}</button>
          </div>
          ${patMarkup}
        </div>`;
    }

    return `
      <div class="side-confirm-card gh-connect-box">
        <div class="side-confirm-top">
          <span class="side-confirm-icon">${icon("github", 18)}</span>
          <span class="chip">Browser-only token · Zero secrets in Firestore</span>
        </div>
        <span class="side-confirm-label">GitHub repositories &amp; profile sync</span>
        <strong>Connect GitHub to browse, create, edit, and push your repositories</strong>
        <p>Pick any existing repository, create new ones like <code>${escapeHTML(progressRepo)}</code>, and push your solutions or animated README whenever you want.</p>
        <div class="gh-connect-actions">
          ${
            demo
              ? `<button class="btn btn-primary btn-sm" type="button" data-gh-toggle-pat>${icon("github", 14)} Connect with Personal Access Token</button>`
              : `<button class="btn btn-primary btn-sm" type="button" data-gh-oauth ${busyMessage ? "disabled" : ""}>${icon("github", 14)} Connect GitHub</button>
                 <button class="btn btn-ghost btn-sm" type="button" data-gh-toggle-pat>${showPatBox ? "Hide token input" : "Use a token instead"}</button>`
          }
        </div>
        ${patMarkup}
      </div>`;
  }

  function renderCompactConnected({ login, avatarUrl, repoName, branch, lastSyncedLabel, pagesHref }) {
    return `
      <div class="gh-connected-shell">
        <div class="gh-identity-row">
          <div class="gh-user-pill">
            <span class="gh-avatar-wrap">
              ${icon("github", 18)}
              ${avatarUrl ? `<img class="gh-avatar avatar-img" src="${escapeHTML(avatarUrl)}" alt="" width="36" height="36" loading="lazy" decoding="async" referrerpolicy="no-referrer" />` : ""}
            </span>
            <div>
              <strong>@${escapeHTML(login)}</strong>
              <span>Profile repo: <a href="https://github.com/${encodeURIComponent(login)}/${encodeURIComponent(repoName || login)}" target="_blank" rel="noopener">${escapeHTML(login)}/${escapeHTML(repoName || login)}</a></span>
            </div>
          </div>
          <div class="gh-identity-actions">
            <a class="btn btn-soft btn-sm" href="github.html">Open GitHub workspace</a>
            <button class="btn btn-ghost btn-sm" type="button" data-gh-disconnect>Disconnect</button>
          </div>
        </div>
        <div class="gh-sync-bar">
          <div class="gh-sync-meta">
            <strong>Last synced: ${escapeHTML(lastSyncedLabel)}</strong>
            <span>Default branch: <code>${escapeHTML(branch)}</code>${pagesHref ? ` · Mirror URL saved` : ""}</span>
          </div>
          <button class="btn btn-primary btn-sm" type="button" data-gh-push-now ${busyMessage ? "disabled" : ""}>${icon("send", 14)} Push now</button>
        </div>
      </div>`;
  }

  function renderWorkbench({ login, avatarUrl, meta, repoName, ent, hasAutoPushPro, progressRepo, queue, publicHref, domainHref, isLocalOrigin, previewSection, svgDataUri }) {
    const activeRepo = findSelectedRepo(login);
    const activeRepoName = activeRepo?.name || repoName || login;
    const branch = activeRepo?.defaultBranch || meta.defaultBranch || "main";
    const lastSyncedLabel = meta.lastSyncedAt ? `${formatRelative(meta.lastSyncedAt)} (${formatDate(meta.lastSyncedAt)})` : "Not synced yet";
    const pagesHref = meta.pagesUrl || `https://${login.toLowerCase()}.github.io/${repoName || login}/`;
    const isProfileRepo = repoName && repoName.toLowerCase() === activeRepoName.toLowerCase();
    const activeCourseTrack = getTrack(courseTrackId) || currentTrack;
    const assignedCourseRepo = resolveProgressRepoName(profile, activeCourseTrack);
    const isCourseRepo = assignedCourseRepo.toLowerCase() === activeRepoName.toLowerCase();

    const filteredRepos = userRepos.filter((r) => {
      if (!repoSearch.trim()) return true;
      const q = repoSearch.trim().toLowerCase();
      return r.name.toLowerCase().includes(q) || String(r.description || "").toLowerCase().includes(q);
    });

    const trackMap = profile?.github?.progressRepoByTrack || profile?.github?.repoByTrack || {};
    const repoListHtml = loadingRepos && !userRepos.length
      ? `<div class="gh-repo-empty">Loading your GitHub repositories…</div>`
      : filteredRepos.length
      ? filteredRepos
          .map((repo) => {
            const isSelected = repo.name.toLowerCase() === activeRepoName.toLowerCase();
            const isProf = repoName && repo.name.toLowerCase() === repoName.toLowerCase();
            const mappedTracks = Object.entries(trackMap)
              .filter(([, mappedRepo]) => String(mappedRepo || "").toLowerCase() === repo.name.toLowerCase())
              .map(([tid]) => tid);
            return `
              <button class="gh-repo-item${isSelected ? " is-selected" : ""}" type="button" data-gh-select-repo="${escapeHTML(repo.name)}">
                <div class="gh-repo-item-top">
                  <strong>${escapeHTML(repo.name)}</strong>
                  <span class="chip">${repo.private ? "Private" : "Public"}</span>
                </div>
                ${repo.description ? `<p class="gh-repo-desc">${escapeHTML(repo.description)}</p>` : ""}
                <div class="gh-repo-item-meta">
                  ${isProf ? `<span class="chip chip-mint">Profile README</span>` : ""}
                  ${mappedTracks.map((tid) => `<span class="chip chip-gold">${escapeHTML(tid)}</span>`).join("")}
                  <small>${repo.updatedAt ? escapeHTML(formatRelative(repo.updatedAt)) : escapeHTML(repo.defaultBranch || "main")}</small>
                </div>
              </button>`;
          })
          .join("")
      : `<div class="gh-repo-empty">${userRepos.length ? "No repositories match that filter." : "No repositories found yet — create one with + Create repo."}</div>`;

    const readySolutions = collectReadyTrackSolutions(activeCourseTrack, getSolved());

    const endpointBadge = !profile.public
      ? '<span class="chip chip-danger">Private</span>'
      : endpointCheck?.ok === true
      ? `<span class="chip chip-mint">${escapeHTML(endpointCheck.badge || "Live · HTTP 200")}</span>`
      : endpointCheck?.ok === false
      ? `<span class="chip chip-danger">${escapeHTML(endpointCheck.badge || "Check failed")}</span>`
      : '<span class="chip chip-mint">Public · Active</span>';

    const mirrorBadge =
      meta.pagesStatus === "ready"
        ? '<span class="chip chip-mint">Mirror live</span>'
        : meta.pagesStatus === "building"
        ? '<span class="chip chip-gold">Mirror building</span>'
        : meta.pagesStatus === "needs_workflow_permission"
        ? '<span class="chip">Manual workflow</span>'
        : '<span class="chip">Optional</span>';

    const createBanner = pendingCreateRepo
      ? `<div class="side-confirm-card gh-create-box">
          <div class="side-confirm-top">
            <span class="side-confirm-icon">${icon("github", 18)}</span>
            <span class="chip chip-gold">@${escapeHTML(login)} · profile repo missing</span>
          </div>
          <strong>Create a public repo named ${escapeHTML(login)}?</strong>
          <p>GitHub shows this one specially at the top of your profile — or select any existing repository below.</p>
          <div class="gh-connect-actions">
            <button class="btn btn-primary btn-sm" type="button" data-gh-create-repo ${busyMessage ? "disabled" : ""}>${icon("plus", 14)} Create ${escapeHTML(login)}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-gh-dismiss-create-banner>Choose existing below</button>
          </div>
        </div>`
      : "";

    const createDrawerHtml = showCreateForm
      ? `<form class="gh-create-drawer" data-gh-create-form>
          <div class="gh-create-drawer-head">
            <strong>Create a new GitHub repository</strong>
            <button class="btn btn-ghost btn-sm" type="button" data-gh-toggle-create>Close</button>
          </div>
          <label class="field">
            <span>Repository name</span>
            <input class="input" type="text" data-gh-new-name maxlength="100" required value="${escapeHTML(newRepoForm.name)}" placeholder="e.g. ${escapeHTML(login)} or exiomate-python" />
            <div class="gh-quick-names">
              <button class="chip" type="button" data-gh-fill-name="${escapeHTML(login)}">${escapeHTML(login)} (Profile README)</button>
              <button class="chip" type="button" data-gh-fill-name="exiomate-${escapeHTML(courseTrackId)}">exiomate-${escapeHTML(courseTrackId)}</button>
            </div>
          </label>
          <label class="field">
            <span>Description (optional)</span>
            <input class="input" type="text" data-gh-new-desc maxlength="200" value="${escapeHTML(newRepoForm.description)}" placeholder="My EXIOMATE coding progress &amp; notes" />
          </label>
          <div class="gh-create-row-2">
            <label class="field">
              <span>Visibility</span>
              <select class="input" data-gh-new-private>
                <option value="public" ${!newRepoForm.isPrivate ? "selected" : ""}>Public (shows on graph by default)</option>
                <option value="private" ${newRepoForm.isPrivate ? "selected" : ""}>Private</option>
              </select>
            </label>
            <label class="field">
              <span>Use immediately as</span>
              <select class="input" data-gh-new-assign>
                <option value="profile" ${newRepoForm.assignAs === "profile" ? "selected" : ""}>Profile README repo</option>
                <option value="course" ${newRepoForm.assignAs === "course" ? "selected" : ""}>Course repo (${escapeHTML(activeCourseTrack?.title || "Python")})</option>
                <option value="custom" ${newRepoForm.assignAs === "custom" ? "selected" : ""}>Just create repo</option>
              </select>
            </label>
          </div>
          <div class="gh-connect-actions">
            <button class="btn btn-primary btn-sm" type="submit" ${busyMessage ? "disabled" : ""}>${icon("plus", 14)} Create repository</button>
            <button class="btn btn-ghost btn-sm" type="button" data-gh-toggle-create>Cancel</button>
          </div>
        </form>`
      : "";

    let editorBodyHtml = "";
    if (activeEditorTab === "readme") {
      editorBodyHtml = `
        <div class="gh-editor-tab-body">
          <div class="gh-editor-callout">
            <p>Edit the intro above your stats block for <code>${escapeHTML(login)}/${escapeHTML(activeRepoName)}</code>. Everything inside <code>&lt;!-- ALGOVERSE:START/END --&gt;</code> updates automatically when you click Push.</p>
          </div>
          <label class="field">
            <span>Your README intro &amp; notes (Markdown)</span>
            <textarea class="input gh-code-textarea" rows="5" data-gh-readme-outside ${inspectingRepo ? "disabled" : ""} placeholder="# Hi! Here is my coding journey...">${escapeHTML(readmeDraftIntro)}</textarea>
          </label>
          <div class="gh-push-action-bar">
            <div class="gh-sync-meta">
              <strong>Last synced: ${escapeHTML(lastSyncedLabel)}</strong>
              <span>Commits <code>README.md</code>, <code>algoverse-stats.svg</code>, and <code>algoverse-data.json</code> on demand.</span>
            </div>
            <button class="btn btn-primary" type="button" data-gh-push-now ${busyMessage ? "disabled" : ""}>
              ${icon("send", 15)} Push to ${escapeHTML(activeRepoName)}
            </button>
          </div>
          <details class="gh-preview-accordion">
            <summary>Preview generated EXIOMATE heatmap &amp; README block</summary>
            <div class="gh-preview-box">
              ${svgDataUri ? `<img class="gh-svg-preview" src="${svgDataUri}" alt="Animated EXIOMATE GitHub activity SVG preview" />` : ""}
              <pre class="gh-readme-preview">${escapeHTML(previewSection)}</pre>
            </div>
          </details>
        </div>`;
    } else if (activeEditorTab === "course") {
      const tracks = getPublicTracks();
      editorBodyHtml = `
        <div class="gh-editor-tab-body">
          <div class="gh-course-picker">
            <label class="field">
              <span>Course track to push</span>
              <select class="input" data-gh-course-track>
                ${tracks
                  .map(
                    (t) => `<option value="${escapeHTML(t.id)}" ${t.id === activeCourseTrack?.id ? "selected" : ""}>${escapeHTML(t.title)} (current repo: ${escapeHTML(resolveProgressRepoName(profile, t))})</option>`
                  )
                  .join("")}
              </select>
            </label>
          </div>
          <div class="gh-solutions-summary">
            <strong>${readySolutions.length} solved file${readySolutions.length === 1 ? "" : "s"} ready locally in ${escapeHTML(activeCourseTrack?.title || "Python Mastery")}</strong>
            ${
              readySolutions.length
                ? `<div class="gh-solutions-chips">${readySolutions
                    .slice(0, 8)
                    .map((s) => `<code>${escapeHTML(s.path)}</code>`)
                    .join("")}${readySolutions.length > 8 ? `<span>+${readySolutions.length - 8} more</span>` : ""}</div>`
                : `<p class="gh-help-text">Solve challenges in Practice first so real code drafts are stored and ready to push.</p>`
            }
          </div>
          <div class="gh-push-action-bar">
            <div class="gh-sync-meta">
              <strong>Target repo: ${escapeHTML(login)}/${escapeHTML(activeRepoName)}</strong>
              <span>Clicking Push commits all solved ${escapeHTML(activeCourseTrack?.title || "")} files right now.</span>
            </div>
            <button class="btn btn-primary" type="button" data-gh-push-track ${busyMessage ? "disabled" : ""}>
              ${icon("send", 15)} Push ${readySolutions.length} solution${readySolutions.length === 1 ? "" : "s"} to ${escapeHTML(activeRepoName)}
            </button>
          </div>
        </div>`;
    } else {
      const rootFileChips = repoFiles
        .filter((f) => f.type === "file")
        .slice(0, 10)
        .map(
          (f) =>
            `<button class="chip${f.path === customFilePath ? " is-selected" : ""}" type="button" data-gh-pick-file="${escapeHTML(f.path)}">${escapeHTML(f.name)}</button>`
        )
        .join("");
      editorBodyHtml = `
        <div class="gh-editor-tab-body">
          ${rootFileChips ? `<div class="gh-file-chips"><small>Repo files:</small>${rootFileChips}</div>` : ""}
          <div class="gh-file-path-row">
            <input class="input" type="text" data-gh-file-path value="${escapeHTML(customFilePath)}" placeholder="README.md or path/to/file.md" />
            <button class="btn btn-soft btn-sm" type="button" data-gh-load-file ${loadingCustomFile ? "disabled" : ""}>Load</button>
          </div>
          <label class="field">
            <span>File contents (${escapeHTML(customFilePath || "README.md")})</span>
            <textarea class="input gh-code-textarea" rows="8" data-gh-file-content ${loadingCustomFile ? "disabled" : ""}>${escapeHTML(customFileContent)}</textarea>
          </label>
          <label class="field">
            <span>Commit message</span>
            <input class="input" type="text" data-gh-file-message value="${escapeHTML(customFileMessage)}" />
          </label>
          <div class="gh-push-action-bar">
            <div class="gh-sync-meta">
              <strong>Editing ${escapeHTML(login)}/${escapeHTML(activeRepoName)}</strong>
              <span>Commits straight to <code>${escapeHTML(branch)}</code> whenever you click Push.</span>
            </div>
            <button class="btn btn-primary" type="button" data-gh-push-file ${busyMessage ? "disabled" : ""}>
              ${icon("send", 15)} Push file to ${escapeHTML(activeRepoName)}
            </button>
          </div>
        </div>`;
    }

    return `
      <div class="gh-account-strip settings-card">
        <div class="gh-user-pill">
          <span class="gh-avatar-wrap">
            ${icon("github", 18)}
            ${avatarUrl ? `<img class="gh-avatar avatar-img" src="${escapeHTML(avatarUrl)}" alt="" width="36" height="36" loading="lazy" decoding="async" referrerpolicy="no-referrer" />` : ""}
          </span>
          <div>
            <strong>@${escapeHTML(login)}</strong>
            <span>Profile repo: <a href="https://github.com/${encodeURIComponent(login)}/${encodeURIComponent(repoName || login)}" target="_blank" rel="noopener">${escapeHTML(login)}/${escapeHTML(repoName || "not set")}</a> · Course repo: <code>${escapeHTML(progressRepo)}</code></span>
          </div>
        </div>
        <div class="gh-identity-actions">
          <button class="btn btn-ghost btn-sm" type="button" data-gh-refresh-repos ${loadingRepos ? "disabled" : ""}>${icon("refresh", 13)} Refresh repos</button>
          <button class="btn btn-ghost btn-sm" type="button" data-gh-disconnect>Disconnect</button>
        </div>
      </div>

      ${createBanner}

      <div class="gh-workbench-grid">
        <section class="settings-card gh-repos-panel">
          <div class="gh-panel-head">
            <div>
              <h2>Your repositories <span class="chip">${userRepos.length}</span></h2>
              <p>Select any repo to edit its files or set it as a push target.</p>
            </div>
            <button class="btn btn-primary btn-sm" type="button" data-gh-toggle-create>${icon("plus", 14)} ${showCreateForm ? "Close" : "Create repo"}</button>
          </div>
          ${createDrawerHtml}
          <div class="gh-search-row">
            <input class="input" type="search" data-gh-repo-search value="${escapeHTML(repoSearch)}" placeholder="Search repositories…" />
          </div>
          <div class="gh-repo-list" role="listbox" aria-label="GitHub repositories">
            ${repoListHtml}
          </div>
        </section>

        <section class="settings-card gh-editor-panel">
          <div class="gh-editor-header">
            <div class="gh-editor-title">
              <div class="gh-editor-title-row">
                <h2>${escapeHTML(login)}/${escapeHTML(activeRepoName)}</h2>
                <span class="chip">${activeRepo?.private ? "Private" : "Public"}</span>
                <span class="chip">${escapeHTML(branch)}</span>
              </div>
              <a class="btn-link" href="${escapeHTML(activeRepo?.htmlUrl || `https://github.com/${login}/${activeRepoName}`)}" target="_blank" rel="noopener">Open repository on GitHub ${icon("external", 12)}</a>
            </div>
            <div class="gh-role-pills">
              <button class="btn btn-sm ${isProfileRepo ? "btn-soft" : "btn-ghost"}" type="button" data-gh-assign-profile="${escapeHTML(activeRepoName)}">
                ${isProfileRepo ? `${icon("check", 13)} Active Profile Repo` : "Use as Profile Repo"}
              </button>
              <button class="btn btn-sm ${isCourseRepo ? "btn-soft" : "btn-ghost"}" type="button" data-gh-assign-track="${escapeHTML(activeRepoName)}">
                ${isCourseRepo ? `${icon("check", 13)} Active ${escapeHTML(activeCourseTrack?.id || "course")} Repo` : `Use for ${escapeHTML(activeCourseTrack?.title || "course")}`}
              </button>
            </div>
          </div>

          <div class="gh-editor-tabs" role="tablist">
            <button class="gh-tab-btn${activeEditorTab === "readme" ? " is-active" : ""}" type="button" role="tab" aria-selected="${activeEditorTab === "readme"}" data-gh-tab="readme">Profile README &amp; SVG</button>
            <button class="gh-tab-btn${activeEditorTab === "course" ? " is-active" : ""}" type="button" role="tab" aria-selected="${activeEditorTab === "course"}" data-gh-tab="course">Course files (${readySolutions.length})</button>
            <button class="gh-tab-btn${activeEditorTab === "files" ? " is-active" : ""}" type="button" role="tab" aria-selected="${activeEditorTab === "files"}" data-gh-tab="files">Edit any file</button>
          </div>

          ${editorBodyHtml}
        </section>
      </div>

      <section class="settings-card gh-settings-strip">
        <div class="settings-row">
          <div class="settings-row-copy">
            <strong>Auto-push solves &amp; profile ${hasAutoPushPro ? (ent.label === "TEST" ? '<span class="chip chip-gold">TEST PRO</span>' : '<span class="chip chip-mint">PRO</span>') : '<span class="chip chip-gold">Pro</span>'}</strong>
            <span>When enabled, solved problems push to <code>${escapeHTML(progressRepo)}</code> and refresh your animated profile README automatically.</span>
          </div>
          <div class="settings-row-control">
            <label class="toggle">
              <input type="checkbox" data-gh-autopush ${meta.autoPush && hasAutoPushPro ? "checked" : ""} aria-label="Auto-push to GitHub" />
              <span></span>
            </label>
          </div>
        </div>

        <div class="settings-row">
          <div class="settings-row-copy">
            <strong>Include private repo permission on OAuth</strong>
            <span>Off keeps GitHub sign-in scoped to public repositories only. Private commits count on your graph only when GitHub’s private contributions setting is on.</span>
          </div>
          <div class="settings-row-control">
            <label class="toggle">
              <input type="checkbox" data-gh-private ${meta.privateRepos ? "checked" : ""} aria-label="Allow private track repos" />
              <span></span>
            </label>
          </div>
        </div>

        <div class="settings-row gh-endpoint-row">
          <div class="settings-row-copy">
            <strong>Public profile page ${endpointBadge}</strong>
            <span>Your domain endpoint: <a class="gh-endpoint-code" href="${escapeHTML(publicHref)}" target="_blank" rel="noopener"><code>${escapeHTML(publicHref)}</code></a>${isLocalOrigin ? `<br /><small class="gh-endpoint-domain">Custom domain URL: <code>${escapeHTML(domainHref)}</code></small>` : ""}</span>
            ${endpointCheck ? `<small class="gh-endpoint-status ${endpointCheck.ok ? "is-ok" : "is-fail"}">${escapeHTML(endpointCheck.message)} (${escapeHTML(formatRelative(endpointCheck.checkedAt))})</small>` : ""}
          </div>
          <div class="settings-row-control gh-pages-controls">
            <a class="btn btn-soft btn-sm" href="${escapeHTML(publicHref)}" target="_blank" rel="noopener">View my public page ${icon("external", 12)}</a>
            <button class="btn btn-ghost btn-sm" type="button" data-gh-copy-public>${icon("copy", 13)} Copy URL</button>
            <button class="btn btn-ghost btn-sm" type="button" data-gh-check-public ${busyMessage ? "disabled" : ""}>Check endpoint</button>
          </div>
        </div>

        <div class="settings-row gh-mirror-row">
          <div class="settings-row-copy">
            <strong>GitHub Pages mirror ${mirrorBadge}</strong>
            <span>Optional static HTML mirror built on <code>gh-pages</code> from <code>algoverse-data.json</code>.</span>
          </div>
          <div class="settings-row-control gh-pages-controls">
            ${meta.pagesStatus === "ready" ? `<a class="btn btn-ghost btn-sm" href="${escapeHTML(pagesHref)}" target="_blank" rel="noopener">Open gh-pages ${icon("external", 12)}</a>` : ""}
            <button class="btn btn-ghost btn-sm" type="button" data-gh-check-pages ${busyMessage ? "disabled" : ""}>Check gh-pages</button>
          </div>
        </div>

        ${
          queue.length
            ? `<div class="gh-queue-bar">
                <span>${queue.length} queued GitHub push${queue.length === 1 ? "" : "es"} waiting to retry.</span>
                <button class="btn btn-soft btn-sm" type="button" data-gh-retry-queue>Retry now</button>
              </div>`
            : ""
        }
      </section>
    `;
  }

  function render() {
    profile = getProfile() || profile || {};
    const auth = readGitHubAuth();
    const meta = profile?.github || {};
    const login = auth?.login || meta.login || "";
    const avatarUrl = auth?.avatarUrl || meta.avatarUrl || "";
    const hasToken = Boolean(auth?.token);
    const authLost = Boolean(meta.login && !hasToken);
    const repoName = meta.profileRepo || "";
    const branch = meta.defaultBranch || "main";
    const queue = readGitHubQueue({ uid: profile?.uid || "" });
    const ent = getEntitlementSync();
    const hasAutoPushPro = canFeature("autoPush", ent);
    const progressRepo = resolveProgressRepoName(profile, getTrack(courseTrackId) || currentTrack);
    const trackNames = trackTitleList(profile, currentTrack);
    const publicHref = publicProfileLink(profile, { siteOrigin: window.location.origin });
    const domainHref = canonicalPublicProfileLink(profile);
    const isLocalOrigin = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(window.location.origin);

    if (hasToken && login && !compact && reposLoadedFor !== login && !loadingRepos) {
      queueMicrotask(() => loadRepositories({ force: false }));
    }

    const previewSection = login
      ? buildProfileSection({
          displayName: profile.displayName || login,
          username: profile.username || login,
          uid: profile.uid || "",
          login,
          repo: selectedRepoName || repoName || login,
          branch,
          tracks: trackNames,
          currentStreak: profile.currentStreak || 0,
          totalSolved: profile.totalSolved || 0,
          activeTrackTitle: currentTrack?.title || "Python Mastery",
          publicProfileUrl: publicHref,
          siteOrigin: window.location.origin,
        })
      : "";

    const previewSvgMarkup = login
      ? renderProfileStatsSvg({
          displayName: profile.displayName || login,
          username: profile.username || login,
          login,
          heatmap: profile.heatmap || {},
          currentStreak: profile.currentStreak || 0,
          totalSolved: profile.totalSolved || 0,
          activeTrackTitle: currentTrack?.title || "Python Mastery",
        })
      : "";
    const svgDataUri = previewSvgMarkup ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(previewSvgMarkup)}` : "";

    let bodyHtml = "";
    if (!hasToken && !authLost) {
      bodyHtml = renderConnectState(false, meta);
    } else if (authLost) {
      bodyHtml = renderConnectState(true, meta);
    } else if (compact) {
      const lastSyncedLabel = meta.lastSyncedAt ? `${formatRelative(meta.lastSyncedAt)} (${formatDate(meta.lastSyncedAt)})` : "Not synced yet";
      bodyHtml = renderCompactConnected({
        login,
        avatarUrl,
        repoName,
        branch,
        lastSyncedLabel,
        pagesHref: meta.pagesStatus === "ready" ? meta.pagesUrl || "" : "",
      });
    } else {
      bodyHtml = renderWorkbench({
        login,
        avatarUrl,
        meta,
        repoName,
        ent,
        hasAutoPushPro,
        progressRepo,
        queue,
        publicHref,
        domainHref,
        isLocalOrigin,
        previewSection,
        svgDataUri,
      });
    }

    container.innerHTML = `
      ${busyMessage ? `<div class="gh-busy-banner">${icon("clock", 14)}<span>${escapeHTML(busyMessage)}</span></div>` : ""}
      ${bodyHtml}
    `;
    wireAvatarFallbacks(container);

    // Wire auth & repository events
    container.querySelector("[data-gh-oauth]")?.addEventListener("click", handleOAuthConnect);
    container.querySelector("[data-gh-toggle-pat]")?.addEventListener("click", () => {
      showPatBox = !showPatBox;
      render();
    });
    container.querySelector("[data-gh-pat-form]")?.addEventListener("submit", (event) => {
      event.preventDefault();
      handleTokenConnect(container.querySelector("[data-gh-pat-input]")?.value || "");
    });
    container.querySelector("[data-gh-disconnect]")?.addEventListener("click", () => {
      disconnectGitHub();
      pendingCreateRepo = false;
      userRepos = [];
      reposLoadedFor = "";
      selectedRepoName = "";
      toast("GitHub disconnected from this browser.", "info");
      render();
    });
    container.querySelector("[data-gh-clear-meta]")?.addEventListener("click", async () => {
      disconnectGitHub();
      userRepos = [];
      reposLoadedFor = "";
      selectedRepoName = "";
      profile = await saveProfile({ github: null });
      if (typeof onProfileUpdated === "function") onProfileUpdated(profile);
      render();
    });
    container.querySelector("[data-gh-create-repo]")?.addEventListener("click", () => handleCreateProfileRepo(login));
    container.querySelector("[data-gh-dismiss-create-banner]")?.addEventListener("click", () => {
      pendingCreateRepo = false;
      render();
    });
    container.querySelector("[data-gh-refresh-repos]")?.addEventListener("click", () => loadRepositories({ force: true }));
    container.querySelector("[data-gh-toggle-create]")?.addEventListener("click", () => {
      showCreateForm = !showCreateForm;
      render();
    });
    container.querySelectorAll("[data-gh-toggle-create]").forEach((btn, idx) => {
      if (idx > 0) {
        btn.addEventListener("click", () => {
          showCreateForm = false;
          render();
        });
      }
    });
    container.querySelectorAll("[data-gh-fill-name]").forEach((chip) => {
      chip.addEventListener("click", () => {
        newRepoForm.name = chip.getAttribute("data-gh-fill-name") || "";
        const inp = container.querySelector("[data-gh-new-name]");
        if (inp) inp.value = newRepoForm.name;
      });
    });
    container.querySelector("[data-gh-new-name]")?.addEventListener("input", (e) => {
      newRepoForm.name = e.target.value;
    });
    container.querySelector("[data-gh-new-desc]")?.addEventListener("input", (e) => {
      newRepoForm.description = e.target.value;
    });
    container.querySelector("[data-gh-new-private]")?.addEventListener("change", (e) => {
      newRepoForm.isPrivate = e.target.value === "private";
    });
    container.querySelector("[data-gh-new-assign]")?.addEventListener("change", (e) => {
      newRepoForm.assignAs = e.target.value;
    });
    container.querySelector("[data-gh-create-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      handleCreateCustomRepo();
    });

    container.querySelector("[data-gh-repo-search]")?.addEventListener("input", (e) => {
      const pos = e.target.selectionStart;
      repoSearch = e.target.value || "";
      render();
      const nextInput = container.querySelector("[data-gh-repo-search]");
      if (nextInput) {
        nextInput.focus();
        if (typeof pos === "number") nextInput.setSelectionRange(pos, pos);
      }
    });
    container.querySelectorAll("[data-gh-select-repo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = btn.getAttribute("data-gh-select-repo") || "";
        if (!picked) return;
        selectedRepoName = picked;
        customFilePath = "README.md";
        customFileContent = "";
        render();
        void inspectRepo(picked, { force: true });
      });
    });
    container.querySelector("[data-gh-assign-profile]")?.addEventListener("click", async (e) => {
      const target = e.currentTarget.getAttribute("data-gh-assign-profile") || "";
      if (!target) return;
      const obj = findSelectedRepo(login);
      await saveGithubMeta({ profileRepo: target, defaultBranch: obj?.defaultBranch || "main" });
      toast(`Profile README repo set to ${login}/${target}.`, "success");
      render();
    });
    container.querySelector("[data-gh-assign-track]")?.addEventListener("click", async (e) => {
      const target = e.currentTarget.getAttribute("data-gh-assign-track") || "";
      const track = getTrack(courseTrackId) || currentTrack;
      if (!target || !track) return;
      const nextMap = { ...(profile?.github?.progressRepoByTrack || profile?.github?.repoByTrack || {}), [track.id]: target };
      await saveGithubMeta({ progressRepoByTrack: nextMap, repoByTrack: nextMap });
      toast(`${track.title} solutions will push to ${login}/${target}.`, "success");
      render();
    });
    container.querySelectorAll("[data-gh-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeEditorTab = btn.getAttribute("data-gh-tab") || "readme";
        render();
      });
    });
    container.querySelector("[data-gh-readme-outside]")?.addEventListener("input", (e) => {
      readmeDraftIntro = e.target.value;
    });
    container.querySelector("[data-gh-course-track]")?.addEventListener("change", (e) => {
      courseTrackId = e.target.value || "python";
      render();
    });
    container.querySelectorAll("[data-gh-pick-file]").forEach((chip) => {
      chip.addEventListener("click", () => {
        loadSpecificFile(chip.getAttribute("data-gh-pick-file") || "README.md");
      });
    });
    container.querySelector("[data-gh-file-path]")?.addEventListener("input", (e) => {
      customFilePath = e.target.value;
    });
    container.querySelector("[data-gh-load-file]")?.addEventListener("click", () => {
      loadSpecificFile(container.querySelector("[data-gh-file-path]")?.value || customFilePath);
    });
    container.querySelector("[data-gh-file-content]")?.addEventListener("input", (e) => {
      customFileContent = e.target.value;
    });
    container.querySelector("[data-gh-file-message]")?.addEventListener("input", (e) => {
      customFileMessage = e.target.value;
    });

    container.querySelector("[data-gh-push-now]")?.addEventListener("click", () => handlePushProfileNow());
    container.querySelector("[data-gh-push-track]")?.addEventListener("click", () => handlePushTrackSolutions());
    container.querySelector("[data-gh-push-file]")?.addEventListener("click", handlePushCustomFile);

    container.querySelector("[data-gh-autopush]")?.addEventListener("change", async (event) => {
      const checked = Boolean(event.target.checked);
      if (checked && !canFeature("autoPush")) {
        event.target.checked = false;
        requirePremium("autoPush", {
          onUnlocked: async () => {
            await saveGithubMeta({ autoPush: true });
            toast("Auto-push enabled.", "success");
            render();
          },
        });
        return;
      }
      await saveGithubMeta({ autoPush: checked });
      toast(checked ? "Auto-push enabled." : "Auto-push paused.", "success");
      render();
    });
    container.querySelector("[data-gh-private]")?.addEventListener("change", async (event) => {
      const checked = Boolean(event.target.checked);
      await saveGithubMeta({ privateRepos: checked });
      toast(
        checked
          ? "Reconnect GitHub when ready so private repo permission (repo) applies."
          : "OAuth kept to public repositories.",
        "info",
        3200
      );
      render();
    });
    container.querySelector("[data-gh-copy-public]")?.addEventListener("click", async () => {
      const ok = await copyText(publicHref);
      toast(ok ? `Copied ${publicHref}` : "Could not copy URL.", ok ? "success" : "error");
    });
    container.querySelector("[data-gh-check-public]")?.addEventListener("click", handleCheckPublicEndpoint);
    container.querySelector("[data-gh-check-pages]")?.addEventListener("click", async () => {
      const targetRepo = profile?.github?.profileRepo || selectedRepoName || login;
      const status = await checkPagesStatus(login, targetRepo).catch(() => null);
      if (!status) {
        toast("Could not check GitHub Pages mirror yet.", "warn");
        return;
      }
      const nextStatus =
        status.workflowConclusion === "success" || status.pagesStatus === "built"
          ? "ready"
          : status.pagesEnabled
          ? status.pagesStatus || "building"
          : "not_deployed";
      await saveGithubMeta({ pagesUrl: nextStatus === "ready" ? status.pagesUrl : "", pagesStatus: nextStatus });
      toast(
        nextStatus === "ready"
          ? `GitHub Pages mirror is live at ${status.pagesUrl}`
          : nextStatus === "not_deployed"
          ? "GitHub Pages mirror is not deployed yet on GitHub (your EXIOMATE domain endpoint still works)."
          : `GitHub Pages mirror status: ${nextStatus}`,
        nextStatus === "ready" ? "success" : "info",
        4200
      );
      render();
    });
    container.querySelector("[data-gh-retry-queue]")?.addEventListener("click", async () => {
      const res = await flushGitHubRetryQueue({ uid: profile?.uid || "", profile, solved: getSolved() });
      toast(
        res.authLost
          ? "Token expired — please reconnect GitHub."
          : res.flushed
          ? `Retried ${res.flushed} queued GitHub push${res.flushed === 1 ? "" : "es"}.`
          : "Nothing could be pushed yet.",
        res.authLost ? "error" : res.flushed ? "success" : "warn"
      );
      render();
    });
  }

  render();
  return { refresh: render };
}
