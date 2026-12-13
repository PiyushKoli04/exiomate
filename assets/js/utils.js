const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  roadmap: '<circle cx="6" cy="5" r="2.4"/><circle cx="18" cy="12" r="2.4"/><circle cx="6" cy="19" r="2.4"/><path d="M8.4 5H12a3 3 0 0 1 3 3v1M15.6 15H12a3 3 0 0 0-3 3v-.6"/>',
  practice: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  progress: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  companion: '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9L18 15Z"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.7 2.7-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21h-3.8v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-2.7-2.7.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H4.4v-3.8h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1 2.7-2.7.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V4.4h3.8v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 2.7 2.7-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2v3.8h-.2a1.7 1.7 0 0 0-1.5 1Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  "arrow-right": '<path d="M4 12h16M14 6l6 6-6 6"/>',
  "arrow-left": '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  "chevron-right": '<path d="m9 5 7 7-7 7"/>',
  "chevron-down": '<path d="m5 9 7 7 7-7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  flame: '<path d="M12 22c4 0 7-2.8 7-6.6 0-2.7-1.5-5-3.4-6.8-.5 1.8-1.6 2.8-2.6 3.2.3-2.5-.7-5.3-3-7.8-.3 3.2-2 5-3.3 6.6A7.5 7.5 0 0 0 5 15.4C5 19.2 8 22 12 22Z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  play: '<path d="M7 4.5v15l13-7.5-13-7.5Z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  "volume-off": '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 6 6M22 9l-6 6"/>',
  "step-forward": '<path d="M5 5v14l10-7L5 5ZM19 5v14"/>',
  "step-back": '<path d="M19 5v14L9 12l10-7ZM5 5v14"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-1 5.8V16a3 3 0 0 0 3 3h1a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2ZM15 4a3 3 0 0 1 3 3 3 3 0 0 1 1 5.8V16a3 3 0 0 1-3 3h-1a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/>',
  lightbulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 2Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  array: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 6v12M16 6v12"/>',
  linked: '<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/><path d="M7.5 12h9"/>',
  stack: '<path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="m2 13 10 5 10-5M2 18l10 5 10-5"/>',
  queue: '<path d="M3 8h7M3 12h7M3 16h7"/><circle cx="17" cy="12" r="4"/><path d="m20 9 3 3-3 3"/>',
  sort: '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',
  hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
  tree: '<circle cx="12" cy="5" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M12 7.5v4M6 15.5v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/>',
  heap: '<path d="M12 21V9M12 9 6 3M12 9l6-6M6 3v6M18 3v6"/>',
  graph: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="7" r="2.5"/><circle cx="7" cy="18" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="m7.2 6.6 9.3.2M6 8.4l.8 7.2M18.7 9.2l-.5 5.3M9.4 17.7l6.2-.5"/>',
  recursion: '<path d="M4 12a8 8 0 1 1 2.4 5.7"/><path d="M4 20v-5h5"/><circle cx="12" cy="12" r="2.4"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  binary: '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="13" width="7" height="7" rx="1.5"/><path d="M17.5 4v7M6.5 13v7"/>',
  nodes: '<circle cx="12" cy="4" r="2"/><circle cx="4" cy="12" r="2"/><circle cx="20" cy="12" r="2"/><circle cx="12" cy="20" r="2"/><path d="M12 6v4M10.5 10.5 6 12M13.5 10.5 18 12M12 14v4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  filter: '<path d="M4 5h16l-6 7v5l-4 3v-8L4 5Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3Z"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
  zap: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>',
  message: '<path d="M21 12a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 15-4Z"/>',
  award: '<circle cx="12" cy="9" r="5"/><path d="m8.5 13.5-2 7L12 18l5.5 2.5-2-7"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5M3 12A9 9 0 0 1 18.5 5.8L21 8"/><path d="M21 3v5h-5"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  lock2: '<path d="M6 10V7a6 6 0 0 1 12 0v3"/><rect x="4" y="10" width="16" height="11" rx="2"/>',
  sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/>',
  "panel-right": '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
};

