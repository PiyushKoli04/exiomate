import { getCachedUser, getCurrentUser, isDemo, signOut, verifyAuthStatus, waitForAuth } from "../../firebase/auth.js?v=20261211d";
import { getProfile, getSolved, hasFinishedOnboarding, hasLocalStore, hasPendingSync, hydrateUserLocal, loadUserData, saveProfile, streakInfo, warmupCloud } from "../../firebase/firestore.js?v=20261211d";
import { hasGitHubAuth, readGitHubQueue } from "../../github/api.js?v=20261211d";
import { flushGitHubRetryQueue } from "../../github/sync.js?v=20261211d";
import { getPublicTracks } from "../../data/catalog.js";
import { activeTrack, selectedTrackId, setSelectedTrackId, syncActiveTrackFromProfile } from "./track-context.js";
import { avatarMarkup, escapeHTML, icon, initTheme, toast, wireAvatarFallbacks } from "./utils.js";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", href: "dashboard.html", icon: "dashboard" },
  { id: "tracks", label: "Tracks", href: "tracks.html", icon: "layers" },
  { id: "roadmap", label: "Topics", href: "roadmap.html", icon: "roadmap" },
  { id: "practice", label: "Practice", href: "practice.html", icon: "practice" },
  { id: "progress", label: "Progress", href: "progress.html", icon: "progress" },
];

const TABBAR_ITEMS = [
  { id: "dashboard", label: "Home", href: "dashboard.html", icon: "dashboard" },
  { id: "roadmap", label: "Topics", href: "roadmap.html", icon: "roadmap" },
  { id: "practice", label: "Practice", href: "practice.html", icon: "practice" },
  { id: "progress", label: "Progress", href: "progress.html", icon: "progress" },
  { id: "settings", label: "Settings", href: "settings.html", icon: "settings" },
];

let appGlobalListenersBound = false;
let githubRetryScheduled = false;

function scheduleGitHubQueueFlush(profile) {
  if (githubRetryScheduled || !profile?.uid || !hasGitHubAuth()) return;
  if (!readGitHubQueue({ uid: profile.uid }).length) return;
  githubRetryScheduled = true;
  void flushGitHubRetryQueue({ uid: profile.uid, profile, solved: getSolved() }).catch(() => {});
}

function nextTarget() {
  const file = window.location.pathname.split("/").pop() || "dashboard.html";
  return `${file}${window.location.search || ""}${window.location.hash || ""}`;
}

export async function requireUser() {
  const user = await waitForAuth() || (await getCurrentUser());
  if (!user) {
    const next = encodeURIComponent(nextTarget());
    window.location.replace(`auth.html?next=${next}`);
    return null;
  }
  await loadUserData(user);
  return user;
}

function streakMarkup() {
  const streak = streakInfo();
  return `${icon("flame", 16)}<span><b>${streak.current}</b><em>day${streak.current === 1 ? "" : "s"}</em></span>`;
}

export function trackSwitcherMarkup({ hrefSingle = "tracks.html" } = {}) {
  const current = activeTrack();
  if (!current) return "";
  const tracks = getPublicTracks();
  if (tracks.length <= 1) {
    return `<a class="track-switcher-trigger is-single" href="${escapeHTML(hrefSingle)}" aria-label="Active roadmap: ${escapeHTML(current.title)}">
      <span class="track-switcher-dot" style="background:${escapeHTML(current.color || "#3B82A0")}"></span>
      <span class="track-switcher-copy"><small>Roadmap</small><b>${escapeHTML(current.title)}</b></span>
    </a>`;
  }
  const options = tracks
    .map((track) => {
      const isActive = track.id === current.id;
      return `<button class="track-menu-option${isActive ? " is-active" : ""}" type="button" role="option" aria-selected="${isActive}" data-track-id="${escapeHTML(track.id)}">
        <span class="track-switcher-dot" style="background:${escapeHTML(track.color || "#e8591c")}"></span>
        <span class="track-menu-option-copy"><strong>${escapeHTML(track.title)}</strong><small>${escapeHTML(track.language || track.runtime || "Course")}</small></span>
        ${isActive ? icon("check", 14) : ""}
      </button>`;
    })
    .join("");
  return `<div class="track-switcher" data-track-switcher>
    <button class="track-switcher-trigger" type="button" data-track-trigger aria-haspopup="listbox" aria-expanded="false" aria-label="Switch track. Current track: ${escapeHTML(current.title)}">
      <span class="track-switcher-dot" style="background:${escapeHTML(current.color || "#e8591c")}"></span>
      <span class="track-switcher-copy"><small>Track</small><b>${escapeHTML(current.title)}</b></span>
      ${icon("chevron-down", 14)}
    </button>
    <div class="track-menu" data-track-menu hidden role="listbox" aria-label="Tracks">
      ${options}
      <a class="track-menu-all" href="tracks.html">${icon("layers", 14)} All tracks (${tracks.length})</a>
    </div>
  </div>`;
}

