import { initAppPage, trackSwitcherMarkup, wireTrackSwitcher } from "../app.js?v=20261211c";
import { getProblemsForTopic, getTopic } from "../../../data/catalog.js";
import { isSolved } from "../../../firebase/firestore.js?v=20261211c";
import {
  getContinueTarget,
  getTrackLessonStates,
  isTopicLocked,
  lessonStepHref,
  premiumHref,
} from "../lesson-flow.js?v=20261211c";
import { activeTrack } from "../track-context.js";
import { $, $$, escapeHTML, icon } from "../utils.js";

const ACTIVE_TRACK = activeTrack();
const { levels: LEVELS = [], topics: TOPICS = [], stages: TRACK_STAGES = [] } = ACTIVE_TRACK;
const roadmapFilterState = { filter: "all", stage: "all", search: "" };
const expandedLevels = new Set();
let listenersBound = false;

const boot = await initAppPage({ active: "roadmap" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initRoadmap();
  window.addEventListener("algoverse:synced", (event) => {
    if (event.detail?.changed) initRoadmap();
  });
}

function topicProgress(topic) {
  const problems = getProblemsForTopic(topic.id);
  const solved = problems.filter((problem) => isSolved(problem.id)).length;
  return { total: problems.length, solved, complete: problems.length > 0 && solved === problems.length };
}

function buildStages() {
  if (Array.isArray(TRACK_STAGES) && TRACK_STAGES.length) return TRACK_STAGES;
  return [{
    id: 1,
    title: ACTIVE_TRACK.title,
    shortTitle: "All levels",
    levels: LEVELS.map((l) => l.id),
    difficulty: "Progressive",
  }];
}

function formatPrereqs(topic) {
  const prereqs = topic.prerequisites || [];
  if (!prereqs.length) return "No prerequisites — start here";
  const labels = prereqs.map((id) => getTopic(id)?.title || id);
  return `Prereq: ${labels.join(", ")}`;
}

function initRoadmap() {
  const state = roadmapFilterState;
  const rows = getTrackLessonStates(ACTIVE_TRACK);
  const rowByTopicId = new Map(rows.map((r) => [r.topic.id, r]));
  const target = getContinueTarget(ACTIVE_TRACK);
  const stages = buildStages();

  const solvedTotal = ACTIVE_TRACK.problems.filter((problem) => isSolved(problem.id)).length;
  const completedLevelsCount = LEVELS.filter((lvl) => {
    const lvlTopics = TOPICS.filter((t) => t.level === lvl.id);
    return lvlTopics.length > 0 && lvlTopics.every((t) => topicProgress(t).complete);
  }).length;
  const percent = Math.round((solvedTotal / Math.max(1, ACTIVE_TRACK.problems.length)) * 100);

  const currentTopic = target?.topic || TOPICS[0];
  if (!expandedLevels.size && currentTopic) {
    expandedLevels.add(currentTopic.level);
  }

  $("#roadmap-levels-done").textContent = `${completedLevelsCount} / ${LEVELS.length}`;
  $("#roadmap-solved").textContent = `${solvedTotal} / ${ACTIVE_TRACK.problems.length}`;
  $("#roadmap-next-level").textContent = currentTopic ? `Level ${currentTopic.level}` : "Complete";
  $("#roadmap-hero-percent").textContent = `${percent}%`;
  $("#roadmap-hero-ring").style.setProperty("--progress", percent);

  const bannerTitle = $("#roadmap-banner-title");
  if (bannerTitle) {
    bannerTitle.textContent = stages.length > 1
      ? `${ACTIVE_TRACK.title}. ${LEVELS.length} levels across ${stages.length} stages.`
      : `${ACTIVE_TRACK.title}. ${LEVELS.length} levels.`;
  }

  $("#roadmap-resume-title").textContent = target?.locked
    ? `${currentTopic.title} is premium`
    : target?.state?.started
      ? `Continue ${currentTopic.title}`
      : `Start with ${currentTopic.title}`;
  $("#roadmap-resume-caption").textContent = target?.step
    ? `Level ${currentTopic.level} · ${target.step.label} · ${target.step.minutes} min · ${currentTopic.engineLabel}`
    : `Level ${currentTopic.level} · ${currentTopic.minutes} minutes · ${currentTopic.engineLabel}`;
  $("#roadmap-resume-link").href = target?.href || `topic.html?topic=${encodeURIComponent(currentTopic.id)}`;
  const resumeLink = $("#roadmap-resume-link");
  if (resumeLink) {
    resumeLink.innerHTML = `${target?.locked ? "Unlock" : target?.state?.started ? "Continue" : "Start"} ${icon("arrow-right", 14)}`;
  }

  const stageHost = $("#roadmap-stages");
  const trackSlot = $("#roadmap-track-slot");
  if (trackSlot) {
    trackSlot.innerHTML = trackSwitcherMarkup({ hrefSingle: "tracks.html" });
    wireTrackSwitcher(trackSlot);
  }
  if (stageHost) {
    if (stages.length > 1) {
      stageHost.hidden = false;
      stageHost.innerHTML = [
        `<button class="stage-chip${roadmapFilterState.stage === "all" ? " is-active" : ""}" type="button" data-stage-filter="all">All ${stages.length} stages (${LEVELS.length} levels)</button>`,
        ...stages.map(
          (st) =>
            `<button class="stage-chip${String(roadmapFilterState.stage) === String(st.id) ? " is-active" : ""}" type="button" data-stage-filter="${st.id}"><span>S${st.id}</span> ${escapeHTML(st.shortTitle)}</button>`
        ),
      ].join("");
    } else {
      stageHost.hidden = true;
    }
  }

  function moduleCardHtml(mod) {
    const row = rowByTopicId.get(mod.id);
    const lessonState = row?.state || { unlocked: true, complete: false, started: false, totalSteps: 0, completedSteps: 0, percent: 0 };
    const progress = topicProgress(mod);
    const locked = isTopicLocked(ACTIVE_TRACK, mod, { state: lessonState });
    const isCurrent = mod.id === currentTopic.id && !lessonState.complete;
    const href = locked ? premiumHref(mod) : lessonStepHref(mod, lessonState.continueStep);
    const subtopics = Array.isArray(mod.subtopics) ? mod.subtopics : [];

    const watchDone = lessonState.counts?.watch?.done >= (lessonState.counts?.watch?.total || 1);
    const checkDone = lessonState.counts?.check?.done >= (lessonState.counts?.check?.total || 1);
    const solveCount = `${progress.solved}/${progress.total}`;
    const actionLabel = locked ? "Unlock" : lessonState.complete ? "Review" : lessonState.started ? "Continue" : "Start module";

    return `
      <div class="module-card${isCurrent ? " is-current" : ""}${lessonState.complete ? " is-complete" : ""}${locked ? " is-locked" : ""}" data-module="${escapeHTML(mod.id)}">
        <div class="module-top">
          <div class="module-info">
            <div class="module-badges">
              <span class="module-tag">${mod.moduleIndex ? `Module ${mod.moduleIndex}` : mod.engineLabel}</span>
              <span class="module-diff is-${escapeHTML((mod.difficulty || "Beginner").toLowerCase())}">${escapeHTML(mod.difficulty || "Beginner")}</span>
              <span class="module-time">${mod.minutes} min</span>
              <span class="module-time">Watch${watchDone ? " ✓" : ""} · Check${checkDone ? " ✓" : ""} · ${solveCount} solve</span>
            </div>
            <h4>${escapeHTML(mod.title)}</h4>
            <p class="module-tagline">${escapeHTML(mod.tagline)}</p>
            <span class="module-prereq">${escapeHTML(formatPrereqs(mod))}</span>
          </div>
          <a class="level-action${isCurrent ? " is-primary" : ""}" href="${href}">
            ${escapeHTML(actionLabel)} ${icon(locked ? "lock" : isCurrent ? "arrow-right" : "chevron-right", 13)}
          </a>
        </div>
        ${
          subtopics.length
            ? `<div class="module-subtopics">
                <span class="module-subtopics-head">Lessons & topics (${subtopics.length}):</span>
                <div class="module-subtopics-grid">
                  ${subtopics
                    .map((sub, idx) => {
                      const subHref = locked
                        ? premiumHref(mod)
                        : `topic.html?topic=${encodeURIComponent(mod.id)}&scene=${idx}`;
                      return `<a class="module-subtopic-link" href="${subHref}" title="Watch lesson: ${escapeHTML(sub)}">${icon("play", 10)} <span>${escapeHTML(sub)}</span></a>`;
                    })
                    .join("")}
                </div>
              </div>`
            : ""
        }
      </div>`;
  }

  function levelCardHtml(level) {
    const mods = TOPICS.filter((t) => t.level === level.id);
    if (!mods.length) return "";
    const totalProblems = mods.reduce((s, m) => s + topicProgress(m).total, 0);
    const totalSolved = mods.reduce((s, m) => s + topicProgress(m).solved, 0);
    const totalMinutes = level.minutes || mods.reduce((s, m) => s + (m.minutes || 15), 0);
    const allComplete = mods.every((m) => topicProgress(m).complete);
    const anyLocked = mods.every((m) => isTopicLocked(ACTIVE_TRACK, m, { state: rowByTopicId.get(m.id)?.state }));
    const anyStarted = mods.some((m) => rowByTopicId.get(m.id)?.state?.started);
    const hasCurrent = mods.some((m) => m.id === currentTopic.id);
    const isExpanded = expandedLevels.has(level.id);

    const activeMod = mods.find((m) => m.id === currentTopic.id) || mods[0];
    const activeState = rowByTopicId.get(activeMod.id)?.state;
    const primaryHref = anyLocked
      ? premiumHref(activeMod)
      : lessonStepHref(activeMod, activeState?.continueStep);

    const subtopicTotal = mods.reduce((s, m) => s + (m.subtopics?.length || 0), 0);
    const levelStatus = allComplete
      ? "complete"
      : anyStarted
        ? "progress"
        : "new";

    const nodeInner = allComplete
      ? icon("check", 16)
      : anyLocked
        ? icon("lock", 14)
        : String(level.id).padStart(2, "0");

    const classes = [
      "level-panel",
      allComplete ? "is-complete" : "",
      hasCurrent ? "is-current" : "",
      anyStarted ? "is-started" : "",
      anyLocked ? "is-locked" : "",
      isExpanded ? "is-open" : "",
    ]
      .filter(Boolean)
      .join(" ");

    const badgeHtml = anyLocked
      ? `<span class="level-status is-locked">${icon("lock", 11)} Pro</span>`
      : allComplete
        ? `<span class="level-status done">${icon("check", 11)} Complete</span>`
        : hasCurrent
          ? `<span class="level-status progress">${anyStarted ? "In progress" : "Up next"}</span>`
          : "";

    const actionText = anyLocked ? "Unlock" : allComplete ? "Review" : anyStarted ? "Continue" : "Start";

    return `
      <article class="${classes}" style="--level-color:${level.color}" data-level="${level.id}" data-stage="${level.stage || 1}" data-status="${levelStatus}">
        <div class="level-panel-head">
          <button class="level-toggle-btn" type="button" data-level-toggle="${level.id}" aria-expanded="${isExpanded}">
            <span class="level-number">${nodeInner}</span>
            <div class="level-main">
              <div class="level-meta-row">
                <span class="level-tier">Level ${String(level.id).padStart(2, "0")}</span>
                <span class="level-dot" aria-hidden="true">·</span>
                <span>${escapeHTML(level.difficulty || "Progressive")}</span>
                <span class="level-dot" aria-hidden="true">·</span>
                <span>${totalMinutes} min</span>
                <span class="level-dot" aria-hidden="true">·</span>
                <span>${mods.length} module${mods.length === 1 ? "" : "s"}${subtopicTotal ? ` · ${subtopicTotal} topics` : ""}</span>
                <span class="level-dot" aria-hidden="true">·</span>
                <span>${totalSolved}/${totalProblems} solved</span>
              </div>
              <h3>${escapeHTML(level.name)}</h3>
              <p class="level-desc">${escapeHTML(level.description)}</p>
            </div>
          </button>
          <div class="level-side">
            ${badgeHtml}
            <a class="level-action${hasCurrent ? " is-primary" : ""}" href="${primaryHref}">
              ${escapeHTML(actionText)} ${icon(hasCurrent ? "arrow-right" : anyLocked ? "lock" : "chevron-right", 14)}
            </a>
            <button class="level-chevron-btn" type="button" data-level-toggle="${level.id}" aria-label="Toggle Level ${level.id} modules" aria-expanded="${isExpanded}">
              ${icon("chevron-down", 16)}
            </button>
          </div>
        </div>
        <div class="level-modules" ${isExpanded ? "" : "hidden"}>
          ${mods.map(moduleCardHtml).join("")}
        </div>
      </article>`;
  }

  function renderRoadmap() {
    const grid = $("#roadmap-grid");
    grid.innerHTML = stages
      .map((stage) => {
        const stageLevels = LEVELS.filter((lvl) => (lvl.stage || 1) === stage.id);
        return `
          <section class="roadmap-stage-group" data-stage-section="${stage.id}">
            ${
              stages.length > 1
                ? `<div class="roadmap-stage-head">
                    <div class="roadmap-stage-title">
                      <span class="stage-pill">Stage ${stage.id}</span>
                      <h3>${escapeHTML(stage.title.replace(/^Stage \d+\s*[—-]\s*/i, ""))}</h3>
                    </div>
                    <span class="stage-meta">Levels ${String(stage.levels[0]).padStart(2, "0")}–${String(stage.levels[stage.levels.length - 1]).padStart(2, "0")} · ${escapeHTML(stage.difficulty)}</span>
                  </div>`
                : ""
            }
            <div class="roadmap-stage-levels">
              ${stageLevels.map(levelCardHtml).join("")}
            </div>
          </section>`;
      })
      .join("");
    applyFilters();
  }

  function applyFilters() {
    const stageSections = $$("#roadmap-grid .roadmap-stage-group");
    const searching = Boolean(state.search);
    let visibleLevels = 0;

    stageSections.forEach((sec) => {
      const stageId = sec.dataset.stageSection;
      const stageMatch = state.stage === "all" || String(state.stage) === String(stageId);
      let stageHasVisible = false;

      $$(".level-panel", sec).forEach((panel) => {
        const lvlId = Number(panel.dataset.level);
        const level = LEVELS.find((item) => item.id === lvlId);
        const mods = TOPICS.filter((t) => t.level === lvlId);
        const levelText = [
          `level ${lvlId}`,
          level?.name || "",
          level?.description || "",
          ...mods.flatMap((m) => [m.title, m.tagline, m.pattern, ...(m.subtopics || [])]),
        ]
          .join(" ")
          .toLowerCase();

        const matchesSearch = !searching || levelText.includes(state.search);
        const matchesStatus = state.filter === "all" || panel.dataset.status === state.filter;
        const show = stageMatch && matchesSearch && matchesStatus;

        panel.hidden = !show;
        if (show) {
          visibleLevels += 1;
          stageHasVisible = true;
          const body = panel.querySelector(".level-modules");
          const shouldOpen = searching || expandedLevels.has(lvlId);
          panel.classList.toggle("is-open", shouldOpen);
          if (body) body.hidden = !shouldOpen;
          panel.querySelectorAll("[data-level-toggle]").forEach((btn) => {
            btn.setAttribute("aria-expanded", String(shouldOpen));
          });
        }
      });

      sec.hidden = !stageHasVisible;
    });

    $("#roadmap-result-count").textContent =
      state.search || state.filter !== "all" || state.stage !== "all"
        ? `${visibleLevels} level${visibleLevels === 1 ? "" : "s"} shown`
        : `${LEVELS.length} levels · ${TOPICS.length} modules · ${ACTIVE_TRACK.premiumTopicIds.length} pro modules`;
    $("#roadmap-empty").hidden = visibleLevels > 0;
    $("#roadmap-grid").hidden = visibleLevels === 0;
  }

  renderRoadmap();

  if (!listenersBound) {
    listenersBound = true;

    $("#roadmap-grid").addEventListener("click", (event) => {
      const toggle = event.target instanceof Element ? event.target.closest("[data-level-toggle]") : null;
      if (!toggle) return;
      const lvlId = Number(toggle.dataset.levelToggle);
      if (expandedLevels.has(lvlId)) expandedLevels.delete(lvlId);
      else expandedLevels.add(lvlId);
      applyFilters();
    });

    $("#roadmap-stages")?.addEventListener("click", (event) => {
      const btn = event.target instanceof Element ? event.target.closest("[data-stage-filter]") : null;
      if (!btn) return;
      state.stage = btn.dataset.stageFilter || "all";
      $$("[data-stage-filter]").forEach((node) => node.classList.toggle("is-active", node === btn));
      applyFilters();
    });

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
      state.stage = "all";
      $("#roadmap-search").value = "";
      $$("[data-filter]").forEach((node) => node.classList.toggle("is-active", node.dataset.filter === "all"));
      $$("[data-stage-filter]").forEach((node) => node.classList.toggle("is-active", node.dataset.stageFilter === "all"));
      applyFilters();
    });
  }
}
