import { initAppPage } from "../app.js?v=20261211d";
import { getProblem } from "../../../data/catalog.js";
import { activeTrack } from "../track-context.js";
import {
  currentStreakFromHeatmap,
  getAttempts,
  getProfile,
  getPublicProfile,
  saveProfile,
} from "../../../firebase/firestore.js?v=20261211d";
import { readGitHubAuth } from "../../../github/api.js?v=20261211d";
import { publicProfileLink } from "../../../github/profile-readme.js?v=20261211d";
import { syncProfileToGitHub } from "../../../github/sync.js?v=20261211d";
import { mountPublicDefaultNotice } from "../github-ui.js?v=20261211d";
import { renderHeatmap } from "../heatmap.js";
import { achievementsMarkup, computeAchievements } from "../achievements.js";
import {
  $,
  avatarColor,
  avatarImageMarkup,
  copyText,
  currentTheme,
  escapeHTML,
  formatDate,
  formatRelative,
  icon,
  initials,
  plural,
  toast,
  toggleTheme,
  wireAvatarFallbacks,
} from "../utils.js";

const ACTIVE_TRACK = activeTrack();
const { problems: PROBLEMS } = ACTIVE_TRACK;

const boot = await initAppPage({ auth: false, active: "profile" });
const root = $("#profile-root");

if (!boot?.user) renderVisitorHeader();

const ownProfile = boot?.user ? getProfile() : null;
const params = new URLSearchParams(window.location.search);
const uidParam = params.get("u") || "";
const usernameParam = params.get("user") || "";
const identifier = uidParam || usernameParam;
const identifierLower = identifier.trim().toLowerCase();
const isOwnProfile =
  Boolean(ownProfile) &&
  (!identifier ||
    identifier === ownProfile.uid ||
    identifierLower === String(ownProfile.username || "").toLowerCase());

try {
  if (isOwnProfile) {
    const records = Object.values(getAttempts());
    renderProfile(
      {
        ...ownProfile,
        public: Boolean(ownProfile.public),
        solved: records,
      },
      { own: true }
    );
  } else if (identifier) {
    const profile = await getPublicProfile(identifier, { byUsername: Boolean(!uidParam && usernameParam) });
    renderProfile(profile, { own: false });
  } else {
    setRobotsMeta("noindex, nofollow");
    renderEmptyState({
      title: "Your profile lives here",
      message: "Sign in to see your public profile, streak, and solved problems in one shareable page.",
      iconName: "user",
      primary: { label: "Sign in", href: "auth.html" },
      secondary: { label: "Back to home", href: "index.html" },
    });
  }
} catch (error) {
  setRobotsMeta("noindex, nofollow");
  const message = String(error?.message || "");
  if (/private/i.test(message)) {
    renderEmptyState({
      title: "This profile is private",
      message: "The owner has not made this profile public yet. You can still explore EXIOMATE and start your own streak.",
      iconName: "lock",
      primary: { label: "Explore EXIOMATE", href: "index.html" },
      secondary: { label: "Sign in", href: "auth.html" },
    });
  } else if (/not found/i.test(message)) {
    renderEmptyState({
      title: "Profile not found",
      message: "That link does not match an EXIOMATE profile. Double-check the URL, or start a fresh account.",
      iconName: "search",
      primary: { label: "Back to home", href: "index.html" },
      secondary: { label: "Create an account", href: "auth.html?mode=signup" },
    });
  } else {
    renderEmptyState({
      title: "Profile unavailable",
      message: message || "We could not load this profile right now. Check your connection and try again.",
      iconName: "info",
      primary: { label: "Try again", href: window.location.href },
      secondary: { label: "Back to home", href: "index.html" },
    });
  }
}

function setRobotsMeta(value) {
  document.querySelector('meta[name="robots"]')?.setAttribute("content", value);
}

