import { FIREBASE_VERSION, firebaseConfig, isDemoMode } from "./firebase-config.js?v=20261211c";

const SESSION_KEY = "algoverse:demo-session";
const ACCOUNTS_KEY = "algoverse:demo-accounts";
const AUTH_CACHE_KEY = "algoverse:auth-cache";

let firebasePromise = null;
let authCacheListenerBound = false;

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
    /* storage can be unavailable in private windows */
  }
}

function saveAuthCache(user) {
  if (!user || user.demo || isDemoMode()) return;
  writeJSON(AUTH_CACHE_KEY, {
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || "Learner",
    photoURL: user.photoURL || "",
    createdAt: user.createdAt || null,
    demo: false,
    ts: Date.now(),
  });
}

function clearAuthCache() {
  try {
    localStorage.removeItem(AUTH_CACHE_KEY);
  } catch {
    /* ignore */
  }
}

export function getCachedUser() {
  if (isDemoMode()) return getDemoSession();
  const cached = readJSON(AUTH_CACHE_KEY, null);
  if (!cached || typeof cached.uid !== "string" || !cached.uid) return null;
  return {
    uid: cached.uid,
    email: cached.email || "",
    displayName: cached.displayName || (cached.email ? cached.email.split("@")[0] : "Learner"),
    photoURL: cached.photoURL || "",
    demo: false,
    createdAt: cached.createdAt || null,
  };
}

export function isDemo() {
  return isDemoMode();
}

