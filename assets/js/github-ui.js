import { getTrack } from "../../data/catalog.js";
import { ensurePublicUsername, getProfile, getPublicProfile, getSolved, saveProfile } from "../../firebase/firestore.js?v=20261211d";
import { can as canFeature, getEntitlementSync, requirePremium } from "../../firebase/premium.js?v=20261211d";
import {
  GitHubApiError,
  readGitHubAuth,
  readGitHubQueue,
  readLastGitHubUpdate,
  recordLastGitHubUpdate,
} from "../../github/api.js?v=20261211d";
import {
  checkPagesStatus,
  connectGitHubOAuth,
  connectGitHubWithToken,
  createProfileRepo,
  detectProfileRepo,
  disconnectGitHub,
} from "../../github/connect.js?v=20261211d";
import { buildProfileSection, canonicalPublicProfileLink, publicProfileLink } from "../../github/profile-readme.js?v=20261211d";
import { renderProfileStatsSvg } from "../../github/render-profile-svg.js?v=20261211d";
import {
  flushGitHubRetryQueue,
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
  const titles = ids
    .map((id) => getTrack(id)?.title || id)
    .filter(Boolean);
  return [...new Set(titles)];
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
  let editingRepo = false;
  let busyMessage = "";
  let endpointCheck = null;

  const currentTrack = activeTrack();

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

  async function runDetect(login, authToken) {
    busyMessage = `Checking ${login} repositories…`;
    render();
    try {
      const detected = await detectProfileRepo(login, { token: authToken });
      if (detected.exists) {
        pendingCreateRepo = false;
        const upd = recordLastGitHubUpdate(
          {
            kind: "repo",
            title: `Connected ${detected.owner}/${detected.repoName}`,
            repo: `${detected.owner}/${detected.repoName}`,
            path: "README.md",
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
      await saveGithubMeta({
        login: auth.login,
        avatarUrl: auth.avatarUrl,
      });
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
      await saveGithubMeta({
        login: auth.login,
        avatarUrl: auth.avatarUrl,
      });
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
      toast(`Created ${login}/${created.repoName}. Ready to push!`, "success");
    } catch (err) {
      toast(err?.message || "Could not create repository.", "error", 4200);
    } finally {
      busyMessage = "";
      render();
    }
  }

  async function handlePushProfileNow() {
    const auth = readGitHubAuth();
    const login = profile?.github?.login || auth?.login || "";
    const repo = profile?.github?.profileRepo || login;
    if (!auth?.token || !login) {
      toast("Connect GitHub first.", "warn");
      render();
      return;
    }
    busyMessage = "Pushing animated SVG & README…";
    render();
    try {
      const res = await syncProfileToGitHub({
        profile,
        solved: getSolved(),
        trackTitles: trackTitleList(profile, currentTrack),
        activeTrackTitle: currentTrack?.title || "Python Mastery",
        siteOrigin: window.location.origin,
        token: auth.token,
        owner: login,
        repoName: repo,
        defaultBranch: profile?.github?.defaultBranch || "main",
        setupPages: true,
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
            ? "README & SVG pushed! (Grant workflow scope if you want auto-deployed GitHub Pages.)"
            : res.skippedAll
            ? "Profile README is already up to date."
            : "Profile README, SVG & static portfolio pushed!",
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
    const progressRepo = resolveProgressRepoName(profile, currentTrack);
    const trackNames = trackTitleList(profile, currentTrack);
    const publicHref = publicProfileLink(profile, { siteOrigin: window.location.origin });
    const domainHref = canonicalPublicProfileLink(profile);
    const isLocalOrigin = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(window.location.origin);

    const previewSection = login
      ? buildProfileSection({
          displayName: profile.displayName || login,
          username: profile.username || login,
          uid: profile.uid || "",
          login,
          repo: repoName || login,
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

    const patMarkup = showPatBox
      ? `<form class="gh-pat-form" data-gh-pat-form>
          <label class="field">
            <span>Personal Access Token (fallback · stored in localStorage only)</span>
            <div class="gh-pat-row">
              <input class="input" type="password" data-gh-pat-input autocomplete="off" placeholder="github_pat_... or ghp_..." />
              <button class="btn btn-soft btn-sm" type="submit" ${busyMessage ? "disabled" : ""}>Save token</button>
            </div>
          </label>
          <p class="gh-help-text">Fine-grained PAT scope: <b>Contents: Read &amp; write</b> (plus <b>Workflows &amp; Pages: Read &amp; write</b> for automatic GitHub Pages). Tokens never leave this browser.</p>
        </form>`
      : "";

    let bodyHtml = "";

    if (!hasToken && !authLost) {
      bodyHtml = `
        <div class="side-confirm-card gh-connect-box">
          <div class="side-confirm-top">
            <span class="side-confirm-icon">${icon("github", 18)}</span>
            <span class="chip">Optional · Zero secrets in Firestore</span>
          </div>
          <span class="side-confirm-label">GitHub profile &amp; course sync</span>
          <strong>Show daily practice and an animated heatmap on GitHub</strong>
          <p>One tap links GitHub to detect your profile README repo and keep <code>${escapeHTML(progressRepo)}</code> updated with real solved code.</p>
          <div class="gh-connect-actions">
            ${
              demo
                ? `<button class="btn btn-primary btn-sm" type="button" data-gh-toggle-pat>${icon("github", 14)} Connect with Personal Access Token</button>`
                : `<button class="btn btn-primary btn-sm" type="button" data-gh-oauth ${busyMessage ? "disabled" : ""}>${icon("github", 14)} Connect GitHub</button>
                   <button class="btn btn-ghost btn-sm" type="button" data-gh-toggle-pat>${showPatBox ? "Hide token fallback" : "Use a token instead"}</button>`
            }
          </div>
          ${patMarkup}
        </div>`;
    } else if (authLost) {
      bodyHtml = `
        <div class="side-confirm-card gh-reconnect-box">
          <div class="side-confirm-top">
            <span class="side-confirm-icon">${icon("github", 18)}</span>
            <span class="chip chip-danger">Needs reconnect</span>
          </div>
          <strong>Your GitHub token for @${escapeHTML(meta.login)} expired or was cleared</strong>
          <p>We cleared the stored token after GitHub returned 401. Reconnect to push pending commits and keep your profile stats fresh.</p>
          <div class="gh-connect-actions">
            ${
              demo
                ? ""
                : `<button class="btn btn-primary btn-sm" type="button" data-gh-oauth ${busyMessage ? "disabled" : ""}>${icon("refresh", 14)} Reconnect GitHub</button>`
            }
            <button class="btn btn-soft btn-sm" type="button" data-gh-toggle-pat>${showPatBox ? "Hide token input" : "Paste new token"}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-gh-clear-meta>Forget @${escapeHTML(meta.login)}</button>
          </div>
          ${patMarkup}
        </div>`;
    } else if (pendingCreateRepo || (!repoName && login)) {
      bodyHtml = `
        <div class="side-confirm-card gh-create-box">
          <div class="side-confirm-top">
            <span class="side-confirm-icon">${icon("github", 18)}</span>
            <span class="chip chip-gold">@${escapeHTML(login)} connected</span>
          </div>
          <span class="side-confirm-label">Profile README repository</span>
          <strong>Create a public repo named ${escapeHTML(login)}?</strong>
          <p>GitHub shows this one specially at the top of your profile.</p>
          <div class="gh-connect-actions">
            <button class="btn btn-primary btn-sm" type="button" data-gh-create-repo ${busyMessage ? "disabled" : ""}>${icon("plus", 14)} Create</button>
            <button class="btn btn-soft btn-sm" type="button" data-gh-redetect ${busyMessage ? "disabled" : ""}>Re-check repos</button>
            <button class="btn btn-ghost btn-sm" type="button" data-gh-disconnect>Disconnect</button>
          </div>
          <form class="gh-alt-repo-form" data-gh-alt-repo>
            <label class="field">
              <span>Or use an existing repo name instead</span>
              <div class="gh-pat-row">
                <input class="input" type="text" data-gh-alt-input value="${escapeHTML(login)}" placeholder="repo-name" />
                <button class="btn btn-ghost btn-sm" type="submit">Use repo</button>
              </div>
            </label>
          </form>
        </div>`;
    } else {
      const lastSyncedLabel = meta.lastSyncedAt
        ? `${formatRelative(meta.lastSyncedAt)} (${formatDate(meta.lastSyncedAt)})`
        : "Not synced yet";
      const pagesHref = meta.pagesUrl || `https://${login.toLowerCase()}.github.io/${repoName}/`;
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

      bodyHtml = `
        <div class="gh-connected-shell">
          <div class="gh-identity-row">
            <div class="gh-user-pill">
              <span class="gh-avatar-wrap">
                ${icon("github", 18)}
                ${
                  avatarUrl
                    ? `<img class="gh-avatar avatar-img" src="${escapeHTML(avatarUrl)}" alt="" width="36" height="36" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
                    : ""
                }
              </span>
              <div>
                <strong>@${escapeHTML(login)}</strong>
                <span>Profile repo: <a href="https://github.com/${encodeURIComponent(login)}/${encodeURIComponent(repoName)}" target="_blank" rel="noopener">${escapeHTML(login)}/${escapeHTML(repoName)}</a></span>
              </div>
            </div>
            <div class="gh-identity-actions">
              <button class="btn btn-ghost btn-sm" type="button" data-gh-edit-repo>${editingRepo ? "Cancel" : "Change repo"}</button>
              <button class="btn btn-ghost btn-sm" type="button" data-gh-disconnect>Disconnect</button>
            </div>
          </div>

          ${
            editingRepo
              ? `<form class="gh-alt-repo-form" data-gh-save-repo>
                  <label class="field">
                    <span>Target profile repository name</span>
                    <div class="gh-pat-row">
                      <input class="input" type="text" data-gh-repo-input value="${escapeHTML(repoName)}" />
                      <button class="btn btn-primary btn-sm" type="submit">Save</button>
                    </div>
                  </label>
                </form>`
              : ""
          }

          <div class="settings-row">
            <div class="settings-row-copy">
              <strong>Auto-push solves &amp; profile ${hasAutoPushPro ? (ent.label === "TEST" ? '<span class="chip chip-gold">TEST PRO</span>' : '<span class="chip chip-mint">PRO</span>') : '<span class="chip chip-gold">Pro</span>'}</strong>
              <span>Commits solved code into <code>${escapeHTML(progressRepo)}</code> and refreshes your README/SVG at most once every 3 minutes during bursts.</span>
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
              <strong>Allow private track repos on OAuth</strong>
              <span>Off keeps GitHub OAuth scoped to <code>public_repo</code> only. Private commits appear on your graph only if GitHub’s private contributions toggle is enabled.</span>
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
              <span>Shareable endpoint on your domain: <a class="gh-endpoint-code" href="${escapeHTML(publicHref)}" target="_blank" rel="noopener"><code>${escapeHTML(publicHref)}</code></a>${isLocalOrigin ? `<br /><small class="gh-endpoint-domain">Custom domain URL: <code>${escapeHTML(domainHref)}</code></small>` : ""}</span>
              ${
                endpointCheck
                  ? `<small class="gh-endpoint-status ${endpointCheck.ok ? "is-ok" : "is-fail"}">${escapeHTML(endpointCheck.message)} (${escapeHTML(formatRelative(endpointCheck.checkedAt))})</small>`
                  : ""
              }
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
              <span>Optional static snapshot built from <code>algoverse-data.json</code> on <code>gh-pages</code>.</span>
            </div>
            <div class="settings-row-control gh-pages-controls">
              ${
                meta.pagesStatus === "ready"
                  ? `<a class="btn btn-ghost btn-sm" href="${escapeHTML(pagesHref)}" target="_blank" rel="noopener">Open gh-pages ${icon("external", 12)}</a>`
                  : ""
              }
              <button class="btn btn-ghost btn-sm" type="button" data-gh-check-pages ${busyMessage ? "disabled" : ""}>Check gh-pages</button>
            </div>
          </div>

          <div class="gh-sync-bar">
            <div class="gh-sync-meta">
              <strong>Last synced: ${escapeHTML(lastSyncedLabel)}</strong>
              <span>Baked snapshot at push time — updates whenever you push or auto-sync runs.</span>
            </div>
            <button class="btn btn-primary btn-sm" type="button" data-gh-push-now ${busyMessage ? "disabled" : ""}>
              ${icon("send", 14)} Push now
            </button>
          </div>

          ${
            queue.length
              ? `<div class="gh-queue-bar">
                  <span>${queue.length} queued GitHub push${queue.length === 1 ? "" : "es"} waiting to retry.</span>
                  <button class="btn btn-soft btn-sm" type="button" data-gh-retry-queue>Retry now</button>
                </div>`
              : ""
          }

          ${
            compact
              ? ""
              : `<div class="gh-preview-box">
                  <div class="gh-preview-head">
                    <strong>Live preview · README block &amp; animated SVG</strong>
                    <span>Only content inside <code>&lt;!-- ALGOVERSE:START/END --&gt;</code> is replaced.</span>
                  </div>
                  ${svgDataUri ? `<img class="gh-svg-preview" src="${svgDataUri}" alt="Animated EXIOMATE GitHub activity SVG preview" />` : ""}
                  <pre class="gh-readme-preview">${escapeHTML(previewSection)}</pre>
                </div>`
          }
        </div>`;
    }

    container.innerHTML = `
      ${
        compact
          ? ""
          : `<div class="settings-card-head">
              <span class="settings-card-icon">${icon("github", 17)}</span>
              <div>
                <h2>GitHub</h2>
                <p>Connect once to push solved files to course repos and display an animated stats README + static page on your GitHub profile.</p>
              </div>
            </div>`
      }
      ${busyMessage ? `<div class="gh-busy-banner">${icon("clock", 14)}<span>${escapeHTML(busyMessage)}</span></div>` : ""}
      ${bodyHtml}
    `;
    wireAvatarFallbacks(container);

    container.querySelector("[data-gh-oauth]")?.addEventListener("click", handleOAuthConnect);
    container.querySelector("[data-gh-toggle-pat]")?.addEventListener("click", () => {
      showPatBox = !showPatBox;
      render();
    });
    container.querySelector("[data-gh-pat-form]")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const val = container.querySelector("[data-gh-pat-input]")?.value || "";
      handleTokenConnect(val);
    });
    container.querySelector("[data-gh-disconnect]")?.addEventListener("click", () => {
      disconnectGitHub();
      pendingCreateRepo = false;
      toast("GitHub disconnected from this browser.", "info");
      render();
    });
    container.querySelector("[data-gh-clear-meta]")?.addEventListener("click", async () => {
      disconnectGitHub();
      profile = await saveProfile({ github: null });
      if (typeof onProfileUpdated === "function") onProfileUpdated(profile);
      render();
    });
    container.querySelector("[data-gh-create-repo]")?.addEventListener("click", () => handleCreateProfileRepo(login));
    container.querySelector("[data-gh-redetect]")?.addEventListener("click", () => runDetect(login, auth.token));
    container.querySelector("[data-gh-alt-repo]")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const customRepo = container.querySelector("[data-gh-alt-input]")?.value?.trim();
      if (!customRepo) return;
      pendingCreateRepo = false;
      await saveGithubMeta({ login, profileRepo: customRepo, defaultBranch: "main" });
      toast(`Profile repo set to ${login}/${customRepo}.`, "success");
      render();
    });
    container.querySelector("[data-gh-edit-repo]")?.addEventListener("click", () => {
      editingRepo = !editingRepo;
      render();
    });
    container.querySelector("[data-gh-save-repo]")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const nextRepo = container.querySelector("[data-gh-repo-input]")?.value?.trim();
      if (!nextRepo) return;
      editingRepo = false;
      await saveGithubMeta({ profileRepo: nextRepo });
      toast(`Profile repo updated to ${nextRepo}.`, "success");
      render();
    });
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
          ? "Reconnect GitHub when ready so private repos scope (repo) applies."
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
    container.querySelector("[data-gh-check-public]")?.addEventListener("click", async () => {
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
            state: "private",
            badge: "Private",
            url: targetHref,
            checkedAt,
            message: "Profile is set to private — switch Public profile on in Settings to publish this endpoint.",
          };
          toast("Profile is private. Make it public in Settings to publish this endpoint.", "warn", 4200);
          return;
        }
        const resp = await fetch(targetHref, { method: "GET", cache: "no-store" });
        if (!resp.ok) {
          endpointCheck = {
            ok: false,
            state: "http-error",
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
          state: "live",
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
          state: "lookup-error",
          badge: "Unavailable",
          url: publicHref,
          checkedAt: new Date().toISOString(),
          message: err?.message || "Could not verify public profile data yet.",
        };
        toast(err?.message || "Public endpoint verification failed.", "error", 4500);
      } finally {
        busyMessage = "";
        render();
      }
    });
    container.querySelector("[data-gh-push-now]")?.addEventListener("click", handlePushProfileNow);
    container.querySelector("[data-gh-check-pages]")?.addEventListener("click", async () => {
      const status = await checkPagesStatus(login, repoName).catch(() => null);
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
