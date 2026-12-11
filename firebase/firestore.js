import { FIREBASE_VERSION, isDemoMode } from "./firebase-config.js?v=20261211d";
import { loadFirebase } from "./auth.js?v=20261211d";
import { getTrack } from "../data/catalog.js";

const STORE_PREFIX = "algoverse:store:";
const QUEUE_PREFIX = "algoverse:queue:";
const DEMO_USERNAMES_KEY = "algoverse:demo-usernames";

const active = {
  user: null,
  store: null,
  hydrated: false,
  loading: null,
  listeners: false,
  flushTimer: null,
  flushing: false,
};

let firestorePromise = null;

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
    /* ignore quota / privacy mode failures */
  }
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(key, amount) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day + amount);
  return todayKey(date);
}

function monthKeyOf(dateKey) {
  return dateKey.slice(0, 7);
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 18);
}

function baseUsername(user) {
  const source = user.displayName || (user.email ? user.email.split("@")[0] : "learner");
  const base = slugify(source) || "learner";
  const suffix = String(user.uid || "").replace(/[^a-z0-9]/gi, "").slice(-4) || "0000";
  return `${base}-${suffix}`.slice(0, 24);
}

function emptyProfile(user) {
  const now = new Date().toISOString();
  return {
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || "Learner",
    photoURL: user.photoURL || "",
    username: "",
    bio: "",
    public: true,
    createdAt: user.createdAt || now,
    updatedAt: now,
    heatmap: {},
    totalSolved: 0,
    solvedByDifficulty: { easy: 0, medium: 0, hard: 0 },
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    companionHints: 0,
    lessonProgress: {},
    onboarding: null,
    github: null,
    trackStats: {},
  };
}

const ONBOARDING_LEVELS = ["beginner", "some", "confident"];
const DAILY_MINUTES = [15, 30, 60];

export function sanitizeOnboarding(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const goals = Array.isArray(value.goals) ? value.goals.filter((item) => typeof item === "string").slice(0, 8) : [];
  const tracks = Array.isArray(value.tracks)
    ? [...new Set(value.tracks.filter((item) => typeof item === "string" && /^[a-z][a-z0-9-]{0,31}$/.test(item)))].slice(0, 8)
    : [];
  const activeTrack = typeof value.activeTrack === "string" && /^[a-z][a-z0-9-]{0,31}$/.test(value.activeTrack)
    ? value.activeTrack
    : tracks[0] || "dsa";
  return {
    done: value.done === true,
    goals,
    tracks,
    activeTrack,
    level: ONBOARDING_LEVELS.includes(value.level) ? value.level : "beginner",
    dailyMinutes: DAILY_MINUTES.includes(Number(value.dailyMinutes)) ? Number(value.dailyMinutes) : 30,
    placement: value.placement && typeof value.placement === "object" && !Array.isArray(value.placement) ? value.placement : {},
    completedAt: value.completedAt ? String(value.completedAt).slice(0, 40) : null,
  };
}

export function sanitizeGithub(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const sanitizeRepoMap = (source) => {
    const clean = {};
    for (const [trackId, repo] of Object.entries(source || {}).slice(0, 16)) {
      if (!/^[a-z][a-z0-9-]{0,31}$/.test(trackId)) continue;
      if (typeof repo === "string" && repo.trim()) clean[trackId] = repo.trim().slice(0, 100);
    }
    return clean;
  };
  const repoByTrack = sanitizeRepoMap(value.progressRepoByTrack || value.repoByTrack);
  const login = typeof value.login === "string" ? value.login.trim().slice(0, 39) : "";
  const profileRepo = typeof value.profileRepo === "string" ? value.profileRepo.trim().slice(0, 100) : "";
  const defaultBranch = typeof value.defaultBranch === "string" ? value.defaultBranch.trim().slice(0, 64) : "";
  const avatarUrl =
    typeof value.avatarUrl === "string" && /^https:\/\//i.test(value.avatarUrl.trim())
      ? value.avatarUrl.trim().slice(0, 250)
      : "";
  const pagesUrl =
    typeof value.pagesUrl === "string" && /^https:\/\//i.test(value.pagesUrl.trim())
      ? value.pagesUrl.trim().slice(0, 250)
      : "";
  const pagesStatus = typeof value.pagesStatus === "string" ? value.pagesStatus.trim().slice(0, 32) : "";
  const lastSyncedAt = value.lastSyncedAt ? String(value.lastSyncedAt).slice(0, 40) : null;
  const rawLastUpdate = value.lastUpdate;
  const rawUpdateUrl = typeof rawLastUpdate?.url === "string" ? rawLastUpdate.url.trim() : "";
  const lastUpdate =
    rawLastUpdate && typeof rawLastUpdate === "object" && !Array.isArray(rawLastUpdate) && rawLastUpdate.title
      ? {
          kind: String(rawLastUpdate.kind || "sync").trim().slice(0, 24),
          title: String(rawLastUpdate.title || "").trim().slice(0, 140),
          repo: String(rawLastUpdate.repo || "").trim().slice(0, 120),
          path: String(rawLastUpdate.path || "").trim().slice(0, 160),
          url: /^https:\/\//i.test(rawUpdateUrl) ? rawUpdateUrl.slice(0, 250) : "",
          status: String(rawLastUpdate.status || "pushed").trim().slice(0, 24),
          at: rawLastUpdate.at ? String(rawLastUpdate.at).slice(0, 40) : null,
        }
      : null;
  // Tokens are strictly forbidden on Firestore profiles — keep non-secret metadata only.
  return {
    login,
    ...(avatarUrl ? { avatarUrl } : {}),
    ...(profileRepo ? { profileRepo } : {}),
    ...(defaultBranch ? { defaultBranch } : {}),
    progressRepoByTrack: repoByTrack,
    repoByTrack,
    autoPush: value.autoPush === true,
    privateRepos: value.privateRepos === true,
    ...(pagesUrl ? { pagesUrl } : {}),
    ...(pagesStatus ? { pagesStatus } : {}),
    lastSyncedAt,
    ...(lastUpdate ? { lastUpdate } : {}),
  };
}