export function wireTrackSwitcher(root = document) {
  const trackSwitcher = root?.querySelector?.("[data-track-switcher]");
  if (!trackSwitcher) return;
  const trackTrigger = trackSwitcher.querySelector("[data-track-trigger]");
  const trackMenu = trackSwitcher.querySelector("[data-track-menu]");
  const setTrackMenuOpen = (open) => {
    if (!trackTrigger || !trackMenu) return;
    trackMenu.hidden = !open;
    trackSwitcher.classList.toggle("is-open", open);
    trackTrigger.setAttribute("aria-expanded", String(open));
  };
  trackTrigger?.addEventListener("click", (event) => {
    event.stopPropagation();
    setTrackMenuOpen(trackMenu.hidden);
  });
  trackSwitcher.querySelectorAll("[data-track-id]").forEach((button) => {
    button.addEventListener("click", async () => {
      const trackId = button.dataset.trackId;
      if (!trackId || trackId === selectedTrackId()) {
        setTrackMenuOpen(false);
        return;
      }
      setSelectedTrackId(trackId);
      const profile = getProfile();
      if (profile?.onboarding) {
        try {
          await saveProfile({ onboarding: { ...profile.onboarding, activeTrack: trackId } });
        } catch (error) {
          console.warn("EXIOMATE: track preference saved locally only.", error);
        }
      }
      setTrackMenuOpen(false);
      const page = window.location.pathname.split("/").pop() || "dashboard.html";
      if (page === "topic.html" || page === "practice.html") {
        window.location.href = "dashboard.html";
      } else {
        window.location.reload();
      }
    });
  });
}

function buildHeader(active) {
  const user = getProfile();
  const demo = isDemo();
  const links = NAV_ITEMS.map(
    (item) =>
      `<a class="nav-link${active === item.id ? " is-active" : ""}" data-nav="${item.id}" href="${item.href}">${icon(item.icon, 17)}<span>${item.label}</span></a>`
  ).join("");
  return `
    <header class="app-header" id="app-header-inner">
      <a class="brand" href="dashboard.html" aria-label="EXIOMATE home">
        <img class="brand-icon-img" src="assets/images/icon-192.png" alt="" width="38" height="38" />
        <img class="brand-wordmark brand-wordmark-light" src="assets/images/wordmark-light.png" alt="EXIOMATE" />
        <img class="brand-wordmark brand-wordmark-dark" src="assets/images/wordmark-dark.png" alt="EXIOMATE" />
      </a>
      <nav class="pill-nav" aria-label="Primary">
        ${links}
      </nav>
      <div class="header-actions">
        <a class="streak-pill" href="progress.html" title="Your current streak" aria-label="Streak: ${streakInfo().current} days">
          ${streakMarkup()}
        </a>
        <div class="avatar-menu">
          <button class="avatar-trigger" data-avatar-trigger type="button" aria-label="Account menu for ${escapeHTML(user?.displayName || "Learner")}" aria-haspopup="menu" aria-expanded="false">
            ${avatarMarkup(user, 38)}
            <span class="avatar-copy">
              <strong>${escapeHTML(user?.displayName || "Learner")}</strong>
              <small>${escapeHTML(activeTrack()?.title || "Learner")}</small>
            </span>
            <span class="avatar-caret">${icon("chevron-down", 14)}</span>
          </button>
          <div class="avatar-popover" data-avatar-popover hidden>
            <div class="avatar-popover-head">
              ${avatarMarkup(user, 42)}
              <div>
                <strong>${escapeHTML(user?.displayName || "Learner")}</strong>
                <span>@${escapeHTML(user?.username || "you")}${demo ? " · demo mode" : ""}</span>
              </div>
            </div>
            <a href="profile.html" class="menu-link">${icon("user", 17)}Profile</a>
            <a href="github.html" class="menu-link">${icon("github", 17)}GitHub</a>
            <a href="settings.html" class="menu-link">${icon("settings", 17)}Settings</a>
            <a href="progress.html" class="menu-link">${icon("progress", 17)}Progress${hasPendingSync() ? '<i class="sync-dot" title="Sync pending"></i>' : ""}</a>
            <button class="menu-link danger" data-signout type="button">${icon("logout", 17)}Sign out</button>
          </div>
        </div>
        <button class="icon-btn mobile-menu-btn" data-mobile-menu type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="mobile-nav-drawer">
          ${icon("menu", 20)}
        </button>
      </div>
    </header>
    <div class="mobile-nav-backdrop" data-mobile-backdrop hidden></div>
    <nav class="mobile-nav" id="mobile-nav-drawer" data-mobile-nav aria-label="Mobile" aria-hidden="true" hidden>
      <div class="mobile-nav-profile">
        ${avatarMarkup(user, 36)}
        <div class="mobile-nav-profile-copy">
          <strong>${escapeHTML(user?.displayName || "Learner")}</strong>
          <span>@${escapeHTML(user?.username || "you")}${demo ? " · demo mode" : ""}</span>
        </div>
        <a class="streak-pill is-inline" href="progress.html">${streakMarkup()}</a>
      </div>
      <div class="mobile-nav-grid">
        ${links}
        <a class="nav-link${active === "profile" ? " is-active" : ""}" href="profile.html">${icon("user", 17)}<span>Profile</span></a>
        <a class="nav-link${active === "github" ? " is-active" : ""}" href="github.html">${icon("github", 17)}<span>GitHub</span></a>
        <a class="nav-link${active === "settings" ? " is-active" : ""}" href="settings.html">${icon("settings", 17)}<span>Settings</span></a>
      </div>
      <div class="mobile-nav-foot">
        <button class="menu-link danger" data-signout type="button">${icon("logout", 17)}Sign out</button>
      </div>
    </nav>`;
}

