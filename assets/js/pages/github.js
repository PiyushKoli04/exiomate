import { getPublicTracks } from "../../../data/catalog.js";
import { getProfile, saveProfile } from "../../../firebase/firestore.js?v=20261211d";
import { getEntitlement } from "../../../firebase/premium.js?v=20261211d";
import {
  readGitHubAuth,
  readGitHubQueue,
  readLastGitHubUpdate,
} from "../../../github/api.js?v=20261211d";
import { resolveProgressRepoName } from "../../../github/sync.js?v=20261211d";
import { publicProfileLink } from "../../../github/profile-readme.js?v=20261211d";
import { initAppPage } from "../app.js?v=20261211d";
import { mountGitHubCard } from "../github-ui.js?v=20261211d";
import { activeTrack } from "../track-context.js";
import { $, escapeHTML, formatDate, formatRelative, icon, toast } from "../utils.js";

const boot = await initAppPage({ active: "github" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initGitHubPage(boot);
}

function initGitHubPage({ profile: bootProfile, demo }) {
  let profile = bootProfile || getProfile() || {};
  const demoMode = Boolean(demo);
  const currentTrack = activeTrack();

  $("#gh-demo-banner").hidden = !demoMode;

  const paintSidebar = () => {
    profile = getProfile() || profile || {};
    const viewProfileBtn = $("#gh-view-profile-btn");
    if (viewProfileBtn) {
      viewProfileBtn.href = publicProfileLink(profile, { siteOrigin: window.location.origin });
    }
    const auth = readGitHubAuth();
    const meta = profile?.github || {};
    const login = auth?.login || meta.login || "";
    const hasToken = Boolean(auth?.token);
    const authLost = Boolean(meta.login && !hasToken);
    const queue = readGitHubQueue({ uid: profile?.uid || "" });
    const lastUpdate = readLastGitHubUpdate({ uid: profile?.uid || "", profile });

    const chip = $("#gh-page-chip");
    if (chip) {
      if (authLost) {
        chip.textContent = "Needs reconnect";
        chip.className = "chip chip-danger";
      } else if (hasToken && login) {
        chip.textContent = `@${login} connected`;
        chip.className = "chip chip-mint";
      } else {
        chip.textContent = "Not connected";
        chip.className = "chip";
      }
    }

    const updateHost = $("#gh-last-update-body");
    if (updateHost) {
      if (lastUpdate) {
        const badgeClass =
          lastUpdate.status === "queued"
            ? "chip-gold"
            : lastUpdate.status === "error"
            ? "chip-danger"
            : "chip-mint";
        const timeText = lastUpdate.at ? `${formatRelative(lastUpdate.at)} · ${formatDate(lastUpdate.at)}` : "";
        updateHost.innerHTML = `
          <div class="gh-update-summary">
            <div class="gh-update-top">
              <span class="chip ${badgeClass}">${escapeHTML(lastUpdate.status || "updated")}</span>
              ${timeText ? `<small>${escapeHTML(timeText)}</small>` : ""}
            </div>
            <strong>${escapeHTML(lastUpdate.title || "GitHub update recorded")}</strong>
            ${lastUpdate.repo ? `<span class="gh-update-repo">Repo: <code>${escapeHTML(lastUpdate.repo)}</code>${lastUpdate.path ? ` · <code>${escapeHTML(lastUpdate.path)}</code>` : ""}</span>` : ""}
            ${lastUpdate.url ? `<a class="btn-link gh-update-link" href="${escapeHTML(lastUpdate.url)}" target="_blank" rel="noopener">View on GitHub ${icon("external", 12)}</a>` : ""}
          </div>`;
      } else if (meta.lastSyncedAt) {
        updateHost.innerHTML = `
          <div class="gh-update-summary">
            <div class="gh-update-top">
              <span class="chip chip-mint">synced</span>
              <small>${escapeHTML(formatRelative(meta.lastSyncedAt))}</small>
            </div>
            <strong>Profile README &amp; animated heatmap updated</strong>
            ${login && meta.profileRepo ? `<span class="gh-update-repo">Repo: <code>${escapeHTML(login)}/${escapeHTML(meta.profileRepo)}</code></span>` : ""}
          </div>`;
      } else {
        updateHost.innerHTML = `
          <p class="gh-side-empty">No GitHub push yet. Connect an account and click <strong>Push now</strong> to publish your first update.${queue.length ? ` (${queue.length} queued)` : ""}</p>`;
      }
    }

    const reposHost = $("#gh-track-repos-body");
    if (reposHost) {
      const tracks = getPublicTracks();
      reposHost.innerHTML = `
        <div class="gh-track-repo-list">
          ${tracks
            .map((track) => {
              const repoName = resolveProgressRepoName(profile, track, track.id);
              const repoHref = login ? `https://github.com/${encodeURIComponent(login)}/${encodeURIComponent(repoName)}` : "";
              const isCurrent = track.id === currentTrack?.id;
              return `
                <div class="gh-track-repo-item">
                  <div>
                    <strong>${escapeHTML(track.title)}${isCurrent ? ' <span class="chip">Active</span>' : ""}</strong>
                    <span>${login ? `${escapeHTML(login)}/` : ""}<code>${escapeHTML(repoName)}</code></span>
                  </div>
                  ${
                    repoHref
                      ? `<a class="btn btn-ghost btn-sm" href="${escapeHTML(repoHref)}" target="_blank" rel="noopener" aria-label="Open ${escapeHTML(repoName)} on GitHub">${icon("external", 13)}</a>`
                      : `<span class="chip">Ready</span>`
                  }
                </div>`;
            })
            .join("")}
        </div>
        <form class="gh-track-repo-edit" id="gh-track-repo-form">
          <label class="field">
            <span>Custom repo name for ${escapeHTML(currentTrack?.title || "active track")}</span>
            <div class="gh-pat-row">
              <input class="input" id="gh-track-repo-input" type="text" maxlength="100" value="${escapeHTML(resolveProgressRepoName(profile, currentTrack))}" />
              <button class="btn btn-soft btn-sm" type="submit">Save</button>
            </div>
          </label>
        </form>`;

      $("#gh-track-repo-form")?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const nextRepo = $("#gh-track-repo-input")?.value?.trim();
        if (!nextRepo) return;
        const trackId = currentTrack?.id || "python";
        const prev = profile?.github || {};
        const nextMap = { ...(prev.progressRepoByTrack || prev.repoByTrack || {}), [trackId]: nextRepo };
        try {
          profile = await saveProfile({
            github: {
              ...prev,
              progressRepoByTrack: nextMap,
              repoByTrack: nextMap,
            },
          });
          toast(`Track repo set to ${nextRepo}.`, "success");
          paintSidebar();
          ghController?.refresh?.();
        } catch (err) {
          toast(err?.message || "Could not update course repo name.", "error");
        }
      });
    }
  };

  const ghController = mountGitHubCard($("#github-workspace"), {
    profile,
    demo: demoMode,
    onProfileUpdated: (updated) => {
      profile = updated;
      paintSidebar();
    },
    onConnected: () => {
      paintSidebar();
    },
  });

  paintSidebar();
  getEntitlement({ force: false })
    .then(() => {
      ghController?.refresh?.();
      paintSidebar();
    })
    .catch(() => {});

  const refreshAll = () => {
    ghController?.refresh?.();
    paintSidebar();
  };
  window.addEventListener("algoverse:github-changed", refreshAll);
  window.addEventListener("algoverse:github-auth-lost", refreshAll);
  window.addEventListener("algoverse:github-updated", refreshAll);
  window.addEventListener("algoverse:entitlement-changed", refreshAll);
}

