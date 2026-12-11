import { PREMIUM_CONFIG } from "./premium-config.js?v=20261211d";
import { isDemoMode } from "./firebase-config.js?v=20261211d";
import { getActiveUser, getProfile, loadFirestore } from "./firestore.js?v=20261211d";

const CACHE_PREFIX = "algoverse:entitlement:";
const TEST_ENTITLEMENT_PREFIX = "algoverse:test-entitlement:";
const CROCKFORD_CODE_RE = /^ALGO(-[0-9A-HJKMNP-TV-Z]{4}){3}$/;

const memoryCache = new Map();

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

function currentUid() {
  return getActiveUser()?.uid || getProfile()?.uid || "";
}

function emptyEntitlement() {
  return {
    plan: "free",
    status: "none",
    source: "none",
    features: [],
    testMode: PREMIUM_CONFIG.mode === "test",
  };
}

function normalizeEntitlement(raw, uid = "") {
  if (!raw || typeof raw !== "object") return emptyEntitlement();
  const status = String(raw.status || "").toLowerCase();
  const expiresAt = raw.expiresAt ? Date.parse(raw.expiresAt) : 0;
  if (expiresAt && expiresAt < Date.now()) {
    return emptyEntitlement();
  }
  const active = status === "active" || raw.plan === "pro" || raw.plan === "test";
  if (!active) return emptyEntitlement();
  const features = Array.isArray(raw.features) && raw.features.length ? raw.features : PREMIUM_CONFIG.features;
  return {
    uid: uid || raw.uid || "",
    plan: raw.plan || "pro",
    status: "active",
    source: raw.source || (PREMIUM_CONFIG.mode === "test" ? "test" : "code"),
    label: raw.label || (raw.source === "test" || PREMIUM_CONFIG.mode === "test" ? "TEST" : "PRO"),
    features,
    grantedAt: raw.grantedAt || null,
    expiresAt: raw.expiresAt || null,
  };
}

function legacyProfileEntitlement(profile = getProfile()) {
  if (!profile) return null;
  if (
    profile.premium === true ||
    profile.isPremium === true ||
    profile.entitlements?.premium === true ||
    profile.entitlements?.dsa === true
  ) {
    return normalizeEntitlement(
      {
        plan: "pro",
        status: "active",
        source: "profile",
        features: PREMIUM_CONFIG.features,
      },
      profile.uid
    );
  }
  return null;
}

export function isValidCodeSyntax(code) {
  return CROCKFORD_CODE_RE.test(String(code || "").trim().toUpperCase());
}

export function getEntitlementSync() {
  const uid = currentUid();
  if (!uid) return emptyEntitlement();

  const cached = memoryCache.get(uid);
  if (cached && cached.expiresAtMs > Date.now()) {
    return cached.value;
  }

  const storedCache = readJSON(`${CACHE_PREFIX}${uid}`, null);
  if (storedCache && storedCache.expiresAtMs > Date.now() && storedCache.value) {
    memoryCache.set(uid, storedCache);
    return storedCache.value;
  }

  if (PREMIUM_CONFIG.mode === "test") {
    const testEnt = readJSON(`${TEST_ENTITLEMENT_PREFIX}${uid}`, null);
    if (testEnt) {
      const normalized = normalizeEntitlement(testEnt, uid);
      if (normalized.status === "active") return normalized;
    }
  }

  return legacyProfileEntitlement() || emptyEntitlement();
}

export async function getEntitlement({ force = false } = {}) {
  const uid = currentUid();
  if (!uid) return emptyEntitlement();

  if (!force) {
    const cached = memoryCache.get(uid);
    if (cached && cached.expiresAtMs > Date.now()) return cached.value;
    const stored = readJSON(`${CACHE_PREFIX}${uid}`, null);
    if (stored && stored.expiresAtMs > Date.now() && stored.value) {
      memoryCache.set(uid, stored);
      return stored.value;
    }
  }

  let resolved = null;

  if (PREMIUM_CONFIG.mode === "test") {
    const testEnt = readJSON(`${TEST_ENTITLEMENT_PREFIX}${uid}`, null);
    if (testEnt) {
      const norm = normalizeEntitlement(testEnt, uid);
      if (norm.status === "active") resolved = norm;
    }
  }

  if (!resolved && !isDemoMode()) {
    try {
      const client = await loadFirestore();
      if (client) {
        const snap = await client.mod.getDoc(client.mod.doc(client.db, "entitlements", uid));
        if (snap.exists()) {
          resolved = normalizeEntitlement(snap.data(), uid);
        }
      }
    } catch {
      /* read errors fall back gracefully to local / free state */
    }
  }

  if (!resolved) {
    resolved = legacyProfileEntitlement() || emptyEntitlement();
  }

  const record = { value: resolved, expiresAtMs: Date.now() + PREMIUM_CONFIG.cacheTtlMs };
  memoryCache.set(uid, record);
  writeJSON(`${CACHE_PREFIX}${uid}`, record);
  return resolved;
}

export function can(feature, entitlement = null) {
  const ent = entitlement || getEntitlementSync();
  if (!ent || ent.status !== "active") return false;
  if (!feature) return true;
  if (!Array.isArray(ent.features) || !ent.features.length) return true;
  return ent.features.includes(feature);
}