export async function loadFirebase() {
  if (isDemoMode()) return null;
  if (!firebasePromise) {
    firebasePromise = (async () => {
      const [appMod, authMod] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-auth.js`),
      ]);
      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
      const auth = authMod.getAuth(app);
      try {
        await authMod.setPersistence(auth, authMod.browserLocalPersistence);
      } catch {
        /* persistence unavailable; session auth still works */
      }
      if (!authCacheListenerBound) {
        authCacheListenerBound = true;
        authMod.onAuthStateChanged(auth, (rawUser) => {
          if (rawUser) saveAuthCache(mapUser(rawUser));
          else clearAuthCache();
        });
      }
      return { app, auth, api: authMod };
    })().catch((error) => {
      firebasePromise = null;
      throw error;
    });
  }
  return firebasePromise;
}

export function mapUser(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || (user.email ? user.email.split("@")[0] : "Learner"),
    photoURL: user.photoURL || "",
    demo: false,
    createdAt: user.metadata?.creationTime || null,
  };
}

function mapDemoSession(session) {
  if (!session) return null;
  return {
    uid: session.uid,
    email: session.email,
    displayName: session.displayName,
    photoURL: "",
    demo: true,
    createdAt: session.createdAt || null,
  };
}

function notifyAuth() {
  window.dispatchEvent(new CustomEvent("algoverse:auth"));
}

export function getDemoSession() {
  return mapDemoSession(readJSON(SESSION_KEY, null));
}

export async function getCurrentUser() {
  if (isDemoMode()) return getDemoSession();
  try {
    const { auth } = await loadFirebase();
    return mapUser(auth.currentUser);
  } catch {
    return null;
  }
}

export async function verifyAuthStatus(timeout = 9000) {
  if (isDemoMode()) {
    const demoUser = getDemoSession();
    return { status: demoUser ? "authenticated" : "signed-out", user: demoUser };
  }
  let loaded;
  try {
    loaded = await loadFirebase();
  } catch {
    return { status: "unavailable", user: null };
  }
  const { auth, api } = loaded;
  if (auth.currentUser) {
    const mapped = mapUser(auth.currentUser);
    saveAuthCache(mapped);
    return { status: "authenticated", user: mapped };
  }
  return await new Promise((resolve) => {
    let settled = false;
    let unsubscribe = () => {};
    const finish = (status, rawUser) => {
      if (settled) return;
      settled = true;
      unsubscribe();
      const mapped = mapUser(rawUser);
      if (status === "authenticated" && mapped) saveAuthCache(mapped);
      else if (status === "signed-out") clearAuthCache();
      resolve({ status, user: mapped });
    };
    const timer = setTimeout(() => {
      if (auth.currentUser) finish("authenticated", auth.currentUser);
      else finish("unavailable", null);
    }, timeout);
    unsubscribe = api.onAuthStateChanged(
      auth,
      (user) => {
        clearTimeout(timer);
        if (user) finish("authenticated", user);
        else finish("signed-out", null);
      },
      () => {
        clearTimeout(timer);
        finish("unavailable", null);
      }
    );
  });
}

export async function waitForAuth(timeout = 9000) {
  const result = await verifyAuthStatus(timeout);
  return result.user;
}

export function subscribeAuth(callback) {
  if (typeof callback !== "function") return () => {};
  if (isDemoMode()) {
    callback(getDemoSession());
    const handler = () => callback(getDemoSession());
    window.addEventListener("algoverse:auth", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("algoverse:auth", handler);
      window.removeEventListener("storage", handler);
    };
  }
  let unsubscribe = () => {};
  let cancelled = false;
  loadFirebase()
    .then(({ auth, api }) => {
      if (cancelled) return;
      unsubscribe = api.onAuthStateChanged(auth, (user) => callback(mapUser(user)));
    })
    .catch(() => callback(null));
  return () => {
    cancelled = true;
    unsubscribe();
  };
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

async function hashPassword(password, salt) {
  const text = `${salt}:${password}`;
  if (globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `fallback-${(hash >>> 0).toString(16)}`;
}

function randomSalt() {
  if (globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(12);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  return Math.random().toString(36).slice(2);
}

async function demoSignUp(email, password, displayName) {
  const accounts = readJSON(ACCOUNTS_KEY, {});
  if (accounts[email]) {
    throw new Error("An account with this email already exists.");
  }
  const salt = randomSalt();
  const uid = `demo-${(await hashPassword(email, "uid")).slice(0, 12)}`;
  accounts[email] = {
    uid,
    email,
    displayName: displayName || email.split("@")[0],
    salt,
    hash: await hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };
  writeJSON(ACCOUNTS_KEY, accounts);
  const session = {
    uid,
    email,
    displayName: accounts[email].displayName,
    createdAt: accounts[email].createdAt,
  };
  writeJSON(SESSION_KEY, session);
  notifyAuth();
  return mapDemoSession(session);
}

async function demoSignIn(email, password) {
  const accounts = readJSON(ACCOUNTS_KEY, {});
  const account = accounts[email];
  if (!account) throw new Error("No account found with this email.");
  const hash = await hashPassword(password, account.salt);
  if (hash !== account.hash) throw new Error("Incorrect password. Try again.");
  const session = {
    uid: account.uid,
    email: account.email,
    displayName: account.displayName,
    createdAt: account.createdAt,
  };
  writeJSON(SESSION_KEY, session);
  notifyAuth();
  return mapDemoSession(session);
}

function friendlyAuthError(error) {
  const code = error?.code || "";
  const map = {
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/invalid-email": "That email address is not valid.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password. Try again.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Use a password with at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Wait a minute and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/operation-not-allowed": "This sign-in method is not enabled in this Firebase project.",
    "auth/popup-closed-by-user": "Sign-in popup was cancelled.",
    "auth/cancelled-popup-request": "Sign-in popup was cancelled.",
    "auth/popup-blocked": "Your browser blocked the sign-in popup. Allow popups and try again.",
    "auth/redirect-cancelled-by-user": "Sign-in was cancelled.",
    "auth/operation-not-supported-in-this-environment": "Popup sign-in is not supported in this browser. Try a different browser.",
    "auth/unauthorized-domain": "This domain is not authorized for sign-in in Firebase. Add it under Authentication > Settings > Authorized domains.",
    "auth/account-exists-with-different-credential": "An account already exists with this email using another sign-in method. Sign in with email and password instead.",
    "auth/user-disabled": "This account has been disabled.",
  };
  return new Error(map[code] || error?.message || "Authentication failed. Try again.");
}

function validate(email, password, displayName) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }
  if (!password || password.length < 6) {
    throw new Error("Use a password with at least 6 characters.");
  }
  if (displayName !== undefined && displayName !== null && !String(displayName).trim()) {
    throw new Error("Tell us your name so your profile feels personal.");
  }
}

export async function signUp(email, password, displayName) {
  const normalized = normalizeEmail(email);
  const name = String(displayName || "").trim();
  validate(normalized, password, name);
  if (isDemoMode()) return demoSignUp(normalized, password, name);
  try {
    const { auth, api } = await loadFirebase();
    const credential = await api.createUserWithEmailAndPassword(auth, normalized, password);
    if (credential.user && name) {
      await api.updateProfile(credential.user, { displayName: name });
    }
    const mapped = mapUser(credential.user);
    saveAuthCache(mapped);
    return mapped;
  } catch (error) {
    throw friendlyAuthError(error);
  }
}

export async function signIn(email, password) {
  const normalized = normalizeEmail(email);
  if (!normalized || !password) throw new Error("Enter your email and password.");
  if (isDemoMode()) return demoSignIn(normalized, password);
  try {
    const { auth, api } = await loadFirebase();
    const credential = await api.signInWithEmailAndPassword(auth, normalized, password);
    const mapped = mapUser(credential.user);
    saveAuthCache(mapped);
    return mapped;
  } catch (error) {
    throw friendlyAuthError(error);
  }
}

export async function signInWithGoogle() {
  if (isDemoMode()) {
    throw new Error("Google sign-in is unavailable in local demo mode. Configure Firebase to enable it.");
  }
  try {
    const { auth, api } = await loadFirebase();
    const provider = new api.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const credential = await api.signInWithPopup(auth, provider);
      const mapped = mapUser(credential.user);
      saveAuthCache(mapped);
      return { redirecting: false, user: mapped };
    } catch (error) {
      const code = error?.code || "";
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        await api.signInWithRedirect(auth, provider);
        return { redirecting: true, user: null };
      }
      throw error;
    }
  } catch (error) {
    throw friendlyAuthError(error);
  }
}

export async function completeGoogleRedirect() {
  if (isDemoMode()) return null;
  try {
    const { auth, api } = await loadFirebase();
    if (typeof api.getRedirectResult !== "function") return null;
    const result = await api.getRedirectResult(auth);
    const mapped = result?.user ? mapUser(result.user) : null;
    if (mapped) saveAuthCache(mapped);
    return mapped;
  } catch (error) {
    const code = error?.code || "";
    if (code === "auth/no-auth-event" || code === "auth/null-user") return null;
    throw friendlyAuthError(error);
  }
}

export async function linkOrSignInGitHub({ allowPrivateRepos = false, includeWorkflowScope = true } = {}) {
  if (isDemoMode()) {
    throw new Error("GitHub OAuth popup is unavailable in local demo mode. Use a fine-grained Personal Access Token below.");
  }
  try {
    const { auth, api } = await loadFirebase();
    const provider = new api.GithubAuthProvider();
    provider.addScope("public_repo");
    if (allowPrivateRepos) provider.addScope("repo");
    if (includeWorkflowScope) provider.addScope("workflow");
    provider.setCustomParameters({ allow_signup: "true" });

    let result;
    if (auth.currentUser) {
      try {
        result = await api.linkWithPopup(auth.currentUser, provider);
      } catch (linkErr) {
        if (linkErr?.code === "auth/provider-already-linked") {
          result = await api.reauthenticateWithPopup(auth.currentUser, provider);
        } else {
          throw linkErr;
        }
      }
    } else {
      result = await api.signInWithPopup(auth, provider);
    }

    const credential = api.GithubAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken || "";
    const additional = typeof api.getAdditionalUserInfo === "function" ? api.getAdditionalUserInfo(result) : null;
    const loginHint = additional?.username || additional?.profile?.login || "";
    const avatarHint = additional?.profile?.avatar_url || result?.user?.photoURL || "";
    const mapped = mapUser(result?.user);
    if (mapped) saveAuthCache(mapped);
    return {
      user: mapped,
      accessToken,
      loginHint,
      avatarHint,
    };
  } catch (error) {
    if (error?.code === "auth/credential-already-in-use") {
      throw new Error(
        "That GitHub account is already linked to a different EXIOMATE user. Sign in with that account or connect via Personal Access Token."
      );
    }
    throw friendlyAuthError(error);
  }
}

export async function signOut() {
  clearAuthCache();
  if (isDemoMode()) {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    notifyAuth();
    return;
  }
  const { auth, api } = await loadFirebase();
  await api.signOut(auth);
}

export async function sendPasswordReset(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) throw new Error("Enter the email on your account first.");
  if (isDemoMode()) {
    const accounts = readJSON(ACCOUNTS_KEY, {});
    if (!accounts[normalized]) throw new Error("No demo account found with this email.");
    return { demo: true };
  }
  try {
    const { auth, api } = await loadFirebase();
    await api.sendPasswordResetEmail(auth, normalized);
    return { demo: false };
  } catch (error) {
    throw friendlyAuthError(error);
  }
}

export async function updateDisplayName(displayName) {
  const name = String(displayName || "").trim();
  if (!name) throw new Error("Name cannot be empty.");
  if (isDemoMode()) {
    const session = readJSON(SESSION_KEY, null);
    if (!session) throw new Error("You are signed out.");
    const accounts = readJSON(ACCOUNTS_KEY, {});
    const account = accounts[session.email];
    if (account) {
      account.displayName = name;
      writeJSON(ACCOUNTS_KEY, accounts);
    }
    session.displayName = name;
    writeJSON(SESSION_KEY, session);
    notifyAuth();
    return mapDemoSession(session);
  }
  const { auth, api } = await loadFirebase();
  if (!auth.currentUser) throw new Error("You are signed out.");
  await api.updateProfile(auth.currentUser, { displayName: name });
  const mapped = mapUser(auth.currentUser);
  saveAuthCache(mapped);
  return mapped;
}
