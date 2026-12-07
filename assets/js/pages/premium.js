import { initAppPage } from "../app.js";
import { getTopic } from "../../../data/catalog.js";
import { activeTrack } from "../track-context.js";
import { $, escapeHTML, getParam, icon, toast } from "../utils.js";

const boot = await initAppPage({ active: "tracks" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initPremium();
}

function initPremium() {
  const topicId = getParam("topic");
  const topic = topicId ? getTopic(topicId) : null;
  const track = activeTrack();
  if (topic) {
    $("#premium-title").textContent = `${topic.title} is a premium module.`;
    $("#premium-lead").innerHTML = `You are previewing <b>${escapeHTML(track.title)}</b>. Unlock premium to open advanced modules, capstones and interview tools.`;
  }
  const chip = $("#premium-topic-chip");
  chip.textContent = topic ? `${track.title} · Level ${topic.level}` : `${track.title} · free path open`;
  chip.hidden = !topic;

  const form = $("#premium-redeem-form");
  const input = $("#premium-code");
  const status = $("#premium-status");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value.trim().toUpperCase();
    if (!/^ALGO(-[0-9A-HJKMNP-TV-Z]{4}){3}$/.test(value)) {
      status.textContent = "That code does not look right. Codes look like ALGO-XXXX-XXXX-XXXX.";
      status.className = "premium-note is-error";
      input.focus();
      return;
    }
    status.textContent = "Test mode: redemption is not enabled in this build. No request was sent and no entitlement changed.";
    status.className = "premium-note is-warning";
    toast("Premium activation is in test mode.", "info", 3200);
  });
}
