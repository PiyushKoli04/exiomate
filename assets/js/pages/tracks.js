import { initAppPage } from "../app.js";
import { getTrack, getTracks } from "../../../data/catalog.js";
import { getProfile, getSolvedIds, saveProfile } from "../../../firebase/firestore.js";
import { trackLessonStates } from "../lesson-state.js";
import { activeTrack, selectedTrackId, setSelectedTrackId } from "../track-context.js";
import { $, escapeHTML, icon, toast } from "../utils.js";

const PLANNED = [
  { id: "python", title: "Python from Zero", tagline: "Absolute beginners to confident scripters.", color: "#3B82A0", icon: "code", language: "Python" },
  { id: "datascience", title: "Data Science", tagline: "NumPy, pandas, cleaning and analysis projects.", color: "#2A9D8F", icon: "chart", language: "Python" },
  { id: "sql", title: "SQL & Databases", tagline: "Queries, joins, aggregates and schema design.", color: "#8E7DBE", icon: "grid", language: "SQL" },
  { id: "java", title: "Java Backend", tagline: "Syntax, OOP, collections and a small project.", color: "#C06C84", icon: "stack", language: "Java" },
  { id: "cybersecurity", title: "Cybersecurity", tagline: "Defensive Python labs, hashing, logs and a capstone.", color: "#355C7D", icon: "shield", language: "Python" },
  { id: "web", title: "Web Foundations", tagline: "HTML, CSS and JavaScript in a sandbox.", color: "#E08D3C", icon: "globe", language: "JavaScript" },
  { id: "aiml", title: "AI & ML Basics", tagline: "Vectors, regression, gradient descent and evaluation.", color: "#4E8FBF", icon: "brain", language: "Python" },
];

const boot = await initAppPage({ active: "tracks" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initTracks();
}

function initTracks() {
  const profile = getProfile() || {};
  const lessonProgress = profile.lessonProgress || {};
  const solvedIds = getSolvedIds();
  const implemented = getTracks();
  const cards = [];

  for (const track of implemented) {
    cards.push({ ...track, available: true });
  }
  for (const planned of PLANNED) {
    if (getTrack(planned.id)) continue;
    cards.push({ ...planned, available: false, premiumTopicIds: [] });
  }

  const order = ["dsa", "python", "datascience", "sql", "java", "cybersecurity", "web", "aiml"];
  cards.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));

  $("#tracks-grid").innerHTML = cards.map((track) => trackCard(track, { profile, lessonProgress, solvedIds })).join("");
  for (const button of document.querySelectorAll("[data-switch-track]")) {
    button.addEventListener("click", async () => {
      const trackId = button.dataset.switchTrack;
      if (!getTrack(trackId)) {
        toast(`${button.dataset.trackTitle || "That track"} is still in the build queue.`, "info", 3200);
        return;
      }
      setSelectedTrackId(trackId);
      if (profile.onboarding) {
        try {
          await saveProfile({ onboarding: { ...profile.onboarding, activeTrack: trackId } });
        } catch (error) {
          console.warn("EXIOMATE: track preference saved locally only.", error);
        }
      }
      window.location.href = "roadmap.html";
    });
  }
}

function trackCard(track, { profile, lessonProgress, solvedIds }) {
  const activeId = selectedTrackId();
  const isActive = track.id === activeId;
  const available = Boolean(track.available);
  const rows = available ? trackLessonStates(track, { lessonProgress, solvedIds }) : [];
  const totalSteps = rows.reduce((sum, row) => sum + row.state.totalSteps, 0);
  const doneSteps = rows.reduce((sum, row) => sum + row.state.completedSteps, 0);
  const percent = totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0;
  const solved = rows.filter((row) => row.state.steps.some((step) => step.mode === "practice" && step.solvedPractice)).length;
  const premiumCount = available ? track.premiumTopicIds?.length || 0 : 0;
  const startLevel = profile.onboarding?.placement?.[track.id]?.startLevel;
  const active = activeTrack();
  const actionLabel = !available ? "In build queue" : isActive ? "Continue" : track.id === active?.id ? "Continue" : "Start track";
  return `
    <article class="track-card${isActive ? " is-active" : ""}${available ? "" : " is-soon"}" style="--track-color:${escapeHTML(track.color || "#e8591c")}">
      <header class="track-card-head">
        <span class="track-card-icon">${icon(track.icon || "layers", 20)}</span>
        <div class="track-card-title">
          <span class="track-card-kicker">${escapeHTML(track.language || track.runtime || "Course")}${isActive ? " · Active" : ""}</span>
          <h2>${escapeHTML(track.title)}</h2>
        </div>
        ${isActive ? `<span class="mode-badge mode-interact is-compact">${icon("check-circle", 12)}<span>Active</span></span>` : ""}
      </header>
      <p class="track-card-tagline">${escapeHTML(track.tagline || "")}</p>
      ${available
        ? `<div class="track-card-metrics">
            <div><b>${rows.length}</b><span>modules</span></div>
            <div><b>${doneSteps}/${totalSteps}</b><span>lesson steps</span></div>
            <div><b>${solved}</b><span>problems passed</span></div>
          </div>
          <div class="track-card-progress"><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><span>${percent}%</span></div>`
        : `<div class="track-card-metrics"><div><b>7–8</b><span>modules planned</span></div><div><b>0</b><span>available now</span></div></div>`}
      <div class="track-card-tags">
        ${premiumCount ? `<span class="track-card-lock">${icon("lock", 11)} ${premiumCount} premium module${premiumCount === 1 ? "" : "s"}</span>` : ""}
        ${startLevel ? `<span class="chip">Placement: module ${startLevel}</span>` : ""}
        ${available ? `<span class="chip">${escapeHTML(track.runtime === "interpreter" ? "Browser Python" : track.runtime || "")}</span>` : `<span class="chip">Coming later</span>`}
      </div>
      <footer class="track-card-foot">
        <button class="btn ${isActive ? "btn-primary" : "btn-soft"}" type="button" data-switch-track="${escapeHTML(track.id)}" data-track-title="${escapeHTML(track.title)}" ${available ? "" : "disabled"}>
          ${escapeHTML(actionLabel)} ${icon(available ? "arrow-right" : "clock", 14)}
        </button>
        ${available ? `<a class="btn-link" href="roadmap.html">View roadmap</a>` : `<span class="track-card-soon">${icon("clock", 12)} Runtime steps are tracked in the build plan</span>`}
      </footer>
    </article>`;
}
