import { getCurrentUser, isDemo, signOut, waitForAuth } from "../../firebase/auth.js";
import { getProfile, hasPendingSync, loadUserData, streakInfo } from "../../firebase/firestore.js";
import { avatarMarkup, escapeHTML, icon, initTheme, toggleTheme, currentTheme, toast, wireAvatarFallbacks } from "./utils.js";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", href: "dashboard.html", icon: "dashboard" },
  { id: "roadmap", label: "Topics", href: "roadmap.html", icon: "roadmap" },
  { id: "practice", label: "Practice", href: "practice.html", icon: "practice" },
  { id: "progress", label: "Progress", href: "progress.html", icon: "progress" },
  { id: "companion", label: "Companion", href: "practice.html?companion=1", icon: "companion" },
];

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

function buildHeader(active) {
  const user = getProfile();
  const demo = isDemo();
  const links = NAV_ITEMS.map(
    (item) =>
      `<a class="nav-link${active === item.id ? " is-active" : ""}" data-nav="${item.id}" href="${item.href}" ${item.id === "companion" ? 'data-companion-link="1"' : ""}>${icon(item.icon, 17)}<span>${item.label}</span></a>`
  ).join("");
  return `
    <header class="app-header" id="app-header-inner">
      <a class="brand" href="dashboard.html" aria-label="AlgoVerse home">
        <span class="brand-mark">${icon("sparkles", 20)}</span>
        <span class="brand-word">Algo<span>Verse</span></span>
      </a>
      <nav class="pill-nav" aria-label="Primary">
        ${links}
      </nav>
      <div class="header-actions">
        <a class="streak-pill" href="progress.html" title="Your current streak">
          ${streakMarkup()}
        </a>
        <button class="icon-btn theme-toggle" data-theme-toggle type="button" aria-label="Toggle theme">
          ${icon(currentTheme() === "dark" ? "sun" : "moon", 18)}
        </button>
        <div class="avatar-menu">
          <button class="avatar-trigger" data-avatar-trigger type="button" aria-label="Account menu for ${escapeHTML(user?.displayName || "Learner")}" aria-haspopup="menu" aria-expanded="false">
            ${avatarMarkup(user, 38)}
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
            <a href="settings.html" class="menu-link">${icon("settings", 17)}Settings</a>
            <a href="progress.html" class="menu-link">${icon("progress", 17)}Progress${hasPendingSync() ? '<i class="sync-dot" title="Sync pending"></i>' : ""}</a>
            <button class="menu-link danger" data-signout type="button">${icon("logout", 17)}Sign out</button>
          </div>
        </div>
        <button class="icon-btn mobile-menu-btn" data-mobile-menu type="button" aria-label="Open navigation">
          ${icon("menu", 20)}
        </button>
      </div>
    </header>
    <nav class="mobile-nav" data-mobile-nav aria-label="Mobile">
      ${links}
      <a class="nav-link" href="profile.html">${icon("user", 17)}<span>Profile</span></a>
      <a class="nav-link" href="settings.html">${icon("settings", 17)}<span>Settings</span></a>
    </nav>`;
}

function wireHeader() {
  const header = document.getElementById("app-header-inner");
  if (!header) return;
  wireAvatarFallbacks(header);
  header.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
    const theme = toggleTheme();
    header.querySelector("[data-theme-toggle]").innerHTML = icon(theme === "dark" ? "sun" : "moon", 18);
  });
  header.querySelector("[data-mobile-menu]")?.addEventListener("click", () => {
    header.classList.toggle("nav-open");
    document.querySelector("[data-mobile-nav]")?.classList.toggle("is-open");
  });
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
    document.addEventListener("click", (event) => {
      if (!popover.contains(event.target) && !trigger.contains(event.target)) {
        popover.setAttribute("hidden", "");
        trigger.setAttribute("aria-expanded", "false");
      }
    });
  }
  header.querySelectorAll("[data-signout]").forEach((button) => {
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
  window.addEventListener(
    "scroll",
    () => {
      header.classList.toggle("is-scrolled", window.scrollY > 6);
    },
    { passive: true }
  );
}

export function mountAppHeader(active) {
  const host = document.getElementById("app-header");
  if (!host) return;
  host.innerHTML = buildHeader(active);
  wireHeader();
  const footer = document.createElement("footer");
  footer.className = "app-footer";
  footer.innerHTML = `<span class="footer-brand">${icon("sparkles", 14)} AlgoVerse</span><span>Think deeply. Ship visually.</span><span class="footer-meta">${isDemo() ? "Local demo · " : ""}DSA, made visual.</span>`;
  host.after(footer);
}

export function refreshAppHeader(active = null) {
  const host = document.getElementById("app-header");
  if (!host) return;
  const current = active || host.querySelector(".nav-link.is-active")?.dataset.nav || "dashboard";
  host.innerHTML = buildHeader(current);
  wireHeader();
}

export async function initAppPage({ active = "dashboard", auth = true } = {}) {
  initTheme();
  document.documentElement.classList.add("js-ready");
  let user = null;
  if (auth) {
    user = await requireUser();
    if (!user) return null;
  } else {
    user = await getCurrentUser();
    if (user) await loadUserData(user);
  }
  mountAppHeader(active);
  document.body.classList.add("is-ready");
  return { user, profile: getProfile(), demo: isDemo() };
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

