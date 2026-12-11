import { initAppPage, refreshAppHeader } from "../app.js";
import { sendPasswordReset, signOut, updateDisplayName } from "../../../firebase/auth.js";
import {
  changeUsername,
  exportData,
  hasPendingSync,
  resetProgress,
  saveProfile,
  syncNow,
} from "../../../firebase/firestore.js";
import { getEntitlement } from "../../../firebase/premium.js";
import { mountGitHubCard, mountPublicDefaultNotice } from "../github-ui.js";
import {
  $,
  $$,
  avatarImageMarkup,
  confirmDialog,
  copyText,
  downloadJSON,
  icon,
  initials,
  toast,
  wireAvatarFallbacks,
} from "../utils.js";

const boot = await initAppPage({ active: "settings" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initSettings(boot);
}

function initSettings({ user, profile: bootProfile, demo }) {
  let profile = bootProfile;
  const demoMode = Boolean(demo);

  const nameInput = $("#settings-name-input");
  const usernameInput = $("#settings-username-input");
  const bioInput = $("#settings-bio-input");
  const publicToggle = $("#settings-public-toggle");
  const shareInput = $("#settings-share-input");
  const idleSelect = $("#settings-idle-select");
  const syncButton = $("#settings-sync-now");

  $("#settings-demo-banner").hidden = !demoMode;
  $("#settings-account-mode").textContent = demoMode ? "Demo mode" : "Cloud account";
  $("#settings-account-mode").className = `chip ${demoMode ? "chip-gold" : "chip-mint"}`;
  $("#settings-email").textContent = user?.email || "No email on file";

  paintProfile();
  paintPrivacy();
  paintSyncStatus();

  const renderNotice = () =>
    mountPublicDefaultNotice($("#settings-public-notice"), {
      profile,
      onChange: (updated) => {
        profile = updated;
        paintPrivacy();
      },
    });
  renderNotice();

  const ghController = mountGitHubCard($("#github"), {
    profile,
    demo: demoMode,
    onProfileUpdated: (updated) => {
      profile = updated;
      paintProfile();
    },
  });
  getEntitlement({ force: false }).then(() => ghController?.refresh?.()).catch(() => {});
  window.addEventListener("algoverse:github-changed", () => ghController?.refresh?.());
  window.addEventListener("algoverse:github-auth-lost", () => ghController?.refresh?.());
  window.addEventListener("algoverse:entitlement-changed", () => ghController?.refresh?.());

  const idleThreshold = readIdleThreshold();
  ensureIdleOption(idleThreshold);
  idleSelect.value = String(idleThreshold);

  $("#settings-profile-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    const username = usernameInput.value.trim().toLowerCase();
    if (!name) {
      toast("Display name cannot be empty.", "error");
      nameInput.focus();
      return;
    }
    const saveButton = $("#settings-save");
    saveButton.disabled = true;
    saveButton.textContent = "Saving…";
    try {
      if (username && username !== profile.username) {
        profile = await changeUsername(username);
      }
      try {
        await updateDisplayName(name);
      } catch (error) {
        console.warn("EXIOMATE: auth display name update deferred.", error);
      }
      profile = await saveProfile({ displayName: name, bio: bioInput.value.trim() });
      paintProfile();
      refreshAppHeader("settings");
      toast("Profile saved.", "success");
    } catch (error) {
      toast(error?.message || "Could not save your profile.", "error");
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save changes";
    }
  });

  publicToggle.addEventListener("change", async () => {
    const next = publicToggle.checked;
    try {
      profile = await saveProfile({ public: next });
      paintPrivacy();
      renderNotice();
      toast(next ? "Your profile is now public." : "Your profile is now private.", "success");
    } catch (error) {
      publicToggle.checked = !next;
      toast(error?.message || "Could not update privacy.", "error");
    }
  });

  $("#settings-copy-link").addEventListener("click", async () => {
    const ok = await copyText(profileShareUrl());
    toast(ok ? "Profile link copied." : "Could not copy — select the link and copy manually.", ok ? "success" : "error");
  });

  $("#settings-view-profile").href = profileShareUrl();

  idleSelect.addEventListener("change", () => {
    try {
      localStorage.setItem("algoverse:companion-idle", idleSelect.value);
    } catch {
      /* storage can be unavailable */
    }
    toast(`Companion will wait ${idleSelect.value} seconds.`, "success", 2200);
  });

  $("#settings-reset-password").addEventListener("click", async () => {
    const button = $("#settings-reset-password");
    button.disabled = true;
    try {
      const result = await sendPasswordReset(user?.email || "");
      toast(
        result.demo ? "Demo accounts stay local, so reset emails are unavailable." : `Password reset email sent to ${user?.email}.`,
        "success",
        4200
      );
    } catch (error) {
      toast(error?.message || "Could not send a reset email.", "error");
    } finally {
      button.disabled = false;
    }
  });

  syncButton.addEventListener("click", async () => {
    if (demoMode) {
      toast("Cloud sync is off while demo mode is active.", "info");
      return;
    }
    syncButton.disabled = true;
    syncButton.textContent = "Syncing…";
    const ok = await syncNow();
    syncButton.innerHTML = `${icon("refresh", 13)}Sync now`;
    syncButton.disabled = false;
    paintSyncStatus();
    toast(ok ? "Local changes synced." : "Sync is queued — it will retry when you are online.", ok ? "success" : "warn");
  });

  $("#settings-signout").addEventListener("click", async () => {
    const ok = await confirmDialog({
      title: "Sign out?",
      body: "<p>Your local progress stays on this device. You can sign back in at any time.</p>",
      confirmLabel: "Sign out",
    });
    if (!ok) return;
    try {
      await signOut();
      window.location.href = "auth.html";
    } catch {
      toast("Could not sign out. Try again.", "error");
    }
  });

  $("#settings-export").addEventListener("click", () => {
    const data = exportData();
    if (!data) {
      toast("Nothing to export yet.", "info");
      return;
    }
    downloadJSON(`exiomate-${profile.username || "progress"}.json`, data);
    toast("Progress exported.", "success");
  });

  $("#settings-reset-progress").addEventListener("click", async () => {
    const ok = await confirmDialog({
      title: "Reset all progress?",
      body: "<p>This clears solved problems, attempts, heatmap, and streaks. Your profile, username, and privacy setting are kept. This cannot be undone.</p>",
      confirmLabel: "Reset progress",
      danger: true,
    });
    if (!ok) return;
    try {
      profile = await resetProgress();
      refreshAppHeader("settings");
      paintSyncStatus();
      toast("Progress reset. A clean slate.", "success");
    } catch (error) {
      toast(error?.message || "Could not reset progress.", "error");
    }
  });

  wireSectionNav();

  function paintProfile() {
    const avatarHost = $("#settings-avatar");
    avatarHost.textContent = initials(profile.displayName);
    const avatarImage = avatarImageMarkup(profile.photoURL);
    if (avatarImage) {
      avatarHost.insertAdjacentHTML("beforeend", avatarImage);
      wireAvatarFallbacks(avatarHost);
    }
    $("#settings-display-name").textContent = profile.displayName || "Learner";
    $("#settings-handle").textContent = `@${profile.username || "you"}`;
    nameInput.value = profile.displayName || "";
    usernameInput.value = profile.username || "";
    bioInput.value = profile.bio || "";
    shareInput.value = profileShareUrl();
    document.title = `Settings — EXIOMATE`;
  }

  function paintPrivacy() {
    publicToggle.checked = Boolean(profile.public);
    const chip = $("#settings-privacy-chip");
    chip.textContent = profile.public ? "Public" : "Private";
    chip.className = `chip ${profile.public ? "chip-mint" : ""}`;
    shareInput.value = profileShareUrl();
  }

  function paintSyncStatus() {
    const copy = $("#settings-sync-copy");
    if (demoMode) {
      copy.textContent = "Cloud sync is off while demo mode is active. Everything stays in this browser.";
      syncButton.disabled = true;
      return;
    }
    syncButton.disabled = false;
    copy.textContent = hasPendingSync() ? "Changes are queued locally and will sync automatically." : "Everything is in sync.";
  }

  function profileShareUrl() {
    const url = new URL("profile.html", window.location.href);
    url.search = "";
    url.hash = "";
    if (profile.uid) url.searchParams.set("u", profile.uid);
    return url.toString();
  }

  function readIdleThreshold() {
    try {
      const stored = Number(localStorage.getItem("algoverse:companion-idle"));
      if (Number.isFinite(stored) && stored >= 10) return stored;
    } catch {
      /* storage can be unavailable */
    }
    return 60;
  }

  function ensureIdleOption(seconds) {
    if ([...idleSelect.options].some((option) => Number(option.value) === seconds)) return;
    const option = document.createElement("option");
    option.value = String(seconds);
    option.textContent = `${seconds} seconds`;
    idleSelect.append(option);
  }

  function wireSectionNav() {
    const links = $$(".settings-nav a");
    const setActive = (id) => {
      links.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`));
    };
    links.forEach((link) => {
      link.addEventListener("click", () => setActive(link.getAttribute("href").slice(1)));
    });
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-96px 0px -55% 0px", threshold: [0, 0.2, 0.5] }
    );
    $$(".settings-main .settings-card").forEach((card) => observer.observe(card));
  }
}