export function activateTestEntitlement(code = "ALGO-TEST-2026-PASS") {
  if (PREMIUM_CONFIG.mode !== "test") {
    throw new Error("Test activation is disabled when live mode is active.");
  }
  const uid = currentUid();
  if (!uid) throw new Error("Sign in first to activate test pass.");
  const normalizedCode = String(code || "").trim().toUpperCase();
  if (normalizedCode && !isValidCodeSyntax(normalizedCode)) {
    throw new Error("That code does not look right. Codes look like ALGO-XXXX-XXXX-XXXX.");
  }
  const ent = normalizeEntitlement(
    {
      plan: "pro",
      status: "active",
      source: "test",
      label: "TEST",
      features: PREMIUM_CONFIG.features,
      grantedAt: new Date().toISOString(),
    },
    uid
  );
  writeJSON(`${TEST_ENTITLEMENT_PREFIX}${uid}`, ent);
  const record = { value: ent, expiresAtMs: Date.now() + PREMIUM_CONFIG.cacheTtlMs };
  memoryCache.set(uid, record);
  writeJSON(`${CACHE_PREFIX}${uid}`, record);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("algoverse:entitlement-changed", { detail: ent }));
  }
  return ent;
}

export function clearTestEntitlement() {
  const uid = currentUid();
  if (!uid) return;
  try {
    localStorage.removeItem(`${TEST_ENTITLEMENT_PREFIX}${uid}`);
    localStorage.removeItem(`${CACHE_PREFIX}${uid}`);
  } catch {
    /* ignore */
  }
  memoryCache.delete(uid);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("algoverse:entitlement-changed", { detail: emptyEntitlement() }));
  }
}

export function openUpgradeSheet({ feature = "", topicId = "", onUnlocked = null } = {}) {
  if (typeof document === "undefined") return;
  document.getElementById("exiomate-upgrade-sheet")?.remove();

  const overlay = document.createElement("div");
  overlay.id = "exiomate-upgrade-sheet";
  overlay.className = "modal-overlay is-open upgrade-sheet-backdrop";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "upgrade-sheet-title");

  const featureName =
    feature === "autoPush"
      ? "Auto-push to GitHub"
      : feature === "premiumModules"
      ? "Premium modules & capstones"
      : "EXIOMATE Pro";

  const isTest = PREMIUM_CONFIG.mode === "test";

  overlay.innerHTML = `
    <section class="modal-card upgrade-sheet">
      <div class="modal-head upgrade-sheet-head">
        <span class="chip chip-gold">${isTest ? "TEST MODE" : "PRO"}</span>
        <button class="icon-btn modal-close" type="button" data-upgrade-close aria-label="Close upgrade sheet">&times;</button>
      </div>
      <div class="modal-body upgrade-sheet-body">
        <h2 id="upgrade-sheet-title">${featureName} is a Pro feature</h2>
        <p class="upgrade-sheet-copy">
          ${
            feature === "autoPush"
              ? "Manual Push to GitHub is free for every learner. Auto-push commits solved code and updates your animated profile heatmap automatically after each solve."
              : "Unlock advanced modules, auto-push to GitHub, review queue, mock interviews, and verified track certificates."
          }
        </p>
        <form class="upgrade-sheet-form" data-upgrade-form novalidate>
          <input class="input" type="text" data-upgrade-code maxlength="24" autocomplete="off" placeholder="ALGO-XXXX-XXXX-XXXX" aria-label="Redeem code" />
          <button class="btn btn-primary btn-sm" type="submit">Redeem</button>
        </form>
        <p class="upgrade-sheet-status" data-upgrade-status role="status"></p>
      </div>
      <div class="modal-actions upgrade-sheet-actions">
        ${
          isTest
            ? `<button class="btn btn-soft btn-sm" type="button" data-upgrade-test>Enable local TEST pass</button>`
            : ""
        }
        <a class="btn btn-ghost btn-sm" href="${topicId ? `premium.html?topic=${encodeURIComponent(topicId)}` : "premium.html"}">View Pro details</a>
        <button class="btn btn-ghost btn-sm" type="button" data-upgrade-close>Not now</button>
      </div>
    </section>
  `;

  document.body.append(overlay);

  const close = () => overlay.remove();
  overlay.querySelectorAll("[data-upgrade-close]").forEach((btn) => btn.addEventListener("click", close));
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });

  const statusEl = overlay.querySelector("[data-upgrade-status]");
  const codeInput = overlay.querySelector("[data-upgrade-code]");

  overlay.querySelector("[data-upgrade-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = codeInput?.value?.trim().toUpperCase() || "";
    if (!isValidCodeSyntax(raw)) {
      if (statusEl) {
        statusEl.textContent = "That code does not look right. Codes look like ALGO-XXXX-XXXX-XXXX.";
        statusEl.className = "upgrade-sheet-status is-error";
      }
      codeInput?.focus();
      return;
    }
    if (!isTest) {
      if (statusEl) {
        statusEl.textContent = "Cloud code redemption requires deployed Functions.";
        statusEl.className = "upgrade-sheet-status is-error";
      }
      return;
    }
    const ent = activateTestEntitlement(raw);
    close();
    if (typeof onUnlocked === "function") onUnlocked(ent);
  });

  overlay.querySelector("[data-upgrade-test]")?.addEventListener("click", () => {
    const ent = activateTestEntitlement("ALGO-TEST-2026-PASS");
    close();
    if (typeof onUnlocked === "function") onUnlocked(ent);
  });
}

export function requirePremium(feature, options = {}) {
  if (can(feature)) return true;
  openUpgradeSheet({ feature, ...options });
  return false;
}