function buildMobileTabbar(active) {
  if (document.body.classList.contains("lesson-view")) return "";
  const items = TABBAR_ITEMS.map(
    (item) =>
      `<a class="mobile-tabbar-link${active === item.id ? " is-active" : ""}" data-tab="${item.id}" href="${item.href}" ${active === item.id ? 'aria-current="page"' : ""}>${icon(item.icon, 19)}<span>${item.label}</span></a>`
  ).join("");
  return `<nav class="mobile-tabbar" id="mobile-tabbar" aria-label="Mobile quick navigation">${items}</nav>`;
}

function setMobileNavOpen(open) {
  const header = document.getElementById("app-header-inner");
  const nav = document.querySelector("[data-mobile-nav]");
  const btn = header?.querySelector("[data-mobile-menu]");
  const backdrop = document.querySelector("[data-mobile-backdrop]");
  if (!header || !nav) return;
  header.classList.toggle("nav-open", open);
  nav.hidden = !open;
  nav.classList.toggle("is-open", open);
  nav.setAttribute("aria-hidden", String(!open));
  if (btn) {
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    btn.innerHTML = icon(open ? "close" : "menu", 20);
  }
  if (backdrop) {
    backdrop.hidden = !open;
    backdrop.classList.toggle("is-open", open);
  }
}