export function icon(name, size = 20, className = "") {
  const path = ICONS[name] || ICONS.spark;
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

export function $(selector, root = document) {
  return root.querySelector(selector);
}

export function $$(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

export function el(tag, className = "", text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

export function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getParam(name, fallback = null) {
  return new URLSearchParams(window.location.search).get(name) ?? fallback;
}

export function setParam(name, value) {
  const url = new URL(window.location.href);
  if (value === null || value === undefined || value === "") url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  history.replaceState({}, "", url);
}

export function debounce(fn, wait = 200) {
  let timer = null;
  return function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

export function throttle(fn, wait = 100) {
  let last = 0;
  let timer = null;
  return function throttled(...args) {
    const now = Date.now();
    const remaining = wait - (now - last);
    if (remaining <= 0) {
      clearTimeout(timer);
      timer = null;
      last = now;
      fn.apply(this, args);
    } else if (!timer) {
      timer = setTimeout(() => {
        last = Date.now();
        timer = null;
        fn.apply(this, args);
      }, remaining);
    }
  };
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(key, amount) {
  const [year, month, day] = key.split("-").map(Number);
  return todayKey(new Date(year, month - 1, day + amount));
}

export function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatDate(value, options = {}) {
  const date = value instanceof Date ? value : value ? new Date(value) : new Date();
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  });
}

export function formatLongDate(value = new Date()) {
  return (value instanceof Date ? value : new Date(value)).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function timeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function initials(name) {
  const parts = String(name || "Learner")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "EX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = ["#E8591C", "#2A9D8F", "#5C6BC0", "#B56576", "#C48A3A", "#4E8FBF", "#8E7DBE", "#57A773"];

export function avatarColor(name) {
  let hash = 0;
  const text = String(name || "");
  for (let index = 0; index < text.length; index += 1) hash = (hash * 31 + text.charCodeAt(index)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function avatarMarkup(user, size = 40) {
  const label = initials(user?.displayName || user?.email || "Learner");
  return `<span class="avatar" style="--avatar-size:${size}px;--avatar-bg:${avatarColor(user?.displayName || user?.email || "EXIOMATE")}">${escapeHTML(label)}${avatarImageMarkup(user?.photoURL)}</span>`;
}

export function avatarImageMarkup(photoURL) {
  const src = String(photoURL || "").trim();
  if (!/^https:\/\//i.test(src)) return "";
  return `<img class="avatar-img" src="${escapeHTML(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`;
}

export function wireAvatarFallbacks(root = document) {
  root.querySelectorAll("img.avatar-img:not([data-avatar-wired])").forEach((image) => {
    image.dataset.avatarWired = "1";
    image.addEventListener("error", () => image.remove(), { once: true });
  });
}

export function formatNumber(value, options = {}) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0, notation: value > 9999 ? "compact" : "standard", ...options }).format(Number(value) || 0);
}

export function formatRelative(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(date, { year: undefined });
}

export function monthLabel(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

let systemThemeListener = false;

export function systemTheme() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function themePreference() {
  return "system";
}

export function setTheme(_theme) {
  const effective = systemTheme();
  document.documentElement.dataset.theme = effective;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute("content", effective === "dark" ? "#0e0e10" : "#f7f7f8");
  }
  return effective;
}

export function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function initTheme() {
  setTheme("system");
  if (!systemThemeListener && typeof window.matchMedia === "function") {
    systemThemeListener = true;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setTheme("system");
    if (typeof media.addEventListener === "function") media.addEventListener("change", onChange);
    else if (typeof media.addListener === "function") media.addListener(onChange);
  }
  return currentTheme();
}

export function toggleTheme() {
  return initTheme();
}

export function ensureToastHost() {
  let host = document.querySelector(".toast-host");
  if (!host) {
    host = el("div", "toast-host");
    document.body.append(host);
  }
  return host;
}

export function toast(message, type = "info", duration = 3200) {
  const host = ensureToastHost();
  const item = el("div", `toast toast-${type}`);
  const iconName = type === "success" ? "check-circle" : type === "error" ? "info" : type === "warn" ? "zap" : "info";
  item.innerHTML = `${icon(iconName, 18)}<span>${escapeHTML(message)}</span>`;
  host.append(item);
  requestAnimationFrame(() => item.classList.add("is-visible"));
  setTimeout(() => {
    item.classList.remove("is-visible");
    setTimeout(() => item.remove(), 250);
  }, duration);
  return item;
}

export function confirmDialog({ title = "Are you sure?", body = "", confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false } = {}) {
  return new Promise((resolve) => {
    const overlay = el("div", "modal-overlay");
    overlay.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-head">
          <h3>${escapeHTML(title)}</h3>
          <button class="icon-btn modal-close" aria-label="Close">${icon("close", 18)}</button>
        </div>
        <div class="modal-body">${body}</div>
        <div class="modal-actions">
          <button class="btn btn-ghost modal-cancel">${escapeHTML(cancelLabel)}</button>
          <button class="btn ${danger ? "btn-danger" : "btn-primary"} modal-confirm">${escapeHTML(confirmLabel)}</button>
        </div>
      </div>`;
    document.body.append(overlay);
    requestAnimationFrame(() => overlay.classList.add("is-open"));
    const close = (result) => {
      overlay.classList.remove("is-open");
      setTimeout(() => overlay.remove(), 180);
      resolve(result);
    };
    overlay.querySelector(".modal-close")?.addEventListener("click", () => close(false));
    overlay.querySelector(".modal-cancel")?.addEventListener("click", () => close(false));
    overlay.querySelector(".modal-confirm")?.addEventListener("click", () => close(true));
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close(false);
    });
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && document.contains(overlay)) close(false);
      },
      { once: true }
    );
  });
}

export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  return ok;
}

export function difficultyClass(difficulty) {
  return `diff-${String(difficulty || "easy").toLowerCase()}`;
}

export function difficultyLabel(difficulty) {
  const value = String(difficulty || "easy").toLowerCase();
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function difficultyWeight(difficulty) {
  return { easy: 1, medium: 2, hard: 3 }[String(difficulty || "").toLowerCase()] || 1;
}

export function shortTitle(text, max = 34) {
  const value = String(text || "");
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const PUBLIC_NOTICE_PREFIX = "algoverse:public-notice-seen:";

export function profileShareUrl(profile = {}, siteOrigin = "") {
  const origin = String(siteOrigin || (typeof window !== "undefined" ? window.location.origin : "") || "https://exiomate.syntaxsyndicate.co.in").replace(/\/+$/, "");
  const username = String(profile?.username || "").trim();
  if (username) return `${origin}/profile.html?user=${encodeURIComponent(username)}`;
  if (profile?.uid) return `${origin}/profile.html?u=${encodeURIComponent(profile.uid)}`;
  return `${origin}/profile.html`;
}

export function mountPublicDefaultNotice(container, { profile = null, saveProfile = null, onChange = null } = {}) {
  if (!container) return;
  let seen = false;
  try {
    seen = !profile?.uid || localStorage.getItem(`${PUBLIC_NOTICE_PREFIX}${profile.uid}`) === "1";
  } catch {
    seen = false;
  }
  if (!profile?.uid || !profile.public || seen) {
    container.innerHTML = "";
    container.hidden = true;
    return;
  }
  const markSeen = () => {
    try {
      localStorage.setItem(`${PUBLIC_NOTICE_PREFIX}${profile.uid}`, "1");
    } catch {
      /* ignore */
    }
  };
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
      const updated = typeof saveProfile === "function" ? await saveProfile({ public: false }) : { ...profile, public: false };
      markSeen();
      container.hidden = true;
      container.innerHTML = "";
      toast("Your profile is now private.", "success");
      if (typeof onChange === "function") onChange(updated);
    } catch (err) {
      toast(err?.message || "Could not update privacy.", "error");
    }
  });

  container.querySelector("[data-notice-dismiss]")?.addEventListener("click", () => {
    markSeen();
    container.hidden = true;
    container.innerHTML = "";
  });
}

export const TOPIC_ICON_MAP = {
  spark: "spark",
  chart: "chart",
  array: "array",
  linked: "linked",
  stack: "stack",
  queue: "queue",
  search: "search",
  sort: "sort",
  hash: "hash",
  tree: "tree",
  heap: "heap",
  graph: "graph",
  recursion: "recursion",
  grid: "grid",
  binary: "binary",
  nodes: "nodes",
};
