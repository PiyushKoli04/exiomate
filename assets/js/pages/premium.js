import { initAppPage } from "../app.js?v=20261211d";
import { getTopic } from "../../../data/catalog.js";
import {
  activateTestEntitlement,
  clearTestEntitlement,
  getEntitlement,
  isValidCodeSyntax,
} from "../../../firebase/premium.js?v=20261211d";
import { PREMIUM_CONFIG } from "../../../firebase/premium-config.js?v=20261211d";
import { activeTrack } from "../track-context.js";
import { $, escapeHTML, getParam, icon, toast } from "../utils.js";

const boot = await initAppPage({ active: "tracks" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initPremium();
}

async function initPremium() {
  const topicId = getParam("topic");
  const topic = topicId ? getTopic(topicId) : null;
  const track = activeTrack();
  if (topic) {
    $("#premium-title").textContent = `${topic.title} is a premium module.`;
    $("#premium-lead").innerHTML = `You are previewing <b>${escapeHTML(track.title)}</b>. Unlock premium to open advanced modules, GitHub auto-push, and interview tools.`;
  }
  const chip = $("#premium-topic-chip");
  chip.textContent = topic ? `${track.title} · Level ${topic.level}` : `${track.title} · free path open`;
  chip.hidden = !topic;

  const form = $("#premium-redeem-form");
  const input = $("#premium-code");
  const status = $("#premium-status");
  const testBtn = $("#premium-test-activate");
  const revokeBtn = $("#premium-test-revoke");

  const renderEntitlementState = async () => {
    const ent = await getEntitlement({ force: true });
    const active = ent?.status === "active";
    if (testBtn) testBtn.hidden = active || PREMIUM_CONFIG.mode !== "test";
    if (revokeBtn) revokeBtn.hidden = !active || ent?.source !== "test";
    if (active) {
      status.textContent = `${ent.label || "PRO"} active (${ent.source}) — Auto-push to GitHub and Pro modules are unlocked on this device.`;
      status.className = "premium-note is-mint";
    } else if (!status.textContent) {
      status.textContent =
        PREMIUM_CONFIG.mode === "test"
          ? "Test mode active: enter any valid code shape (e.g. ALGO-2345-6789-ABCD) or click Enable local TEST pass."
          : "";
      status.className = "premium-note";
    }
  };

  await renderEntitlementState();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = input.value.trim().toUpperCase();
    if (!isValidCodeSyntax(value)) {
      status.textContent = "That code does not look right. Codes look like ALGO-XXXX-XXXX-XXXX.";
      status.className = "premium-note is-error";
      input.focus();
      return;
    }
    if (PREMIUM_CONFIG.mode === "test") {
      activateTestEntitlement(value);
      await renderEntitlementState();
      toast("TEST mode Pro pass activated on this device.", "success", 3200);
      return;
    }
    status.textContent = "Cloud redemption requires deployed Cloud Functions.";
    status.className = "premium-note is-warning";
    toast("Premium activation requires live Functions.", "info", 3200);
  });

  testBtn?.addEventListener("click", async () => {
    activateTestEntitlement("ALGO-TEST-2026-PASS");
    await renderEntitlementState();
    toast("TEST pass activated.", "success", 2800);
  });

  revokeBtn?.addEventListener("click", async () => {
    clearTestEntitlement();
    status.textContent = "";
    await renderEntitlementState();
    toast("Local TEST pass cleared.", "info", 2400);
  });
}