function wireHeader() {
  const header = document.getElementById("app-header-inner");
  if (!header) return;
  wireAvatarFallbacks(header);
  const mobileNav = document.querySelector("[data-mobile-nav]");
  if (mobileNav) wireAvatarFallbacks(mobileNav);

    header.querySelector("[data-mobile-menu]")?.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = !header.classList.contains("nav-open");
      setMobileNavOpen(open);
    });
    document.querySelector("[data-mobile-backdrop]")?.addEventListener("click", () => setMobileNavOpen(false));
    mobileNav?.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMobileNavOpen(false));
    });

    wireTrackSwitcher(header);

    const trigger = header.querySelector("[data-avatar-trigger]");
    const popover = header.querySelector("[data-avatar-popover]");
    if (trigger && popover) {
      trigger.addEventListener("click", (event) => {
        event.stopPropagation();
        const open = popover.hasAttribute("hidden");
        if (open) popover.removeAttribute("hidden");
        else popover.setAttribute("hidden", "");
        trigger.setAttribute("aria-expanded", String(open));
      });
    }

    if (!appGlobalListenersBound) {
      appGlobalListenersBound = true;
      document.addEventListener("click", (event) => {
          const currentHeader = document.getElementById("app-header-inner");
          const currentPopover = currentHeader?.querySelector("[data-avatar-popover]");
          const currentTrigger = currentHeader?.querySelector("[data-avatar-trigger]");
          if (currentPopover && currentTrigger && !currentPopover.contains(event.target) && !currentTrigger.contains(event.target)) {
            currentPopover.setAttribute("hidden", "");
            currentTrigger.setAttribute("aria-expanded", "false");
          }
          const currentSwitcher = document.querySelector("[data-track-switcher]");
          const currentMenu = currentSwitcher?.querySelector("[data-track-menu]");
          if (currentSwitcher && currentMenu && !currentSwitcher.contains(event.target)) {
            currentMenu.hidden = true;
            currentSwitcher.classList.remove("is-open");
            currentSwitcher.querySelector("[data-track-trigger]")?.setAttribute("aria-expanded", "false");
          }
        });
      document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        const currentHeader = document.getElementById("app-header-inner");
        const currentPopover = currentHeader?.querySelector("[data-avatar-popover]");
        const currentTrigger = currentHeader?.querySelector("[data-avatar-trigger]");
        if (currentPopover && !currentPopover.hasAttribute("hidden")) {
          currentPopover.setAttribute("hidden", "");
          currentTrigger?.setAttribute("aria-expanded", "false");
        }
        if (currentHeader?.classList.contains("nav-open")) {
          setMobileNavOpen(false);
        }
        const currentSwitcher = document.querySelector("[data-track-switcher]");
        const currentMenu = currentSwitcher?.querySelector("[data-track-menu]");
        if (currentMenu && !currentMenu.hidden) {
          currentMenu.hidden = true;
          currentSwitcher.classList.remove("is-open");
          currentSwitcher.querySelector("[data-track-trigger]")?.setAttribute("aria-expanded", "false");
        }
      });
      window.addEventListener(
        "scroll",
        () => {
          document.getElementById("app-header-inner")?.classList.toggle("is-scrolled", window.scrollY > 6);
        },
        { passive: true }
      );
    }

      document.querySelectorAll("#app-header [data-signout]").forEach((button) => {
        button.addEventListener("click", async () => {
          button.disabled = true;
          try {
            await signOut();
            window.location.href = "auth.html";
          } catch {
            toast("Could not sign out. Try again.", "error");
            button.disabled = false;
          }
        });
      });
    }

function syncMobileTabbar(active) {
        document.getElementById("mobile-tabbar")?.remove();
        const markup = buildMobileTabbar(active);
        if (markup) {
          document.body.insertAdjacentHTML("beforeend", markup);
          document.body.classList.add("has-mobile-tabbar");
        } else {
          document.body.classList.remove("has-mobile-tabbar");
        }
      }

export function mountAppHeader(active) {
      const host = document.getElementById("app-header");
      if (!host) return;
      host.innerHTML = buildHeader(active);
      wireHeader();
      if (!document.querySelector(".app-footer")) {
        const footer = document.createElement("footer");
        footer.className = "app-footer";
        footer.innerHTML = `<span class="footer-brand"><img class="footer-logo-mark" src="assets/images/favicon-64.png" alt="" width="18" height="18" /> EXIOMATE</span><span>Think deeply. Ship visually.</span><span class="footer-meta">${isDemo() ? "Local demo · " : ""}DSA, made visual.</span>`;
        const shell = host.closest(".app-shell") || host.parentElement;
        if (shell) shell.append(footer);
        else host.after(footer);
      }
      syncMobileTabbar(active);
    }

    export function refreshAppHeader(active = null) {
      const host = document.getElementById("app-header");
      if (!host) return;
      const current = active || host.querySelector(".nav-link.is-active")?.dataset.nav || "dashboard";
      host.innerHTML = buildHeader(current);
      wireHeader();
      syncMobileTabbar(current);
    }

    function clearBootMask() {
  document.documentElement.classList.remove("app-booting");
}

function cleanupStaleServiceWorker() {
  try {
    if ("serviceWorker" in navigator && typeof navigator.serviceWorker.getRegistrations === "function") {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          const url = registration.active?.scriptURL || registration.installing?.scriptURL || registration.waiting?.scriptURL || "";
          if (url.endsWith("/sw.js")) {
            registration.unregister().catch(() => {});
          }
        }
      }).catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

