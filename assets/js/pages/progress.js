import { initAppPage } from "../app.js?v=20261213a";
import { getProblem, getProblemsForTopic, getTrackProblemCatalog } from "../../../data/catalog.js";
import { getAttempts, getSolved, heatmapCounts, streakInfo } from "../../../firebase/firestore.js?v=20261213a";
import { renderHeatmap } from "../heatmap.js";
import { activeTrack } from "../track-context.js";
import { achievementsMarkup, computeAchievements } from "../achievements.js";
import {
  $,
  escapeHTML,
  formatDate,
  formatRelative,
  icon,
  parseDateKey,
  plural,
  shiftDateKey,
  todayKey,
  toast,
} from "../utils.js";

const ACTIVE_TRACK = activeTrack();
const { topics: TOPICS } = ACTIVE_TRACK;
const PROBLEMS = getTrackProblemCatalog(ACTIVE_TRACK.id, { includeSyllabus: true });

const boot = await initAppPage({ active: "progress" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initProgress();
  window.addEventListener("algoverse:synced", (event) => {
    if (event.detail?.changed) initProgress();
  });
}

function initProgress() {
  const attempts = getAttempts();
  const attemptRecords = Object.values(attempts);
  const solvedRecords = Object.values(getSolved());
  const solvedIds = new Set(solvedRecords.map((record) => record.problemId));
  const solvedCount = PROBLEMS.filter((problem) => solvedIds.has(problem.id)).length;
  const attemptedCount = attemptRecords.length;
  const accuracy = attemptedCount ? Math.round((solvedCount / attemptedCount) * 100) : 0;
  const heatmap = heatmapCounts();
  const streak = streakInfo();
  const roadmapPercent = Math.round((solvedCount / Math.max(1, PROBLEMS.length)) * 100);

  const difficultyTotals = { easy: 0, medium: 0, hard: 0 };
  PROBLEMS.forEach((problem) => {
    const difficulty = String(problem.difficulty || "easy").toLowerCase();
    if (difficulty in difficultyTotals) difficultyTotals[difficulty] += 1;
  });
  const difficultySolved = { easy: 0, medium: 0, hard: 0 };
  solvedRecords.forEach((record) => {
    const difficulty = String(record.difficulty || "easy").toLowerCase();
    if (difficulty in difficultySolved) difficultySolved[difficulty] += 1;
  });

  $("#hero-solved").textContent = String(solvedCount);
  $("#hero-streak").textContent = plural(streak.current, "day");
  $("#hero-accuracy").textContent = `${accuracy}%`;
  $("#hero-actions").textContent = String(
    Object.values(heatmap).reduce((sum, value) => sum + (Number(value) || 0), 0)
  );
  $("#progress-hero-ring").style.setProperty("--progress", roadmapPercent);
  $("#progress-hero-percent").textContent = `${roadmapPercent}%`;

  $("#stat-solved").textContent = `${solvedCount} / ${PROBLEMS.length}`;
  $("#stat-solved-sub").textContent = `${Math.max(0, PROBLEMS.length - solvedCount)} challenges left`;
  $("#stat-streak").textContent = String(streak.current);
  $("#stat-longest").textContent = String(streak.longest);
  $("#stat-accuracy").textContent = `${accuracy}%`;
  $("#stat-accuracy-sub").textContent = `${plural(attemptedCount, "attempted problem")} · ${solvedCount} solved`;

  renderActivity(heatmap);
  renderMastery(solvedIds);
  renderDifficulty(difficultyTotals, difficultySolved);
  renderRecent(solvedRecords);
  renderBadges({ solvedCount, streak, difficultySolved, solvedRecords, heatmap });
}

function renderActivity(heatmap) {
  const today = todayKey();
  const activeDays = Object.values(heatmap).filter((value) => Number(value) > 0).length;
  const totalActions = Object.values(heatmap).reduce((sum, value) => sum + (Number(value) || 0), 0);
  const bestEntry = Object.entries(heatmap)
    .filter(([, value]) => Number(value) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]))[0];
  const weekKeys = Array.from({ length: 7 }, (_, index) => shiftDateKey(today, index - 6));
  const weekActions = weekKeys.reduce((sum, key) => sum + (Number(heatmap[key]) || 0), 0);

  renderHeatmap($("#progress-heatmap"), {
    heatmap,
    defaultRange: "yearly",
    tabs: true,
    onSelect: (key, count) => toast(`${key}: ${plural(count, "action")}`, count ? "success" : "info", 2200),
  });

  $("#progress-activity-summary").innerHTML = `
    <div><b>${activeDays}</b><span>active ${activeDays === 1 ? "day" : "days"}</span></div>
    <div><b>${totalActions}</b><span>total actions</span></div>
    <div><b>${weekActions}</b><span>actions this week</span></div>
    <div><b>${bestEntry ? formatDate(parseDateKey(bestEntry[0]), { year: undefined }) : "—"}</b><span>${bestEntry ? `busiest day · ${plural(Number(bestEntry[1]), "action")}` : "no activity yet"}</span></div>`;
}