function renderVisitorHeader() {
  const host = $("#app-header");
  if (!host) return;
  host.innerHTML = `
    <header class="app-header" id="visitor-header">
      <a class="brand" href="index.html" aria-label="EXIOMATE home">
        <img class="brand-icon-img" src="assets/images/icon-192.png" alt="" width="38" height="38" />
        <img class="brand-wordmark brand-wordmark-light" src="assets/images/wordmark-light.png" alt="EXIOMATE" />
        <img class="brand-wordmark brand-wordmark-dark" src="assets/images/wordmark-dark.png" alt="EXIOMATE" />
      </a>
      <div class="header-actions">
        <button class="icon-btn" type="button" data-profile-theme aria-label="Toggle theme"></button>
        <a class="btn btn-ghost btn-sm" href="auth.html">Sign in</a>
        <a class="btn btn-primary btn-sm" href="auth.html?mode=signup">Start learning</a>
      </div>
    </header>`;
  paintThemeToggle(host);
  host.querySelector("[data-profile-theme]")?.addEventListener("click", () => {
    toggleTheme();
    paintThemeToggle(host);
  });
}

function paintThemeToggle(host) {
  const button = host.querySelector("[data-profile-theme]");
  if (!button) return;
  const dark = currentTheme() === "dark";
  button.innerHTML = icon(dark ? "sun" : "moon", 18);
  button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
}

