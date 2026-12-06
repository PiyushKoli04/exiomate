import { initAppPage } from "../app.js";
import { getActiveTrack, getProblemsForTopic } from "../../../data/catalog.js";
import { isSolved } from "../../../firebase/firestore.js";
import { $, $$, escapeHTML, icon } from "../utils.js";

const ACTIVE_TRACK = getActiveTrack();
const { levels: LEVELS, topics: TOPICS, problems: PROBLEMS } = ACTIVE_TRACK;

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
  const solvedTotal = PROBLEMS.filter((problem) => isSolved(problem.id)).length;
  const completedLevels = TOPICS.filter((topic) => topicProgress(topic).complete).length;
  const currentTopic = TOPICS.find((topic) => !topicProgress(topic).complete) || TOPICS[TOPICS.length - 1];
  const percent = Math.round((solvedTotal / Math.max(1, PROBLEMS.length)) * 100);

  $("#roadmap-levels-done").textContent = `${completedLevels} / ${TOPICS.length}`;
  $("#roadmap-solved").textContent = `${solvedTotal} / ${PROBLEMS.length}`;
  $("#roadmap-next-level").textContent = `Level ${currentTopic.level}`;
  $("#roadmap-hero-percent").textContent = `${percent}%`;
  $("#roadmap-hero-ring").style.setProperty("--progress", percent);

  const currentProgress = topicProgress(currentTopic);
  $("#roadmap-resume-title").textContent =
    solvedTotal === 0 ? `Start with ${currentTopic.title}` : currentProgress.solved ? `Continue ${currentTopic.title}` : `Open ${currentTopic.title}`;
  $("#roadmap-resume-caption").textContent = `Level ${currentTopic.level} · ${currentTopic.minutes} minutes · ${currentTopic.engineLabel}`;
  $("#roadmap-resume-link").href = `topic.html?topic=${encodeURIComponent(currentTopic.id)}`;

  const state = { filter: "all", search: "" };

  function levelCard(topic) {
    const level = LEVELS.find((item) => item.id === topic.level) || LEVELS[0];
    const progress = topicProgress(topic);
    const isCurrent = topic.id === currentTopic.id;
    const status = progress.complete
      ? { label: "Complete", tone: "done" }
      : progress.solved > 0
        ? { label: "In progress", tone: "progress" }
        : isCurrent
          ? { label: "Up next", tone: "progress" }
          : { label: "Not started", tone: "" };
    const percent = progress.total ? Math.round((progress.solved / progress.total) * 100) : 0;
    const classes = ["level-card", progress.complete ? "is-complete" : "", isCurrent && !progress.complete ? "is-current" : ""]
      .filter(Boolean)
      .join(" ");
    return `
      <a class="${classes}" style="--level-color:${level.color}" href="topic.html?topic=${encodeURIComponent(topic.id)}" data-level="${topic.level}">
        <div class="level-top">
          <span class="level-number">${String(topic.level).padStart(2, "0")}</span>
          <div class="level-top-copy">
            <span class="level-tier">Level ${topic.level} · ${escapeHTML(level.name)}</span>
            <h3>${escapeHTML(topic.title)}</h3>
          </div>
          <span class="level-status ${status.tone}">${status.label}</span>
        </div>
        <p class="level-desc">${escapeHTML(topic.tagline)} ${escapeHTML(topic.summary)}</p>
        <div class="level-tags">
          <span class="level-tag">${escapeHTML(topic.engineLabel)}</span>
          <span class="level-tag">${topic.minutes} min</span>
          <span class="level-tag">${progress.total} problem${progress.total === 1 ? "" : "s"}</span>
        </div>
        <div class="level-foot">
          <div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>
          <span>${progress.solved} / ${progress.total}</span>
          ${progress.complete ? icon("check-circle", 14) : icon("chevron-right", 14)}
        </div>
      </a>`;
  }

  function applyFilters() {
    const cards = $$("#roadmap-grid .level-card");
    let visible = 0;
    cards.forEach((card) => {
      const topic = TOPICS.find((item) => item.level === Number(card.dataset.level));
      if (!topic) return;
      const progress = topicProgress(topic);
      const haystack = `${topic.title} ${topic.tagline} ${topic.summary} ${topic.engineLabel} ${LEVELS[topic.level - 1]?.name || ""}`.toLowerCase();
      const matchesSearch = !state.search || haystack.includes(state.search);
      const matchesFilter =
        state.filter === "all" ||
        (state.filter === "complete" && progress.complete) ||
        (state.filter === "progress" && progress.solved > 0 && !progress.complete) ||
        (state.filter === "new" && progress.solved === 0);
      const show = matchesSearch && matchesFilter;
      card.hidden = !show;
      if (show) visible += 1;
    });
    $("#roadmap-result-count").textContent = state.search || state.filter !== "all" ? `${visible} level${visible === 1 ? "" : "s"} shown` : `${TOPICS.length} levels · all topics`;
    $("#roadmap-empty").hidden = visible > 0;
    $("#roadmap-grid").hidden = visible === 0;
  }

  $("#roadmap-grid").innerHTML = TOPICS.map(levelCard).join("");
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