function renderMastery(solvedIds) {
  const rows = TOPICS.map((topic) => {
    const problems = getProblemsForTopic(topic.id);
    const solved = problems.filter((problem) => solvedIds.has(problem.id)).length;
    const total = problems.length;
    const percent = total ? Math.round((solved / total) * 100) : 0;
    const complete = total > 0 && solved === total;
    const classes = ["mastery-row", complete ? "is-complete" : "", solved === 0 ? "is-empty" : ""].filter(Boolean).join(" ");
    return `
      <div class="${classes}">
        <div class="mastery-head">
          <a href="topic.html?topic=${encodeURIComponent(topic.id)}">${escapeHTML(topic.title)}</a>
          <span>${solved} / ${total}</span>
        </div>
        <div class="mastery-bar"><i style="width:${percent}%"></i></div>
      </div>`;
  });
  $("#progress-mastery").innerHTML = rows.join("");
}

function renderDifficulty(totals, solved) {
  const order = [
    { id: "easy", label: "Easy" },
    { id: "medium", label: "Medium" },
    { id: "hard", label: "Hard" },
  ];
  $("#progress-difficulty").innerHTML = order
    .map(({ id, label }) => {
      const total = Math.max(0, totals[id]);
      const count = solved[id];
      const percent = total ? Math.round((count / total) * 100) : 0;
      return `
        <div class="difficulty-row">
          <span class="difficulty-dot ${id}"></span>
          <div class="difficulty-row-copy">
            <strong>${label}<span>${count} / ${total}</span></strong>
            <div class="mastery-bar ${id}"><i style="width:${percent}%"></i></div>
          </div>
        </div>`;
    })
    .join("");
}

function renderRecent(solvedRecords) {
  const host = $("#progress-recent");
  const records = solvedRecords
    .slice()
    .sort((a, b) => new Date(b.solvedAt || b.lastAttemptAt || 0) - new Date(a.solvedAt || a.lastAttemptAt || 0))
    .slice(0, 7);
  if (!records.length) {
    host.innerHTML = `
      <div class="empty-state" style="padding:22px 10px">
        ${icon("spark", 22)}
        <strong>No solves yet</strong>
        <p>Finish one problem and the first entry lands here instantly.</p>
        <a class="btn btn-primary btn-sm" href="practice.html">Open practice ${icon("arrow-right", 13)}</a>
      </div>`;
    return;
  }
  host.innerHTML = records
    .map((record) => {
      const problem = getProblem(record.problemId);
      const title = record.title || problem?.title || record.problemId;
      return `
        <a class="recent-item" href="${problem ? `practice.html?problem=${encodeURIComponent(problem.id)}` : "progress.html"}">
          <span class="recent-icon">${icon("check", 12)}</span>
          <span class="recent-copy">
            <strong>${escapeHTML(title)}</strong>
            <span>${escapeHTML(record.topicTitle || problem?.topicTitle || record.topicId || "Practice")} · ${escapeHTML(String(record.difficulty || "easy"))}</span>
          </span>
          <span class="recent-time">${escapeHTML(formatRelative(record.solvedAt || record.lastAttemptAt || Date.now()))}</span>
        </a>`;
    })
    .join("");
}

function renderBadges({ solvedCount, streak, difficultySolved, solvedRecords, heatmap }) {
  const independentSolves = solvedRecords.filter((record) => !Number(record.hintsUsed)).length;
  const activeDays = Object.values(heatmap).filter((value) => Number(value) > 0).length;
  const achievements = computeAchievements({
    solvedCount,
    longestStreak: streak.longest,
    hardSolved: difficultySolved.hard,
    mediumSolved: difficultySolved.medium,
    independentSolves,
    activeDays,
  });
  $("#progress-badges").innerHTML = achievementsMarkup(achievements);
}