function renderProfile(profile, { own = false } = {}) {
  const records = Array.isArray(profile.solved) ? profile.solved : Object.values(profile.solved || {});
  const solvedRecords = records
    .filter((record) => record && record.status !== "attempted")
    .sort((a, b) => new Date(b.solvedAt || b.lastAttemptAt || 0) - new Date(a.solvedAt || a.lastAttemptAt || 0));
  const solvedCount = solvedRecords.length;
  const attemptedCount = records.length;
  const accuracy = attemptedCount ? Math.round((solvedCount / attemptedCount) * 100) : 0;
  const heatmap = profile.heatmap || {};
  const currentStreak = currentStreakFromHeatmap(heatmap);
  const longestStreak = Math.max(Number(profile.longestStreak) || 0, currentStreak);
  const roadmapPercent = Math.min(100, Math.round((solvedCount / Math.max(1, PROBLEMS.length)) * 100));

  const difficultyTotals = { easy: 0, medium: 0, hard: 0 };
  PROBLEMS.forEach((problem) => {
    const difficulty = String(problem.difficulty || "easy").toLowerCase();
    if (difficulty in difficultyTotals) difficultyTotals[difficulty] += 1;
  });
  const difficultySolved = { easy: 0, medium: 0, hard: 0 };
  solvedRecords.forEach((record) => {
    const difficulty = String(record.difficulty || "easy").toLowerCase();
    if (difficulty in difficultySolved) difficultySolved[difficulty] += 1;
  });

  const name = profile.displayName || "Learner";
  const username = profile.username || "learner";
  const publicFlag = Boolean(profile.public);
  const shareUrl = profileShareUrl(profile);
  const avatarHue = avatarColor(name);
  const chipLabel = own ? (publicFlag ? "Public profile" : "Private preview") : "EXIOMATE member";
  const joinDate = profile.createdAt ? formatDate(profile.createdAt) : "recently";
  const lastActive = profile.lastActiveDate || Object.keys(heatmap).filter((key) => Number(heatmap[key]) > 0).sort().pop();

  setRobotsMeta(publicFlag ? "index, follow" : "noindex, nofollow");
  const titleText = `${name} (@${username}) — EXIOMATE`;
  const descText = `${name} has solved ${solvedCount} ${solvedCount === 1 ? "problem" : "problems"} and kept a ${plural(currentStreak, "day")} streak on EXIOMATE.`;
  document.title = titleText;
  document.querySelector('meta[name="description"]')?.setAttribute("content", descText);
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", titleText);
  document.querySelector('meta[property="og:description"]')?.setAttribute("content", descText);
  document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", titleText);
  document.querySelector('meta[name="twitter:description"]')?.setAttribute("content", descText);
  if (publicFlag && shareUrl) {
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", shareUrl);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", shareUrl);
  }

  root.innerHTML = `
    ${own ? `<div id="profile-public-notice" hidden></div>` : ""}
    <section class="profile-hero">
      <div class="profile-avatar" style="background:linear-gradient(135deg, ${avatarHue}, #b56576)">${escapeHTML(initials(name))}${avatarImageMarkup(profile.photoURL)}</div>
      <div class="profile-identity">
        <div class="profile-name-row">
          <h1>${escapeHTML(name)}</h1>
          <span class="chip">${escapeHTML(chipLabel)}</span>
        </div>
        <div class="profile-username">@${escapeHTML(username)}</div>
        <p class="profile-bio">${escapeHTML(profile.bio || (own ? "No bio yet. Add a line about what you are learning in settings." : "Learning data structures one visible step at a time."))}</p>
        <div class="profile-meta">
          <span>${icon("calendar", 12)} Joined ${escapeHTML(joinDate)}</span>
          <span>${icon("flame", 12)} ${plural(currentStreak, "day")} current streak</span>
          <span>${icon("progress", 12)} ${roadmapPercent}% of the roadmap</span>
          ${lastActive ? `<span>${icon("clock", 12)} Active ${escapeHTML(formatRelative(`${lastActive}T12:00:00`))}</span>` : ""}
        </div>
      </div>
      <div class="profile-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-copy-profile>${icon("copy", 14)} Copy link</button>
        ${own
      ? `<a class="btn btn-primary btn-sm" href="settings.html">${icon("settings", 14)} Edit profile</a>`
      : `<a class="btn btn-primary btn-sm" href="auth.html?mode=signup">Start your own</a>`
    }
      </div>
    </section>

    <div class="profile-stat-grid">
      <article class="profile-stat">
        <span>Problems solved</span>
        <b>${solvedCount}</b>
        <small>${difficultySolved.easy} easy · ${difficultySolved.medium} medium · ${difficultySolved.hard} hard</small>
      </article>
      <article class="profile-stat">
        <span>Current streak</span>
        <b>${plural(currentStreak, "day")}</b>
        <small>${lastActive ? `last active ${escapeHTML(formatRelative(`${lastActive}T12:00:00`))}` : "no activity yet"}</small>
      </article>
      <article class="profile-stat">
        <span>Longest streak</span>
        <b>${plural(longestStreak, "day")}</b>
        <small>personal best</small>
      </article>
      <article class="profile-stat">
        <span>Accuracy</span>
        <b>${accuracy}%</b>
        <small>${solvedCount} of ${plural(attemptedCount, "attempted problem")}</small>
      </article>
    </div>

    <div class="profile-layout">
      <div class="profile-main">
        <section class="profile-card">
          <div class="profile-card-head">
            <div>
              <h2>Work activity</h2>
              <p>Every run and solve, grouped by day.</p>
            </div>
            <span class="chip">${plural(Object.values(heatmap).filter((value) => Number(value) > 0).length, "active day")}</span>
          </div>
          <div id="profile-heatmap" aria-label="Profile heatmap"></div>
          <div class="activity-summary" id="profile-activity"></div>
        </section>

        <section class="profile-card">
          <div class="profile-card-head">
            <div>
              <h2>Solved problems</h2>
              <p>${solvedCount ? "Newest first. Links open the practice workspace." : "No solved problems to show yet."}</p>
            </div>
            <span class="chip">${solvedCount} total</span>
          </div>
          <div class="recent-list profile-solved-scroll" id="profile-recent"></div>
        </section>
      </div>

      <aside class="profile-side">
        <section class="profile-card">
          <div class="profile-card-head">
            <div>
              <h2>By difficulty</h2>
              <p>Progress across the full curriculum.</p>
            </div>
          </div>
          <div class="difficulty-grid">
            ${difficultyMarkup(difficultyTotals, difficultySolved)}
          </div>
        </section>

        <section class="profile-card">
          <div class="profile-card-head">
            <div>
              <h2>Badges</h2>
              <p>Earned through consistent practice.</p>
            </div>
          </div>
          <div class="achievement-grid">
            ${achievementsMarkup(
      computeAchievements({
        solvedCount,
        longestStreak,
        hardSolved: difficultySolved.hard,
        mediumSolved: difficultySolved.medium,
        independentSolves: solvedRecords.filter((record) => !Number(record.hintsUsed)).length,
        activeDays: Object.values(heatmap).filter((value) => Number(value) > 0).length,
      })
    )}
          </div>
        </section>

        ${own
      ? `<section class="profile-card">
                <div class="profile-card-head">
                  <div>
                    <h2>Share profile</h2>
                    <p>${publicFlag ? "Anyone with this link can view your read-only profile." : "Your profile is private. Make it public in settings to share it."}</p>
                  </div>
                  <span class="chip ${publicFlag ? "chip-mint" : ""}">${publicFlag ? "Public" : "Private"}</span>
                </div>
                <div class="profile-share">
                  <input class="input" id="profile-share-input" value="${escapeHTML(shareUrl)}" readonly aria-label="Profile link" />
                  <button class="btn btn-soft btn-sm" type="button" data-copy-profile>${icon("copy", 14)} Copy</button>
                </div>
                <div class="profile-github-actions">
                  ${
                    readGitHubAuth()?.token && profile.github?.login && profile.github?.profileRepo
                      ? `<button class="btn btn-primary btn-sm" type="button" data-profile-gh-push>${icon("github", 14)} Push to GitHub</button>
                         ${profile.github?.pagesStatus === "ready" && profile.github?.pagesUrl ? `<a class="btn btn-ghost btn-sm" href="${escapeHTML(profile.github.pagesUrl)}" target="_blank" rel="noopener">${icon("external", 13)} GitHub Pages mirror</a>` : ""}`
                      : `<a class="btn btn-soft btn-sm" href="github.html">${icon("github", 14)} ${profile.github?.login ? "Finish GitHub setup" : "Push to GitHub"}</a>`
                  }
                </div>
                <div class="settings-note">${icon("shield", 14)}<span>Only your profile details, heatmap, solved counts, streaks, and solved problems are shared. Raw activity logs stay private.</span></div>
              </section>`
      : ""
    }
      </aside>
    </div>`;

  wireAvatarFallbacks(root);

  renderHeatmap($("#profile-heatmap"), {
    heatmap,
    defaultRange: "yearly",
    tabs: true,
    onSelect: (key, count) => toast(`${key}: ${plural(count, "action")}`, count ? "success" : "info", 2200),
  });

  const activeDays = Object.values(heatmap).filter((value) => Number(value) > 0).length;
  const totalActions = Object.values(heatmap).reduce((sum, value) => sum + (Number(value) || 0), 0);
  $("#profile-activity").innerHTML = `
    <div><b>${activeDays}</b><span>active ${activeDays === 1 ? "day" : "days"}</span></div>
    <div><b>${totalActions}</b><span>total actions</span></div>
    <div><b>${solvedCount}</b><span>problems solved</span></div>
    <div><b>${roadmapPercent}%</b><span>roadmap complete</span></div>`;

  renderSolvedList(solvedRecords);
  wireCopyButtons(shareUrl);
  if (own) {
    mountPublicDefaultNotice($("#profile-public-notice"), {
      profile,
      onChange: (updated) => {
        renderProfile({ ...updated, solved: records }, { own: true });
      },
    });
    const pushBtn = root.querySelector("[data-profile-gh-push]");
    pushBtn?.addEventListener("click", async () => {
      const gh = readGitHubAuth();
      const login = profile.github?.login || gh?.login || "";
      const repo = profile.github?.profileRepo || login;
      if (!gh?.token || !login) {
        window.location.href = "github.html";
        return;
      }
      pushBtn.disabled = true;
      pushBtn.textContent = "Pushing…";
      try {
        const res = await syncProfileToGitHub({
          profile,
          solved: solvedRecords,
          trackTitles: [ACTIVE_TRACK.title],
          activeTrackTitle: ACTIVE_TRACK.title,
          siteOrigin: window.location.origin,
          token: gh.token,
          owner: login,
          repoName: repo,
          defaultBranch: profile.github?.defaultBranch || "main",
          setupPages: true,
          uid: profile.uid,
        });
        if (res.ok) {
          await saveProfile({
            github: {
              ...(profile.github || {}),
              login,
              profileRepo: res.repo,
              defaultBranch: res.branch,
              pagesUrl: res.pagesUrl,
              pagesStatus: res.pagesStatus,
              lastSyncedAt: res.lastSyncedAt,
              ...(res.lastUpdate ? { lastUpdate: res.lastUpdate } : {}),
            },
          });
          toast("GitHub profile README & animated SVG updated!", "success");
        } else if (res.authLost) {
          toast("GitHub token expired — reconnect in Settings.", "error");
        } else {
          toast(res.error || "Push could not finish.", "warn");
        }
      } finally {
        pushBtn.disabled = false;
        pushBtn.innerHTML = `${icon("github", 14)} Push to GitHub`;
      }
    });
  }
}