export function hasFinishedOnboarding(profile = getProfile()) {
  return Boolean(profile?.onboarding?.done);
}

function safeProgressId(value, max = 120) {
  const text = String(value || "");
  return /^[a-z0-9][a-z0-9-]{0,119}$/.test(text) ? text.slice(0, max) : "";
}

function sanitizeLessonProgress(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const clean = {};
  for (const [topicId, entry] of Object.entries(value).slice(0, 32)) {
    const safeTopic = safeProgressId(topicId, 64);
    if (!safeTopic || !entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const completed = {};
    for (const [stepId, stamp] of Object.entries(entry.completed || {}).slice(0, 64)) {
      const safeStep = safeProgressId(stepId);
      if (safeStep) completed[safeStep] = String(stamp || "").slice(0, 40);
    }
    const next = {};
    if (safeProgressId(entry.currentStepId)) next.currentStepId = safeProgressId(entry.currentStepId);
    if (entry.startedAt) next.startedAt = String(entry.startedAt).slice(0, 40);
    if (entry.updatedAt) next.updatedAt = String(entry.updatedAt).slice(0, 40);
    if (Object.keys(completed).length) next.completed = completed;
    if (Object.keys(next).length) clean[safeTopic] = next;
  }
  return clean;
}

function mergeLessonProgress(localValue, remoteValue) {
  const local = sanitizeLessonProgress(localValue);
  const remote = sanitizeLessonProgress(remoteValue);
  const merged = { ...remote };
  for (const [topicId, localEntry] of Object.entries(local)) {
    const remoteEntry = remote[topicId];
    if (!remoteEntry) {
      merged[topicId] = localEntry;
      continue;
    }
    const localUpdated = Date.parse(localEntry.updatedAt || "") || 0;
    const remoteUpdated = Date.parse(remoteEntry.updatedAt || "") || 0;
    const preferLocal = localUpdated >= remoteUpdated;
    merged[topicId] = {
      ...remoteEntry,
      ...localEntry,
      completed: { ...(remoteEntry.completed || {}), ...(localEntry.completed || {}) },
      currentStepId: preferLocal
        ? localEntry.currentStepId || remoteEntry.currentStepId
        : remoteEntry.currentStepId || localEntry.currentStepId,
      startedAt: remoteEntry.startedAt || localEntry.startedAt,
      updatedAt: preferLocal ? localEntry.updatedAt || remoteEntry.updatedAt : remoteEntry.updatedAt || localEntry.updatedAt,
    };
  }
  return merged;
}

function normalizeStore(uid, raw) {
  const profile = raw?.profile || {};
  const fallback = emptyProfile({
    uid,
    email: profile.email || "",
    displayName: profile.displayName || "Learner",
    photoURL: profile.photoURL || "",
  });
  const merged = {
    ...fallback,
    ...profile,
    uid,
    heatmap: { ...(profile.heatmap || {}) },
    solvedByDifficulty: { easy: 0, medium: 0, hard: 0, ...(profile.solvedByDifficulty || {}) },
    lessonProgress: sanitizeLessonProgress(profile.lessonProgress),
    onboarding: sanitizeOnboarding(profile.onboarding),
    github: sanitizeGithub(profile.github),
    trackStats: profile.trackStats && typeof profile.trackStats === "object" && !Array.isArray(profile.trackStats)
      ? { ...profile.trackStats }
      : {},
  };
  const solved = raw?.solved && typeof raw.solved === "object" ? raw.solved : {};
  return {
    profile: merged,
    solved,
    activity: raw?.activity && typeof raw.activity === "object" ? raw.activity : {},
  };
}

function storeKey(uid) {
  return `${STORE_PREFIX}${uid}`;
}

function persistStore() {
  if (!active.user || !active.store) return;
  writeJSON(storeKey(active.user.uid), active.store);
}

function queueKey() {
  return `${QUEUE_PREFIX}${active.user?.uid || "anon"}`;
}

function readQueue() {
  return readJSON(queueKey(), []);
}

function persistQueue(queue) {
  writeJSON(queueKey(), queue);
}

function enqueue(op) {
  if (!active.user || isDemoMode()) return;
  const queue = readQueue();
  let next = queue.filter((item) => {
    if (item.kind !== op.kind) return true;
    if (op.kind === "profile") return false;
    if (op.kind === "solved") return item.problemId !== op.problemId;
    if (op.kind === "activity") return item.month !== op.month;
    return true;
  });
  next.push({ ...op, ts: Date.now() });
  if (next.length > 500) next = next.slice(-500);
  persistQueue(next);
  scheduleFlush();
}

function scheduleFlush(delay = 5000) {
  if (isDemoMode() || !active.user) return;
  clearTimeout(active.flushTimer);
  active.flushTimer = setTimeout(() => {
    flushQueue().catch(() => { });
  }, delay);
}

export async function loadFirestore() {
  if (isDemoMode()) return null;
  if (!firestorePromise) {
    firestorePromise = (async () => {
      const [{ app }, mod] = await Promise.all([
        loadFirebase(),
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`),
      ]);
      let db = null;
      if (typeof mod.initializeFirestore === "function" && typeof mod.persistentLocalCache === "function") {
        try {
          const tabManager = typeof mod.persistentMultipleTabManager === "function"
            ? mod.persistentMultipleTabManager()
            : undefined;
          db = mod.initializeFirestore(app, {
            localCache: mod.persistentLocalCache(tabManager ? { tabManager } : {}),
          });
        } catch {
          db = mod.getFirestore(app);
        }
      } else {
        db = mod.getFirestore(app);
      }
      return { db, mod };
    })().catch((error) => {
      firestorePromise = null;
      throw error;
    });
  }
  return firestorePromise;
}

export function warmupCloud() {
  if (isDemoMode()) return;
  loadFirebase().catch(() => {});
  loadFirestore().catch(() => {});
}

export function hasLocalStore(uid) {
  if (!uid) return false;
  const cached = readJSON(storeKey(uid), null);
  return Boolean(cached && typeof cached === "object" && cached.profile && cached.profile.uid === uid);
}

export function hydrateUserLocal(user) {
  if (!user) return null;
  setActiveUser(user);
  applyQueuedLocal();
  persistStore();
  return active.store?.profile || null;
}

export function setActiveUser(user) {
  if (!user) {
    active.user = null;
    active.store = null;
    active.hydrated = false;
    return null;
  }
  const applyAuthIdentity = () => {
    const profile = active.store.profile;
    const photoChanged = Boolean(user.photoURL) && user.photoURL !== profile.photoURL;
    profile.email = user.email || profile.email;
    profile.displayName = user.displayName || profile.displayName;
    profile.photoURL = user.photoURL || profile.photoURL || "";
    if (photoChanged && active.hydrated) queueProfile();
  };
  if (active.user?.uid === user.uid && active.store) {
    active.user = user;
    applyAuthIdentity();
    persistStore();
    return active.store.profile;
  }
  active.user = user;
  active.store = normalizeStore(user.uid, readJSON(storeKey(user.uid), null));
  active.hydrated = false;
  applyAuthIdentity();
  persistStore();
  attachSyncListeners();
  return active.store.profile;
}

export function getActiveUser() {
  return active.user;
}

export function getProfile() {
  return active.store?.profile || null;
}

export function isSolvedRecord(record) {
  return Boolean(record) && record.status !== "attempted";
}

function solvedRecordsOnly(records = {}) {
  return Object.fromEntries(Object.entries(records).filter(([, record]) => isSolvedRecord(record)));
}

export function getSolved() {
  return solvedRecordsOnly(active.store?.solved || {});
}

export function getAttempts() {
  return active.store?.solved || {};
}

export function getSolvedIds() {
  return Object.keys(getSolved());
}

export function isSolved(problemId) {
  return isSolvedRecord(active.store?.solved?.[problemId]);
}

function queueProfile() {
  if (!active.store) return;
  enqueue({ kind: "profile", profile: clone(active.store.profile) });
}

function queueActivity(month) {
  if (!active.store) return;
  const days = { ...(active.store.activity[month]?.days || {}) };
  enqueue({ kind: "activity", month, days });
}

function applyQueuedLocal() {
  if (!active.store) return;
  const queue = readQueue();
  for (const op of queue) {
    if (op.kind === "profile" && op.profile) {
      const current = active.store.profile;
      const incoming = op.profile;
      const heatmap = { ...(current.heatmap || {}), ...(incoming.heatmap || {}) };
      for (const key of Object.keys(heatmap)) {
        heatmap[key] = Math.max(Number(current.heatmap?.[key]) || 0, Number(incoming.heatmap?.[key]) || 0);
      }
      active.store.profile = {
        ...current,
        ...incoming,
        uid: active.user.uid,
        photoURL: active.user.photoURL || incoming.photoURL || current.photoURL || "",
        heatmap,
        totalSolved: Math.max(Number(current.totalSolved) || 0, Number(incoming.totalSolved) || 0),
        longestStreak: Math.max(Number(current.longestStreak) || 0, Number(incoming.longestStreak) || 0),
        solvedByDifficulty: {
          easy: Math.max(Number(current.solvedByDifficulty?.easy) || 0, Number(incoming.solvedByDifficulty?.easy) || 0),
          medium: Math.max(Number(current.solvedByDifficulty?.medium) || 0, Number(incoming.solvedByDifficulty?.medium) || 0),
          hard: Math.max(Number(current.solvedByDifficulty?.hard) || 0, Number(incoming.solvedByDifficulty?.hard) || 0),
        },
        lessonProgress: mergeLessonProgress(current.lessonProgress, incoming.lessonProgress),
      };
    } else if (op.kind === "solved" && op.record) {
      const current = active.store.solved[op.problemId] || {};
      active.store.solved[op.problemId] = {
        ...current,
        ...op.record,
        attempts: Math.max(Number(current.attempts) || 0, Number(op.record.attempts) || 0),
      };
    } else if (op.kind === "activity" && op.month) {
      if (!active.store.activity[op.month]) active.store.activity[op.month] = { days: {} };
      const days = active.store.activity[op.month].days || {};
      for (const [key, value] of Object.entries(op.days || {})) {
        days[key] = Math.max(Number(days[key]) || 0, Number(value) || 0);
      }
      active.store.activity[op.month].days = days;
    } else if (op.kind === "reset") {
      active.store.solved = {};
      active.store.activity = {};
      if (op.profile) active.store.profile = { ...op.profile, uid: active.user.uid };
    }
  }
}

function registerDemoUsername(username, uid) {
  const registry = readJSON(DEMO_USERNAMES_KEY, {});
  const existing = registry[username];
  if (existing && existing !== uid) return false;
  registry[username] = uid;
  writeJSON(DEMO_USERNAMES_KEY, registry);
  return true;
}

function demoUsernameAvailable(username) {
  const registry = readJSON(DEMO_USERNAMES_KEY, {});
  return !registry[username] || registry[username] === active.user?.uid;
}

async function cloudUsernameAvailable(username) {
  const client = await loadFirestore();
  if (!client) return demoUsernameAvailable(username);
  const snap = await client.mod.getDoc(client.mod.doc(client.db, "usernames", username));
  if (!snap.exists()) return true;
  return snap.data().uid === active.user?.uid;
}

export async function isUsernameAvailable(username) {
  const normalized = String(username || "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,23}$/.test(normalized)) return false;
  if (isDemoMode()) return demoUsernameAvailable(normalized);
  try {
    return await cloudUsernameAvailable(normalized);
  } catch {
    return false;
  }
}

async function reserveUsername(username) {
  if (!active.user) return false;
  if (isDemoMode()) return registerDemoUsername(username, active.user.uid);
  try {
    const client = await loadFirestore();
    if (!client) return false;
    const ref = client.mod.doc(client.db, "usernames", username);
    const snap = await client.mod.getDoc(ref);
    if (snap.exists() && snap.data().uid !== active.user.uid) return false;
    await client.mod.setDoc(
      ref,
      { uid: active.user.uid, username, createdAt: snap.exists() ? snap.data().createdAt || new Date().toISOString() : new Date().toISOString() },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

async function ensureUsername({ verifyRegistry = false } = {}) {
  if (!active.user || !active.store) return;
  const profile = active.store.profile;
  if (profile.username) {
    if (verifyRegistry) {
      await reserveUsername(String(profile.username).trim().toLowerCase());
    }
    return profile.username;
  }
  let candidate = baseUsername(active.user);
  let changed = true;

  for (let attempt = 0; attempt < 6; attempt += 1) {
    let available = true;
    try {
      available = isDemoMode()
        ? demoUsernameAvailable(candidate)
        : await cloudUsernameAvailable(candidate);
    } catch {
      available = true;
    }
    if (available) break;
    candidate = `${baseUsername(active.user)}${attempt === 0 ? "" : `-${attempt + 1}`}`.slice(0, 24);
    changed = true;
  }

  profile.username = candidate;
  queueProfile();
  if (changed) {
    await reserveUsername(candidate);
    persistStore();
  }
  return profile.username;
}

export async function ensurePublicUsername() {
  if (!active.store?.profile) return "";
  await ensureUsername({ verifyRegistry: true });
  return active.store.profile.username || "";
}

async function mergeRemote() {
  if (!active.user || !active.store) return { remoteHasUsername: false, changed: false };
  try {
    const client = await loadFirestore();
    if (!client) return { remoteHasUsername: false, changed: false };
    const { db, mod } = client;
    const uid = active.user.uid;
    const userRef = mod.doc(db, "users", uid);
    const prevSig = JSON.stringify({
      displayName: active.store.profile.displayName || "",
      username: active.store.profile.username || "",
      totalSolved: Number(active.store.profile.totalSolved) || 0,
      solvedCount: Object.keys(active.store.solved || {}).length,
      lessonProgress: active.store.profile.lessonProgress || {},
      onboarding: active.store.profile.onboarding || null,
      heatmapCount: Object.values(active.store.profile.heatmap || {}).reduce((s, v) => s + (Number(v) || 0), 0),
    });

    const [snap, solvedSnap] = await Promise.all([
      mod.getDoc(userRef),
      mod.getDocs(mod.collection(db, "users", uid, "solved")),
    ]);
    const local = active.store;
    const remotePhoto = snap.exists() ? String(snap.data()?.photoURL || "") : "";
    const remoteHasUsername = Boolean(snap.exists() && snap.data()?.username);

    let lessonChanged = false;
    if (snap.exists()) {
      const remote = snap.data() || {};
      const mergedHeatmap = { ...(remote.heatmap || {}), ...(local.profile.heatmap || {}) };
      for (const [key, value] of Object.entries(remote.heatmap || {})) {
        mergedHeatmap[key] = Math.max(Number(mergedHeatmap[key]) || 0, Number(value) || 0);
      }
      const mergedLesson = mergeLessonProgress(local.profile.lessonProgress, remote.lessonProgress);
      lessonChanged = JSON.stringify(mergedLesson) !== JSON.stringify(sanitizeLessonProgress(remote.lessonProgress));
      active.store.profile = {
        ...local.profile,
        ...remote,
        uid,
        email: active.user.email || remote.email || local.profile.email,
        displayName: active.user.displayName || remote.displayName || local.profile.displayName,
        photoURL: active.user.photoURL || remote.photoURL || local.profile.photoURL || "",
        heatmap: mergedHeatmap,
        solvedByDifficulty: { easy: 0, medium: 0, hard: 0, ...(remote.solvedByDifficulty || {}), ...(local.profile.solvedByDifficulty || {}) },
        totalSolved: Math.max(Number(remote.totalSolved) || 0, Number(local.profile.totalSolved) || 0),
        lessonProgress: mergedLesson,
      };
    }

    solvedSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const problemId = data.problemId || docSnap.id;
      const localRecord = active.store.solved[problemId];
      if (!localRecord) {
        active.store.solved[problemId] = { ...data, problemId };
      } else if (isSolvedRecord(data) && !isSolvedRecord(localRecord)) {
        active.store.solved[problemId] = {
          ...localRecord,
          ...data,
          problemId,
          attempts: Math.max(Number(localRecord.attempts) || 0, Number(data.attempts) || 0),
        };
      }
    });

    applyQueuedLocal();

    const solvedOnly = Object.values(active.store.solved).filter(isSolvedRecord);
    const solvedCount = solvedOnly.length;
    active.store.profile.totalSolved = Math.max(active.store.profile.totalSolved, solvedCount);
    for (const record of solvedOnly) {
      const difficulty = record.difficulty || "easy";
      if (!["easy", "medium", "hard"].includes(difficulty)) continue;
      active.store.profile.solvedByDifficulty[difficulty] = Math.max(
        Number(active.store.profile.solvedByDifficulty[difficulty]) || 0,
        solvedOnly.filter((item) => (item.difficulty || "easy") === difficulty).length
      );
    }

    if (!snap.exists()) {
      active.store.profile.createdAt = active.store.profile.createdAt || new Date().toISOString();
      queueProfile();
    } else if ((active.user.photoURL && active.user.photoURL !== remotePhoto) || lessonChanged) {
      queueProfile();
    }
    persistStore();
    const nextSig = JSON.stringify({
      displayName: active.store.profile.displayName || "",
      username: active.store.profile.username || "",
      totalSolved: Number(active.store.profile.totalSolved) || 0,
      solvedCount: Object.keys(active.store.solved || {}).length,
      lessonProgress: active.store.profile.lessonProgress || {},
      onboarding: active.store.profile.onboarding || null,
      heatmapCount: Object.values(active.store.profile.heatmap || {}).reduce((s, v) => s + (Number(v) || 0), 0),
    });
    return { remoteHasUsername, changed: prevSig !== nextSig };
  } catch (error) {
    console.warn("EXIOMATE: running from local cache because cloud sync is unavailable.", error);
    return { remoteHasUsername: false, changed: false };
  }
}

export async function loadUserData(user) {
  setActiveUser(user);
  if (!active.user) return null;
  if (!active.hydrated) {
    if (!active.loading) {
      active.loading = (async () => {
        if (isDemoMode()) {
          await ensureUsername();
          active.hydrated = true;
        } else {
          const mergeResult = await mergeRemote();
          if (!active.store.profile.username || !mergeResult?.remoteHasUsername) {
            try {
              await ensureUsername();
            } catch (error) {
              console.warn("EXIOMATE: username reservation deferred.", error);
            }
          }
          active.hydrated = true;
          await flushQueue();
          if (mergeResult?.changed && typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("algoverse:synced", {
                detail: { profile: active.store.profile, changed: true },
              })
            );
          }
        }
      })().finally(() => {
        active.loading = null;
      });
    }
    await active.loading;
  }
  return active.store.profile;
}

export async function saveProfile(partial = {}) {
  if (!active.store) throw new Error("You are signed out.");
  const allowed = ["displayName", "bio", "public", "companionHints", "lessonProgress", "onboarding", "github"];
  for (const key of allowed) {
    if (key in partial) {
      if (key === "onboarding") active.store.profile.onboarding = sanitizeOnboarding(partial.onboarding);
      else if (key === "github") active.store.profile.github = sanitizeGithub(partial.github);
      else active.store.profile[key] = partial[key];
    }
  }
  active.store.profile.lessonProgress = sanitizeLessonProgress(active.store.profile.lessonProgress);
  if (typeof active.store.profile.bio === "string") active.store.profile.bio = active.store.profile.bio.slice(0, 160);
  if (typeof active.store.profile.displayName === "string") {
    active.store.profile.displayName = active.store.profile.displayName.trim().slice(0, 40) || "Learner";
  }
  active.store.profile.updatedAt = new Date().toISOString();
  persistStore();
  queueProfile();
  return active.store.profile;
}

export async function changeUsername(nextUsername) {
  if (!active.store) throw new Error("You are signed out.");
  const normalized = String(nextUsername || "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,23}$/.test(normalized)) {
    throw new Error("Usernames are 3–24 lowercase letters, numbers, or hyphens.");
  }
  const previous = active.store.profile.username;
  if (normalized === previous) return active.store.profile;
  const available = await isUsernameAvailable(normalized);
  if (!available) throw new Error("That username is already taken.");
  active.store.profile.username = normalized;
  active.store.profile.updatedAt = new Date().toISOString();
  await reserveUsername(normalized);
  if (previous) {
    if (isDemoMode()) {
      const registry = readJSON(DEMO_USERNAMES_KEY, {});
      if (registry[previous] === active.user.uid) delete registry[previous];
      writeJSON(DEMO_USERNAMES_KEY, registry);
    } else {
      try {
        const client = await loadFirestore();
        if (client) await client.mod.deleteDoc(client.mod.doc(client.db, "usernames", previous));
      } catch {
        /* old username cleanup is best-effort */
      }
    }
  }
  persistStore();
  queueProfile();
  return active.store.profile;
}

export function recordActivity(dateKey = todayKey(), delta = 1) {
  if (!active.store) return null;
  const profile = active.store.profile;
  const key = typeof dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : todayKey();
  const previous = profile.lastActiveDate;
  profile.heatmap[key] = (Number(profile.heatmap[key]) || 0) + Math.max(0, Number(delta) || 1);
  if (previous !== key) {
    const nextStreak = previous && shiftDateKey(previous, 1) === key ? (Number(profile.currentStreak) || 0) + 1 : 1;
    profile.currentStreak = nextStreak;
    profile.longestStreak = Math.max(Number(profile.longestStreak) || 0, nextStreak);
    profile.lastActiveDate = key;
  }
  profile.updatedAt = new Date().toISOString();
  const month = monthKeyOf(key);
  if (!active.store.activity[month]) active.store.activity[month] = { days: {} };
  active.store.activity[month].days[key] = profile.heatmap[key];
  persistStore();
  queueActivity(month);
  queueProfile();
  return profile;
}

export function recordAttempt(problem, { language = "python", runtimeMs = null } = {}) {
  if (!active.store || !problem) return null;
  const problemId = problem.id;
  const attemptedAt = new Date().toISOString();
  const existing = active.store.solved[problemId];
  const record = existing
    ? {
      ...existing,
      language,
      status: isSolvedRecord(existing) ? "solved" : "attempted",
      attempts: (Number(existing.attempts) || 0) + 1,
      firstAttemptAt: existing.firstAttemptAt || existing.firstSolvedAt || existing.solvedAt || attemptedAt,
      lastAttemptAt: attemptedAt,
    }
    : {
      problemId,
      topicId: problem.topicId,
      title: problem.title,
      difficulty: problem.difficulty || "easy",
      language,
      status: "attempted",
      attempts: 1,
      hintsUsed: 0,
      firstAttemptAt: attemptedAt,
      lastAttemptAt: attemptedAt,
    };
  applyBestRuntime(record, runtimeMs);
  active.store.solved[problemId] = record;
  recordActivity(todayKey());
  persistStore();
  enqueue({ kind: "solved", problemId, record });
  scheduleFlush();
  return record;
}

export async function recordSolve(problem, { language = "python", hintsUsed = 0, runtimeMs = null } = {}) {
  if (!active.store || !problem) throw new Error("You are signed out.");
  if (!active.hydrated) await loadUserData(active.user);
  const problemId = problem.id;
  const solvedAt = new Date().toISOString();
  const existing = active.store.solved[problemId];
  if (isSolvedRecord(existing)) {
    const updated = {
      ...existing,
      status: "solved",
      language,
      attempts: (Number(existing.attempts) || 0) + 1,
      firstSolvedAt: existing.firstSolvedAt || existing.solvedAt || solvedAt,
      lastAttemptAt: solvedAt,
    };
    applyBestRuntime(updated, runtimeMs);
    active.store.solved[problemId] = updated;
    refreshTrackStats(problem.track || "dsa");
    recordActivity(todayKey());
    persistStore();
    enqueue({ kind: "solved", problemId, record: updated });
    scheduleFlush();
    return { alreadySolved: true, profile: active.store.profile, record: updated };
  }
  const record = {
    problemId,
    topicId: problem.topicId,
    title: problem.title,
    difficulty: problem.difficulty || "easy",
    language,
    status: "solved",
    attempts: (Number(existing?.attempts) || 0) + 1,
    hintsUsed: Math.max(0, Number(hintsUsed) || 0),
    firstAttemptAt: existing?.firstAttemptAt || existing?.lastAttemptAt || solvedAt,
    firstSolvedAt: solvedAt,
    lastAttemptAt: solvedAt,
    solvedAt,
  };
  applyBestRuntime(record, runtimeMs);
  active.store.solved[problemId] = record;
  const profile = active.store.profile;
  profile.totalSolved = (Number(profile.totalSolved) || 0) + 1;
  const difficulty = record.difficulty;
  profile.solvedByDifficulty[difficulty] = (Number(profile.solvedByDifficulty[difficulty]) || 0) + 1;
  refreshTrackStats(problem.track || "dsa");
  recordActivity(todayKey());
  persistStore();
  enqueue({ kind: "solved", problemId, record });
  scheduleFlush();
  return { alreadySolved: false, profile, record };
}

export function recordHintUsage(count = 1) {
  if (!active.store) return null;
  active.store.profile.companionHints = (Number(active.store.profile.companionHints) || 0) + Math.max(0, Number(count) || 1);
  persistStore();
  queueProfile();
  return active.store.profile;
}

export function currentStreakFromHeatmap(heatmap = active.store?.profile?.heatmap || {}) {
  let cursor = todayKey();
  if (!Number(heatmap[cursor])) cursor = shiftDateKey(cursor, -1);
  let streak = 0;
  while (Number(heatmap[cursor]) > 0) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function streakInfo() {
  if (!active.store) return { current: 0, longest: 0, lastActiveDate: null };
  const profile = active.store.profile;
  return {
    current: currentStreakFromHeatmap(profile.heatmap),
    longest: Math.max(Number(profile.longestStreak) || 0, currentStreakFromHeatmap(profile.heatmap)),
    lastActiveDate: profile.lastActiveDate,
  };
}

export function heatmapCounts() {
  return { ...(active.store?.profile?.heatmap || {}) };
}

export async function flushQueue() {
  clearTimeout(active.flushTimer);
  if (isDemoMode() || !active.user) return false;
  if (active.flushing) return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  const queue = readQueue();
  if (!queue.length) return true;
  active.flushing = true;
  try {
    const client = await loadFirestore();
    if (!client) return false;
    const { db, mod } = client;
    const batch = mod.writeBatch(db);
    for (const op of queue) {
      if (op.kind === "profile") {
        batch.set(mod.doc(db, "users", active.user.uid), op.profile, { merge: true });
      } else if (op.kind === "solved") {
        batch.set(mod.doc(db, "users", active.user.uid, "solved", op.problemId), op.record, { merge: true });
      } else if (op.kind === "activity") {
        batch.set(mod.doc(db, "users", active.user.uid, "activity", op.month), { days: op.days, updatedAt: new Date().toISOString() }, { merge: true });
      } else if (op.kind === "reset") {
        for (const problemId of op.solvedIds || []) {
          batch.delete(mod.doc(db, "users", active.user.uid, "solved", problemId));
        }
        for (const month of op.months || []) {
          batch.delete(mod.doc(db, "users", active.user.uid, "activity", month));
        }
        batch.set(mod.doc(db, "users", active.user.uid), op.profile, { merge: true });
      }
    }
    await batch.commit();
    const cutoff = queue[queue.length - 1].ts;
    persistQueue(readQueue().filter((item) => item.ts > cutoff));
    if (readQueue().length) scheduleFlush(2000);
    return true;
  } catch (error) {
    console.warn("EXIOMATE: sync queued for later.", error);
    scheduleFlush(15000);
    return false;
  } finally {
    active.flushing = false;
  }
}

function attachSyncListeners() {
  if (active.listeners || isDemoMode()) return;
  active.listeners = true;
  window.addEventListener("online", () => flushQueue().catch(() => { }));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushQueue().catch(() => { });
  });
  window.addEventListener("pagehide", () => {
    flushQueue().catch(() => { });
  });
}

export async function resetProgress() {
  if (!active.store) throw new Error("You are signed out.");
  const keep = active.store.profile;
  const resetProfile = {
    ...emptyProfile({
      uid: keep.uid,
      email: keep.email,
      displayName: keep.displayName,
      photoURL: keep.photoURL,
      createdAt: keep.createdAt,
    }),
    username: keep.username,
    bio: keep.bio,
    public: keep.public,
  };
  const solvedIds = Object.keys(active.store.solved);
  const months = Object.keys(active.store.activity);
  active.store.solved = {};
  active.store.activity = {};
  active.store.profile = resetProfile;
  persistStore();
  if (!isDemoMode()) {
    enqueue({ kind: "reset", solvedIds, months, profile: resetProfile });
    await flushQueue();
  }
  return resetProfile;
}

export function refreshTrackStats(trackId = "dsa") {
  if (!active.store) return null;
  const track = getTrack(trackId);
  if (!track) return null;
  const byDifficulty = { easy: 0, medium: 0, hard: 0 };
  let solved = 0;
  for (const record of Object.values(active.store.solved)) {
    if (!isSolvedRecord(record)) continue;
    const problem = track.problems.find((item) => item.id === record.problemId);
    if (!problem) continue;
    solved += 1;
    const difficulty = String(problem.difficulty || "easy").toLowerCase();
    if (difficulty in byDifficulty) byDifficulty[difficulty] += 1;
  }
  const stats = {
    solved,
    byDifficulty,
    lastActiveAt: new Date().toISOString(),
    percent: track.problems.length ? Math.round((solved / track.problems.length) * 100) : 0,
  };
  active.store.profile.trackStats = { ...(active.store.profile.trackStats || {}), [trackId]: stats };
  return stats;
}

function applyBestRuntime(record, runtimeMs) {
  const runtime = Number(runtimeMs);
  if (!Number.isFinite(runtime) || runtime <= 0) return;
  const previous = Number(record.bestRuntimeMs);
  record.bestRuntimeMs = Number.isFinite(previous) && previous > 0 ? Math.min(previous, Math.round(runtime)) : Math.round(runtime);
}

function sanitizePublicSolved(records = []) {
  const list = Array.isArray(records) ? records : Object.values(records || {});
  return list
    .filter((record) => record && record.problemId)
    .map((record) => ({
      problemId: record.problemId,
      topicId: record.topicId || "",
      title: record.title || record.problemId,
      difficulty: ["easy", "medium", "hard"].includes(record.difficulty) ? record.difficulty : "easy",
      language: record.language || "python",
      status: record.status === "attempted" ? "attempted" : "solved",
      attempts: Number(record.attempts) || 0,
      hintsUsed: Number(record.hintsUsed) || 0,
      ...(Number(record.bestRuntimeMs) > 0 ? { bestRuntimeMs: Number(record.bestRuntimeMs) } : {}),
      solvedAt: record.solvedAt || record.firstSolvedAt || null,
      lastAttemptAt: record.lastAttemptAt || record.solvedAt || null,
    }))
    .sort((a, b) => new Date(b.solvedAt || b.lastAttemptAt || 0) - new Date(a.solvedAt || a.lastAttemptAt || 0));
}

function sanitizePublic(profile = {}, solvedRecords = []) {
  return {
    uid: profile.uid || "",
    displayName: profile.displayName || "Learner",
    photoURL: profile.photoURL || "",
    username: profile.username || "",
    bio: profile.bio || "",
    public: Boolean(profile.public),
    createdAt: profile.createdAt || null,
    updatedAt: profile.updatedAt || null,
    heatmap: profile.heatmap || {},
    totalSolved: Number(profile.totalSolved) || 0,
    solvedByDifficulty: { easy: 0, medium: 0, hard: 0, ...(profile.solvedByDifficulty || {}) },
    currentStreak: Number(profile.currentStreak) || 0,
    longestStreak: Number(profile.longestStreak) || 0,
    lastActiveDate: profile.lastActiveDate || null,
    trackStats: profile.trackStats && typeof profile.trackStats === "object" ? profile.trackStats : {},
    tracks: Array.isArray(profile.onboarding?.tracks) ? profile.onboarding.tracks : [],
    solved: sanitizePublicSolved(solvedRecords),
  };
}

function demoPublicProfile(identifier, { byUsername = false } = {}) {
  const clean = String(identifier || "").trim().toLowerCase();
  let found = null;
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(STORE_PREFIX)) continue;
      const data = readJSON(key, null);
      const profile = data?.profile;
      if (!profile) continue;
      const matches = byUsername
        ? String(profile.username).toLowerCase() === clean
        : String(profile.uid) === identifier;
      if (matches) {
        found = { profile, solved: data?.solved || {} };
        break;
      }
    }
  } catch {
    found = null;
  }
  if (!found) throw new Error("Profile not found.");
  if (!found.profile.public) throw new Error("This profile is private.");
  return sanitizePublic(found.profile, Object.values(found.solved));
}

export async function getPublicProfile(identifier, { byUsername = false } = {}) {
  const clean = String(identifier || "").trim();
  if (!clean) throw new Error("No profile specified.");
  if (isDemoMode()) return demoPublicProfile(clean, { byUsername });
  const client = await loadFirestore();
  const { db, mod } = client;
  let uid = clean;
  if (byUsername) {
    const nameSnap = await mod.getDoc(mod.doc(db, "usernames", clean.toLowerCase()));
    if (!nameSnap.exists()) throw new Error("Profile not found.");
    uid = nameSnap.data().uid;
  }
  let snap;
  try {
    snap = await mod.getDoc(mod.doc(db, "users", uid));
  } catch (error) {
    if (/permission|insufficient/i.test(`${error?.code || ""} ${error?.message || ""}`)) {
      throw new Error("This profile is private.");
    }
    throw error;
  }
  if (!snap.exists()) throw new Error("Profile not found.");
  const profile = { ...snap.data(), uid: snap.id };
  if (!profile.public) throw new Error("This profile is private.");
  const solvedRecords = [];
  try {
    const solvedSnap = await mod.getDocs(mod.collection(db, "users", snap.id, "solved"));
    solvedSnap.forEach((docSnap) => {
      const data = docSnap.data();
      solvedRecords.push({ ...data, problemId: data.problemId || docSnap.id });
    });
  } catch (error) {
    console.warn("EXIOMATE: solved list is unavailable for this profile.", error);
  }
  return sanitizePublic(profile, solvedRecords);
}

export function exportData() {
  if (!active.store) return null;
  return clone({ profile: active.store.profile, solved: active.store.solved, activity: active.store.activity });
}

export function hasPendingSync() {
  return readQueue().length > 0;
}

export async function syncNow() {
  if (!active.store) return false;
  persistStore();
  return flushQueue();
}
