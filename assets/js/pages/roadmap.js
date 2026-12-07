import { initAppPage } from "../app.js";
import { getProblemsForTopic } from "../../../data/catalog.js";
import { isSolved } from "../../../firebase/firestore.js";
import {
  getContinueTarget,
  getTrackLessonStates,
  isTopicLocked,
  lessonStepHref,
  premiumHref,
} from "../lesson-flow.js";
import { modeCountsMarkup } from "../lesson-ui.js";
import { activeTrack } from "../track-context.js";
import { $, $$, escapeHTML, icon } from "../utils.js";

const ACTIVE_TRACK = activeTrack();
const { levels: LEVELS, topics: TOPICS } = ACTIVE_TRACK;

const boot = await initAppPage({ active: "roadmap" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initRoadmap();
}

function topicProgress(topic) {
  const problems = getProblemsForTopic(topic.id);
  const solved = problems.filter((problem) => isSolved(problem.id)).length;
  return { total: problems.length, solved, complete: problems.length > 0 && solved === problems.length };
}

function initRoadmap() {
  const rows = getTrackLessonStates(ACTIVE_TRACK);
  const target = getContinueTarget(ACTIVE_TRACK);
  const solvedTotal = ACTIVE_TRACK.problems.filter((problem) => isSolved(problem.id)).length;
  const completedLevels = TOPICS.filter((topic) => topicProgress(topic).complete).length;
  const percent = Math.round((solvedTotal / Math.max(1, ACTIVE_TRACK.problems.length)) * 100);

  $("#roadmap-levels-done").textContent = `${completedLevels} / ${TOPICS.length}`;
  $("#roadmap-solved").textContent = `${solvedTotal} / ${ACTIVE_TRACK.problems.length}`;
  $("#roadmap-next-level").textContent = target?.topic ? `Level ${target.topic.level}` : "Complete";
  $("#roadmap-hero-percent").textContent = `${percent}%`;
  $("#roadmap-hero-ring").style.setProperty("--progress", percent);

  const currentTopic = target?.topic || TOPICS[0];
  $("#roadmap-resume-title").textContent = target?.locked
    ? `${currentTopic.title} is premium`
    : target?.state?.started
      ? `Continue ${currentTopic.title}`
      : `Start with ${currentTopic.title}`;
  $("#roadmap-resume-caption").textContent = target?.step
    ? `${target.step.label} · ${target.step.minutes} min · ${currentTopic.engineLabel}`
    : `${currentTopic.minutes} minutes · ${currentTopic.engineLabel}`;
  $("#roadmap-resume-link").href = target?.href || `topic.html?topic=${encodeURIComponent(currentTopic.id)}`;
  const resumeLabel = $("#roadmap-resume-link");
  if (resumeLabel) {
    resumeLabel.innerHTML = `${target?.locked ? "Unlock" : target?.state?.started ? "Continue" : "Start"} ${icon("arrow-right", 14)}`;
  }

  const state = { filter: "all", search: "" };

  function levelCard(row) {
    const { topic, state: lessonState } = row;
    const level = LEVELS.find((item) => item.id === topic.level) || LEVELS[0];
    const progress = topicProgress(topic);
    const isCurrent = topic.id === currentTopic.id;
    const locked = isTopicLocked(ACTIVE_TRACK, topic, { state: lessonState });
    const status = lessonState.complete
      ? { label: "Complete", tone: "done" }
      : lessonState.started
        ? { label: "In progress", tone: "progress" }
        : isCurrent
          ? { label: "Up next", tone: "progress" }
          : { label: "Not started", tone: "" };
    const percent = lessonState.totalSteps ? lessonState.percent : 0;
    const classes = [
      "level-card",
      lessonState.complete ? "is-complete" : "",
      isCurrent && !lessonState.complete ? "is-current" : "",
      locked ? "is-locked" : "",
      `lesson-mode-${lessonState.currentStep?.mode || "study"}`,
    ]
      .filter(Boolean)
      .join(" ");
    const href = locked ? premiumHref(topic) : lessonStepHref(topic, lessonState.continueStep);
    const actionLabel = locked ? "Unlock module" : lessonState.started ? "Continue" : "Start";
    return `
      <a class="${classes}" style="--level-color:${level.color}" href="${href}" data-level="${topic.level}">
        <div class="level-top">
          <span class="level-number">${String(topic.level).padStart(2, "0")}</span>
          <div class="level-top-copy">
            <span class="level-tier">Level ${topic.level} · ${escapeHTML(level.name)}</span>
            <h3>${escapeHTML(topic.title)}</h3>
          </div>
          <span class="level-status ${status.tone}">${locked ? `${icon("lock", 11)} Premium` : escapeHTML(status.label)}</span>
        </div>
        <p class="level-desc">${escapeHTML(topic.tagline)} ${escapeHTML(topic.summary)}</p>
        <div class="level-mode-counts">${modeCountsMarkup(lessonState, { compact: true })}</div>
        <div class="level-tags">
          <span class="level-tag">${escapeHTML(topic.engineLabel)}</span>
          <span class="level-tag">${topic.minutes} min</span>
          <span class="level-tag">${progress.total} problem${progress.total === 1 ? "" : "s"}</span>
        </div>
        <div class="level-foot">
          <div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>
          <span>${lessonState.completedSteps} / ${lessonState.totalSteps} steps</span>
          <span class="level-action">${escapeHTML(actionLabel)} ${icon(locked ? "lock" : "chevron-right", 14)}</span>
        </div>
      </a>`;
  }

  function applyFilters() {
    const cards = $$("#roadmap-grid .level-card");
    let visible = 0;
    cards.forEach((card) => {
      const topic = TOPICS.find((item) => item.level === Number(card.dataset.level));
      if (!topic) return;
      const row = rows.find((item) => item.topic.id === topic.id);
      const haystack = `${topic.title} ${topic.tagline} ${topic.summary} ${topic.engineLabel} ${LEVELS[topic.level - 1]?.name || ""}`.toLowerCase();
      const matchesSearch = !state.search || haystack.includes(state.search);
      const matchesFilter =
        state.filter === "all" ||
        (state.filter === "complete" && row?.state.complete) ||
        (state.filter === "progress" && row?.state.started && !row.state.complete) ||
        (state.filter === "new" && !row?.state.started);
      const show = matchesSearch && matchesFilter;
      card.hidden = !show;
      if (show) visible += 1;
    });
    $("#roadmap-result-count").textContent =
      state.search || state.filter !== "all"
        ? `${visible} level${visible === 1 ? "" : "s"} shown`
        : `${TOPICS.length} levels · ${ACTIVE_TRACK.premiumTopicIds.length} premium modules`;
    $("#roadmap-empty").hidden = visible > 0;
    $("#roadmap-grid").hidden = visible === 0;
  }

  $("#roadmap-grid").innerHTML = rows.map(levelCard).join("");
  applyFilters();

  $$("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.filter;
      $$("[data-filter]").forEach((node) => node.classList.toggle("is-active", node === button));
      applyFilters();
    });
  });

  $("#roadmap-search").addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    applyFilters();
  });

  $("#roadmap-reset").addEventListener("click", () => {
    state.search = "";
    state.filter = "all";
    $("#roadmap-search").value = "";
    $$("[data-filter]").forEach((node) => node.classList.toggle("is-active", node.dataset.filter === "all"));
    applyFilters();
  });
}