function renderSolvedList(solvedRecords) {
  const host = $("#profile-recent");
  if (!host) return;
  if (!solvedRecords.length) {
    host.innerHTML = `
      <div class="profile-empty">
        ${icon("spark", 22)}
        <strong>No solved problems yet</strong>
        <p>The first solve is the one that starts everything.</p>
      </div>`;
    return;
  }
  host.innerHTML = solvedRecords
    .slice(0, 30)
    .map((record) => {
      const problem = getProblem(record.problemId);
      const title = record.title || problem?.title || record.problemId;
      return `
        <a class="recent-item" href="${problem ? `practice.html?problem=${encodeURIComponent(problem.id)}` : "progress.html"}">
          <span class="recent-icon">${icon("check", 12)}</span>
          <span class="recent-copy">
            <strong>${escapeHTML(title)}</strong>
            <span>${escapeHTML(record.topicTitle || problem?.topicTitle || record.topicId || "Practice")} · ${escapeHTML(String(record.difficulty || "easy"))}${Number(record.hintsUsed) ? " · hint-assisted" : ""}</span>
          </span>
          <span class="recent-time">${escapeHTML(formatRelative(record.solvedAt || record.lastAttemptAt || Date.now()))}</span>
        </a>`;
    })
    .join("");
}

function difficultyMarkup(totals, solved) {
  return [
    { id: "easy", label: "Easy" },
    { id: "medium", label: "Medium" },
    { id: "hard", label: "Hard" },
  ]
    .map(({ id, label }) => {
      const total = Math.max(0, totals[id]);
      const count = solved[id];
      const percent = total ? Math.round((count / total) * 100) : 0;
      return `
        <div class="difficulty-row">
          <span class="difficulty-dot ${id}"></span>
          <div class="difficulty-row-copy">
            <strong>${label}<span>${count} / ${total}</span></strong>
            <div class="mastery-bar ${id}"><i style="width:${percent}%"></i></div>
          </div>
        </div>`;
    })
    .join("");
}

function profileShareUrl(profile) {
  return publicProfileLink(profile, { siteOrigin: window.location.origin });
}

function wireCopyButtons(shareUrl) {
  root.querySelectorAll("[data-copy-profile]").forEach((button) => {
    button.addEventListener("click", async () => {
      const ok = await copyText(shareUrl);
      toast(ok ? "Profile link copied." : "Could not copy — select the link and copy manually.", ok ? "success" : "error");
    });
  });
}

function renderEmptyState({ title, message, iconName = "lock", primary = null, secondary = null }) {
  root.innerHTML = `
    <div class="profile-private">
      <span class="profile-private-icon">${icon(iconName, 24)}</span>
      <h2>${escapeHTML(title)}</h2>
      <p>${escapeHTML(message)}</p>
      <div class="settings-actions" style="justify-content:center">
        ${primary ? `<a class="btn btn-primary btn-sm" href="${primary.href}">${escapeHTML(primary.label)}</a>` : ""}
        ${secondary ? `<a class="btn btn-ghost btn-sm" href="${secondary.href}">${escapeHTML(secondary.label)}</a>` : ""}
      </div>
    </div>`;
}
