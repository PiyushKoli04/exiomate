import { getCurrentUser } from "../../../firebase/auth.js";
import { currentTheme, icon, initTheme, toggleTheme } from "../utils.js";

initTheme();

const signInLink = document.querySelector("[data-signin-link]");
const primaryCtas = document.querySelectorAll("[data-auth-cta]");
const themeButtons = document.querySelectorAll("[data-theme-toggle]");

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

try {
  const user = await getCurrentUser();
  if (user) {
    signInLink?.setAttribute("href", "dashboard.html");
    if (signInLink) signInLink.textContent = "Dashboard";
    primaryCtas.forEach((cta) => {
      cta.setAttribute("href", "dashboard.html");
      cta.innerHTML = `Open dashboard ${icon("arrow-right", 17)}`;
    });
  }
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
if ("IntersectionObserver" in window) {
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
