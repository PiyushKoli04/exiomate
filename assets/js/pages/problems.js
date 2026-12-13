import { getTrack } from "../../../data/catalog.js";
import { renderArenaBrowser } from "../arena-ui.js?v=20261213a";
import { initAppPage } from "../app.js?v=20261213a";
import { activeTrack } from "../track-context.js";
import { getParam } from "../utils.js";

const requestedTrack = String(getParam("track") || "").trim().toLowerCase();
const resolvedTrack = getTrack(requestedTrack) || activeTrack() || getTrack("python");
const requestedScope = ["arena", "all", "syllabus"].includes(getParam("scope")) ? getParam("scope") : "arena";

const boot = await initAppPage({ active: "practice" });
if (!boot) {
  /* redirected */
} else {
  document.title = `${resolvedTrack.title} Problems — EXIOMATE`;
  const mount = document.getElementById("track-problems-mount");
  const browser = renderArenaBrowser(mount, {
    mode: "track",
    trackId: resolvedTrack.id,
    initialScope: requestedScope,
  });

  window.addEventListener("algoverse:synced", () => browser?.refresh());
}