async function resolveOnboardingAndTrack(profile, skipOnboarding) {
  if (profile && !skipOnboarding && !hasFinishedOnboarding(profile)) {
    if (Number(profile.totalSolved) > 0) {
      profile = await saveProfile({
        onboarding: {
          done: true,
          goals: [],
          tracks: ["python"],
          activeTrack: "python",
          level: "some",
          dailyMinutes: 30,
          completedAt: new Date().toISOString(),
        },
      });
      setSelectedTrackId("python");
    } else {
      const next = encodeURIComponent(nextTarget());
      window.location.replace(`onboarding.html?next=${next}`);
      return { redirected: true, profile };
    }
  }

  if (profile?.onboarding?.activeTrack && profile.onboarding.activeTrack !== selectedTrackId()) {
    const prevSelected = selectedTrackId();
    syncActiveTrackFromProfile(profile);
    const nextSelected = selectedTrackId();
    const page = window.location.pathname.split("/").pop() || "dashboard.html";
    if (nextSelected !== prevSelected && ["dashboard.html", "roadmap.html", "progress.html", "tracks.html"].includes(page)) {
      window.location.reload();
      return { redirected: true, profile };
    }
  }

  return { redirected: false, profile };
}

export async function initAppPage({ active = "dashboard", auth = true, skipOnboarding = false, mountHeader = true } = {}) {
      initTheme();
      document.documentElement.classList.add("js-ready");
      cleanupStaleServiceWorker();
      warmupCloud();

      const cachedUser = getCachedUser();
      const canHydrateLocally = Boolean(cachedUser && (isDemo() || hasLocalStore(cachedUser.uid)));

      if (auth && canHydrateLocally) {
        let profile = hydrateUserLocal(cachedUser);
        if (isDemo()) {
          profile = (await loadUserData(cachedUser)) || profile;
        }
        const gate = await resolveOnboardingAndTrack(profile, skipOnboarding);
        if (gate.redirected) return null;
        profile = gate.profile;

        if (mountHeader) mountAppHeader(active);
        document.body.classList.add("is-ready");
        clearBootMask();
        scheduleGitHubQueueFlush(profile);

        if (!isDemo()) {
          void (async () => {
            try {
              const authCheck = await verifyAuthStatus();
              if (authCheck.status === "signed-out") {
                window.location.replace(`auth.html?next=${encodeURIComponent(nextTarget())}`);
                return;
              }
              if (authCheck.status !== "authenticated" || !authCheck.user) return;
              const verified = authCheck.user;
              if (verified.uid !== cachedUser.uid) {
                await loadUserData(verified);
                window.location.reload();
                return;
              }
              await loadUserData(verified);
              const syncedProfile = getProfile();
              if (syncedProfile?.onboarding?.activeTrack && syncedProfile.onboarding.activeTrack !== selectedTrackId()) {
                const prevSelected = selectedTrackId();
                syncActiveTrackFromProfile(syncedProfile);
                const nextSelected = selectedTrackId();
                const page = window.location.pathname.split("/").pop() || "dashboard.html";
                if (nextSelected !== prevSelected && ["dashboard.html", "roadmap.html", "progress.html", "tracks.html"].includes(page)) {
                  window.location.reload();
                  return;
                }
              }
              if (mountHeader) refreshAppHeader(active);
            } catch {
              /* offline / cached store remains active */
            }
          })();
        }

        return { user: cachedUser, profile: getProfile(), demo: isDemo(), cached: true };
      }

      let user = null;
      if (auth) {
        user = await requireUser();
        if (!user) return null;
      } else {
        if (canHydrateLocally) {
          hydrateUserLocal(cachedUser);
          user = cachedUser;
          if (!isDemo()) {
            void waitForAuth()
              .then((verified) => (verified ? loadUserData(verified) : null))
              .then(() => { if (mountHeader) refreshAppHeader(active); })
              .catch(() => {});
          }
        } else {
          user = await getCurrentUser();
          if (user) await loadUserData(user);
        }
      }

      let profile = getProfile();
      if (user) {
        const gate = await resolveOnboardingAndTrack(profile, skipOnboarding);
        if (gate.redirected) return null;
        profile = gate.profile;
      }

      if (mountHeader) mountAppHeader(active);
      document.body.classList.add("is-ready");
      clearBootMask();
      scheduleGitHubQueueFlush(profile);
      return { user, profile: getProfile(), demo: isDemo(), cached: false };
    }

    export function setupUserSearchShortcut() {
      document.addEventListener("keydown", (event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
          const search = document.querySelector("[data-global-search]");
          if (search) {
            event.preventDefault();
            search.focus();
          }
        }
      });
    }

    export { toast };
