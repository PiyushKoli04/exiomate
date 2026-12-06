import {
  completeGoogleRedirect,
  getCurrentUser,
  isDemo,
  sendPasswordReset,
  signIn,
  signInWithGoogle,
  signUp,
} from "../../../firebase/auth.js";
import { $, $$, currentTheme, getParam, icon, initTheme, toast, toggleTheme } from "../utils.js";

initTheme();

$$("[data-icon]").forEach((host) => {
  host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 18));
});

function paintThemeButtons() {
  const dark = currentTheme() === "dark";
  $$("[data-theme-toggle]").forEach((button) => {
    button.innerHTML = icon(dark ? "sun" : "moon", 18);
    button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  });
}

paintThemeButtons();
$$("[data-theme-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    toggleTheme();
    paintThemeButtons();
  });
});

const form = $("#auth-form");
const title = $("#auth-title");
const subtitle = $("#auth-subtitle");
const errorBox = $("#auth-error");
const errorText = $("[data-error-text]", errorBox);
const noticeBox = $("#auth-notice");
const noticeText = $("[data-notice-text]", noticeBox);
const nameField = $("#name-field");
const confirmField = $("#confirm-field");
const nameInput = $("#auth-name");
const emailInput = $("#auth-email");
const passwordInput = $("#auth-password");
const confirmInput = $("#auth-confirm");
const rememberWrap = $("#remember-wrap");
const submitButton = $("#auth-submit");
const googleButton = $("#google-signin");
const googleLabel = $("[data-google-label]", googleButton);
const switchText = $("#auth-switch-text");
const switchButton = $("#auth-switch-btn");
const forgotButton = $("#forgot-password");
const tabs = $$("[data-auth-tab]");

let mode = getParam("mode") === "signup" ? "signup" : "signin";

function safeNext() {
  const raw = getParam("next", "dashboard.html");
  return /^[a-z0-9-]+\.html(?:[?#].*)?$/i.test(raw) && !raw.startsWith("auth.html") ? raw : "dashboard.html";
}

function showError(message) {
  errorText.textContent = message;
  errorBox.classList.add("is-visible");
  noticeBox.classList.remove("is-visible");
}

function clearError() {
  errorBox.classList.remove("is-visible");
}

function showNotice(message) {
  noticeText.textContent = message;
  noticeBox.classList.add("is-visible");
  errorBox.classList.remove("is-visible");
}

function setLoading(loading, label) {
  submitButton.disabled = loading;
  googleButton.disabled = loading;
  submitButton.textContent = loading ? label : mode === "signup" ? "Create my account" : "Sign in";
}

function setGoogleLoading(loading, label = "Continue with Google") {
  googleButton.disabled = loading;
  submitButton.disabled = loading;
  googleLabel.textContent = label;
}

function renderMode() {
  const signup = mode === "signup";
  tabs.forEach((tab) => {
    const active = tab.dataset.authTab === mode;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  nameField.hidden = !signup;
  confirmField.hidden = !signup;
  nameInput.required = signup;
  confirmInput.required = signup;
  rememberWrap.hidden = signup;
  forgotButton.hidden = signup;
  passwordInput.autocomplete = signup ? "new-password" : "current-password";
  title.textContent = signup ? "Create your account." : "Welcome back.";
  subtitle.textContent = signup
    ? "Start at level one and build a mental model that lasts."
    : "Pick up your roadmap exactly where you left it.";
  submitButton.textContent = signup ? "Create my account" : "Sign in";
  switchText.textContent = signup ? "Already have an account?" : "New to AlgoVerse?";
  switchButton.textContent = signup ? "Sign in instead" : "Create an account";
  clearError();
}

function setMode(next) {
  mode = next === "signup" ? "signup" : "signin";
  renderMode();
  history.replaceState({}, "", `auth.html${mode === "signup" ? "?mode=signup" : ""}`);
  (mode === "signup" ? nameInput : emailInput).focus();
}

tabs.forEach((tab) => tab.addEventListener("click", () => setMode(tab.dataset.authTab)));
switchButton.addEventListener("click", () => setMode(mode === "signup" ? "signin" : "signup"));

$$("[data-password-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.closest(".password-wrap")?.querySelector("input");
    if (!input) return;
    const showing = input.type === "text";
    input.type = showing ? "password" : "text";
    button.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    button.innerHTML = icon(showing ? "eye" : "lock2", 17);
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();
  noticeBox.classList.remove("is-visible");

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const name = nameInput.value.trim();

  if (!email) return showError("Enter your email address to continue.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError("Enter a valid email address.");
  if (password.length < 6) return showError("Use a password with at least 6 characters.");
  if (mode === "signup" && !name) return showError("Tell us your name so your profile feels personal.");
  if (mode === "signup" && password !== confirmInput.value) return showError("Passwords do not match. Try again.");

  setLoading(true, mode === "signup" ? "Creating account…" : "Signing in…");
  try {
    if (mode === "signup") await signUp(email, password, name);
    else await signIn(email, password);
    setLoading(true, "Taking you in…");
    window.location.href = safeNext();
  } catch (error) {
    showError(error?.message || "Authentication failed. Try again.");
    setLoading(false);
    passwordInput.focus();
    passwordInput.select();
  }
});

googleButton.addEventListener("click", async () => {
  clearError();
  noticeBox.classList.remove("is-visible");
  setGoogleLoading(true, "Opening Google…");
  try {
    const result = await signInWithGoogle();
    if (result?.redirecting) {
      googleLabel.textContent = "Redirecting to Google…";
      return;
    }
    googleLabel.textContent = "Taking you in…";
    window.location.href = safeNext();
  } catch (error) {
    setGoogleLoading(false);
    showError(error?.message || "Google sign-in failed. Try again.");
  }
});

forgotButton.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  if (!email) {
    showError("Enter the email on your account first, then choose Forgot password.");
    emailInput.focus();
    return;
  }
  clearError();
  forgotButton.disabled = true;
  try {
    if (isDemo()) {
      showNotice("Demo mode keeps accounts on this device, so password reset emails are unavailable. Create a new demo account if needed.");
    } else {
      await sendPasswordReset(email);
      showNotice(`If an account exists for ${email}, a reset link is on its way.`);
    }
  } catch (error) {
    showError(error?.message || "Could not send a reset email.");
  } finally {
    forgotButton.disabled = false;
  }
});

if (isDemo()) {
  $("#demo-note").hidden = false;
} else {
  $("#demo-note").hidden = true;
}

renderMode();

try {
  const redirectedUser = await completeGoogleRedirect();
  const user = redirectedUser || (await getCurrentUser());
  if (user) window.location.replace(safeNext());
} catch (error) {
  showError(error?.message || "Google sign-in could not be completed. Try again.");
}

emailInput.addEventListener("input", clearError);
passwordInput.addEventListener("input", clearError);
confirmInput.addEventListener("input", clearError);
nameInput.addEventListener("input", clearError);

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.activeElement === passwordInput) {
    passwordInput.blur();
  }
});
