import { getCachedUser, getCurrentUser } from "../../../firebase/auth.js";
import { currentTheme, icon, initTheme, toggleTheme } from "../utils.js";

initTheme();

const signInLinks = document.querySelectorAll("[data-signin-link]");
const primaryCtas = document.querySelectorAll("[data-auth-cta]");
const themeButtons = document.querySelectorAll("[data-theme-toggle]");
const mobileMenuBtn = document.querySelector("[data-landing-menu]");
const mobileDrawer = document.querySelector("[data-landing-drawer]");
const mobileBackdrop = document.querySelector("[data-landing-backdrop]");

function paintThemeButtons(theme = currentTheme()) {
  themeButtons.forEach((button) => {
    button.innerHTML = icon(theme === "dark" ? "sun" : "moon", 18);
    button.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  });
}

paintThemeButtons();

themeButtons.forEach((button) => {
  button.addEventListener("click", () => paintThemeButtons(toggleTheme()));
});

document.querySelectorAll("[data-icon]").forEach((host) => {
  host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 20));
});

document.querySelectorAll("[data-year]").forEach((host) => {
  host.textContent = String(new Date().getFullYear());
});

function setLandingMenu(open) {
  if (!mobileDrawer || !mobileMenuBtn) return;
  mobileDrawer.hidden = !open;
  mobileDrawer.classList.toggle("is-open", open);
  mobileDrawer.setAttribute("aria-hidden", String(!open));
  mobileMenuBtn.setAttribute("aria-expanded", String(open));
  mobileMenuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  mobileMenuBtn.innerHTML = icon(open ? "close" : "menu", 19);
  if (mobileBackdrop) {
    mobileBackdrop.hidden = !open;
    mobileBackdrop.classList.toggle("is-open", open);
  }
}

mobileMenuBtn?.addEventListener("click", (event) => {
  event.stopPropagation();
  setLandingMenu(!mobileDrawer?.classList.contains("is-open"));
});

mobileBackdrop?.addEventListener("click", () => setLandingMenu(false));
mobileDrawer?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setLandingMenu(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileDrawer?.classList.contains("is-open")) {
    setLandingMenu(false);
  }
});

function applyLandingSignedInState() {
  signInLinks.forEach((link) => {
    link.setAttribute("href", "dashboard.html");
    link.textContent = "Dashboard";
  });
  primaryCtas.forEach((cta) => {
    cta.setAttribute("href", "dashboard.html");
    cta.innerHTML = `Open dashboard ${icon("arrow-right", 17)}`;
  });
}

if (getCachedUser()) {
  applyLandingSignedInState();
}

try {
  const user = await getCurrentUser();
  if (user) applyLandingSignedInState();
} catch {
  /* landing page works without auth */
}

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

const revealTargets = document.querySelectorAll(".feature-card, .landing-split, .companion-spotlight, .landing-cta");
  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (!prefersReduced && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.style.opacity = "1";
          entry.target.style.transform = "none";
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );
    revealTargets.forEach((target) => {
      target.style.opacity = "0";
      target.style.transform = "translateY(16px)";
      target.style.transition = "opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1), transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)";
      observer.observe(target);
    });
  }
