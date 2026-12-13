import { initAppPage, refreshAppHeader } from "../app.js?v=20261213a";
import { getArenaNeighbours, getArenaProblems, getProblem, getProblemNeighbours, getTopic, getTrack } from "../../../data/catalog.js";
import { computeGlobalSolvedSummary, computeProblemStats, problemArenaHref, renderArenaBrowser } from "../arena-ui.js?v=20261213a";
import { getApproach } from "../../../data/approaches.js";
import { lessonWatch } from "../../../data/lessons.js";
import { mountApproachPlayer } from "../approach-player.js";
import { createWatchPlayer } from "../watch-player.js";
import { getAttempts, getProfile, getSolved, isSolved, recordAttempt, recordHintUsage, recordSolve, saveProfile, streakInfo } from "../../../firebase/firestore.js?v=20261213a";
import { deepEqual, executePython, unorderedEqual } from "../../../core/interpreter.js";
import { ExecutionSession } from "../../../core/execution-manager.js";
import { ENGINE_INFO, resolveEngineName } from "../../../engines/index.js";
import { createCodeEditor } from "../editor.js";
import { mountVizControls } from "../viz-controls.js";
import { IdleTracker } from "../../../companion/idle-tracker.js";
import { HintEngine, hintKindLabel } from "../../../companion/hint-engine.js";
import { HintPreviewRenderer } from "../../../companion/hint-preview-renderer.js";
import {
  completeLessonStep,
  getLessonState,
  isTopicLocked,
  lessonStepHref,
  nextTopic,
  premiumHref,
  saveLessonCurrent,
} from "../lesson-flow.js?v=20261213a";
import { modeBadge } from "../lesson-ui.js";
import { activeTrack } from "../track-context.js";
import {
  $,
  $$,
  clamp,
  confirmDialog,
  currentTheme,
  debounce,
  difficultyClass,
  difficultyLabel,
  escapeHTML,
  getParam,
  icon,
  toast,
} from "../utils.js";

const requestedProblemId = getParam("problem");
const resolvedProblem = requestedProblemId ? getProblem(requestedProblemId) : null;

if (requestedProblemId && !resolvedProblem) {
  window.location.replace("practice.html");
} else if (!requestedProblemId) {
  document.body.classList.remove("lesson-view", "practice-view", "lesson-focus");
  document.body.classList.add("practice-hub-mode");
  const mainEl = document.getElementById("practice-main");
  if (mainEl) mainEl.classList.remove("lesson-page", "practice-page");
  const solverRoot = document.getElementById("practice-solver-root");
  if (solverRoot) solverRoot.hidden = true;
  const hubMount = document.getElementById("practice-hub-mount");
  if (hubMount) hubMount.hidden = false;

  const boot = await initAppPage({ active: "practice", mountHeader: true });
  if (boot && hubMount) {
    const requestedTrack = getParam("track");
    const browser = renderArenaBrowser(hubMount, {
      mode: "hub",
      trackId: requestedTrack && getTrack(requestedTrack) ? requestedTrack : "all",
    });
    window.addEventListener("algoverse:synced", () => browser?.refresh());
  }
} else {
  const boot = await initAppPage({ active: "practice", mountHeader: false });
  if (boot) {
    document.querySelectorAll("[data-icon]").forEach((host) => {
      host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 14));
    });
    initPractice(resolvedProblem);
  }
}

function asArray(value) {
  return Array.isArray(value) ? value : [value];
}

function formatValue(value) {
  if (value === undefined) return "undefined";
  if (typeof value === "string") return JSON.stringify(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function formatArgs(args) {
  try {
    return JSON.stringify(args);
  } catch {
    return String(args);
  }
}

function readIdleThreshold() {
  let seconds = 60;
  try {
    const stored = Number(localStorage.getItem("algoverse:companion-idle"));
    if (Number.isFinite(stored) && stored >= 10) seconds = stored;
  } catch {
    seconds = 60;
  }
  return clamp(seconds, 10, 300);
}

function formatInlineCode(text) {
  return escapeHTML(String(text || "")).replace(
    /`([^`]+)`|\*\*([^*]+)\*\*/g,
    (_, code, bold) => (code !== undefined ? `<code class="inline-code">${code}</code>` : `<strong>${bold}</strong>`)
  );
}

function renderExampleValueHtml(raw) {
  const str = String(raw ?? "");
  if (str.startsWith('"') && str.endsWith('"') && str.includes("\\n")) {
    try {
      const parsed = JSON.parse(str);
      if (typeof parsed === "string" && parsed.includes("\n")) {
        return `<pre class="example-screen">${escapeHTML(parsed)}</pre>`;
      }
    } catch {
      /* keep raw formatting if malformed */
    }
  }
  return `<span class="out">${escapeHTML(str)}</span>`;
}

function inferProblemEngine(problem, topic) {
  if (problem?.visual?.engine) return problem.visual.engine;
  const topicEng = topic?.engine;
  if (topicEng && topicEng !== "array") return topicEng;
  const firstArgs = Array.isArray(problem?.tests?.[0]?.args) ? problem.tests[0].args : [];
  const hasArrayArg = firstArgs.some((arg) => Array.isArray(arg));
  const sol = String(problem?.solution || "");
  if (!hasArrayArg && !sol.includes(".append(") && !sol.includes(".sort(")) return "flow";
  return topicEng || "array";
}

function formatDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  if (total < 60) return `${Math.max(1, total)}s`;
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
}

function practiceHref(problem, topic = null, step = null) {
  const query = new URLSearchParams({ problem: problem.id });
  if (topic?.id) query.set("topic", topic.id);
  if (step?.id) query.set("step", step.id);
  return `practice.html?${query.toString()}`;
}

function initPractice(problem) {
  if (!problem) return;
  const PROBLEM_TRACK = getTrack(problem.track) || activeTrack();
  const explicitStage = ["think", "read", "code"].includes(getParam("stage")) ? getParam("stage") : "";
  const isArenaSession = Boolean(problem.isArena || getParam("mode") === "arena");
  const fromParam = getParam("from") || (isArenaSession ? "practice" : "");
  const backToListHref = () => (fromParam === "problems" ? `problems.html?track=${encodeURIComponent(PROBLEM_TRACK.id)}` : "practice.html");

  const realTopic = getTopic(problem.topicId) || getTopic(getParam("topic"));
  if (!isArenaSession && !realTopic) return;
  const topic = realTopic || {
    id: problem.topicId || `${PROBLEM_TRACK.id}-arena`,
    title: problem.category || problem.topicTitle || "Practice",
    level: problem.number ? `#${problem.number}` : 1,
    track: PROBLEM_TRACK.id,
    tagline: PROBLEM_TRACK.tagline || problem.title,
    summary: asArray(problem.prompt || "")[0] || problem.title,
    keyPoints: [problem.title, problem.category || PROBLEM_TRACK.title],
    explanation: [],
    lessonSteps: [],
    engine: problem.visual?.engine || "flow",
  };

  let lessonState = getLessonState(topic);
  if (!isArenaSession && realTopic && isTopicLocked(PROBLEM_TRACK, realTopic, { state: lessonState })) {
    window.location.replace(premiumHref(realTopic));
    return;
  }
  const requestedStep = getParam("step");
  let lessonStep = !isArenaSession && requestedStep
    ? lessonState.steps.find((step) => step.id === requestedStep && step.mode === "practice")
    : null;
  lessonStep = lessonStep || (!isArenaSession ? lessonState.steps.find((step) => step.mode === "practice" && step.problemId === problem.id) || null : null);
  if (lessonStep) {
    saveLessonCurrent(topic.id, lessonStep.id).catch((error) => console.warn("EXIOMATE: could not save practice position.", error));
  }
  renderSolveProgress(lessonState);
  if (!isArenaSession && getParam("problem") !== problem.id) {
    history.replaceState({}, "", practiceHref(problem, topic, lessonStep));
  }

  document.title = `${problem.title} — Practice · EXIOMATE`;
  document.querySelector('meta[name="description"]')?.setAttribute("content", `Solve ${problem.title} in EXIOMATE with live tests, a visual trace, and layered hints.`);

  const neighbours = isArenaSession
    ? getArenaNeighbours(PROBLEM_TRACK.id, problem.id, { includeSyllabus: !problem.isArena })
    : getProblemNeighbours(problem.topicId, problem.id);
  const engineName = resolveEngineName(inferProblemEngine(problem, topic));
  const engineInfo = ENGINE_INFO[engineName] || ENGINE_INFO.array;
  const followUp = problem.followUp || null;
  const thresholdSeconds = readIdleThreshold();
  const practiceStartedAt = Date.now();

  let roundMode = followUp && getParam("round") === "similar" ? "similar" : "worked";
  const activeChallenge = () => (roundMode === "similar" && followUp ? followUp : problem);
  const buildSuggestionCtx = (item) => ({
    solution: item?.solution || "",
    params: Array.isArray(item?.params) ? item.params : Array.isArray(problem?.params) ? problem.params : [],
    fnName: item?.functionName || null,
    level: topic?.level || 1,
  });
  const challengeStarter = (item) => item?.starter?.python || item?.starterCode?.python || (typeof item?.starter === "string" ? item.starter : "") || "";
  const challengeDraftKey = (item) => `algoverse:draft:${problem.id}${item?.id && item.id !== problem.id ? `:similar` : ""}`;
  const challengeSignature = (item) => `${item?.functionName || "__script__"}::${item?.compareMode || "deep"}::${challengeStarter(item).trim()}`;
  const isLegacyMismatchedDraft = (saved, item) => {
    const code = String(saved || "");
    if (!code.trim()) return false;
    const isScript = !item?.functionName || item?.compareMode === "stdout";
    if (isScript) {
      if (/^\s*def\s+welcome_coder\s*\(/m.test(code)) return true;
      if (/^\s*def\s+\w+\s*\(/m.test(code) && (/# Write your solution here\./i.test(code) || /\n\s*pass\s*$/m.test(code) || /Welcome to Python,\s*\{name\}/i.test(code))) {
        return true;
      }
      return false;
    }
    const hasSomeDef = code.match(/^\s*def\s+([a-zA-Z_]\w*)\s*\(/m);
    if (hasSomeDef && hasSomeDef[1] !== item.functionName && /# Write your solution here\./i.test(code)) {
      return true;
    }
    return false;
  };
  const readValidDraft = (key, item) => {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return null;
      const expectedSig = challengeSignature(item);
      const savedSig = localStorage.getItem(`${key}:sig`);
      if (savedSig && savedSig !== expectedSig) {
        localStorage.removeItem(key);
        localStorage.removeItem(`${key}:sig`);
        return null;
      }
      if (!savedSig && isLegacyMismatchedDraft(saved, item)) {
        localStorage.removeItem(key);
        return null;
      }
      if (!savedSig) localStorage.setItem(`${key}:sig`, expectedSig);
      return saved;
    } catch {
      return null;
    }
  };
  const writeValidDraft = (key, item, value) => {
    try {
      if (String(value || "").trim()) {
        localStorage.setItem(key, value);
        localStorage.setItem(`${key}:sig`, challengeSignature(item));
      } else {
        localStorage.removeItem(key);
        localStorage.removeItem(`${key}:sig`);
      }
    } catch {
      /* storage can be unavailable */
    }
  };
  const clearDraftStorage = (key) => {
    try {
      localStorage.removeItem(key);
      localStorage.removeItem(`${key}:sig`);
    } catch {
      /* ignore */
    }
  };
  const isSimilarSolved = () => {
    try {
      const map = JSON.parse(localStorage.getItem("exiomate:similar-solved") || "{}");
      return Boolean(map?.[problem.id]);
    } catch {
      return false;
    }
  };
  const markSimilarSolved = () => {
    try {
      const map = JSON.parse(localStorage.getItem("exiomate:similar-solved") || "{}");
      map[problem.id] = Date.now();
      localStorage.setItem("exiomate:similar-solved", JSON.stringify(map));
    } catch {
      /* ignore storage failure */
    }
  };

  let starter = challengeStarter(activeChallenge());
  let draftKey = challengeDraftKey(activeChallenge());

  let editor = null;
  let session = null;
  let thinkStagePlayer = null;
  let approachModalPlayer = null;
  let topicWatchModalPlayer = null;
  let controls = null;
  let hintEngine = null;
  let previewRenderer = null;
  let idleTracker = null;
  let idleInterval = null;
  let running = false;
  let lastResult = null;
  let idleSuggested = false;
  let passedHere = false;
  let nextTarget = null;
  let openApproachModal = () => {};
  let openTopicModal = () => {};
  let currentSolveStage = explicitStage || (isArenaSession ? "code" : "think");
  let activeArenaTab = "description";

  let mobilePane = "problem";

  renderHead();
  renderDescription();
  setupSolveFlowStages();
  setupApproachModal();
  setupTopicModal();
  renderPracticeBar();
  setupPracticeBar();
  setupMobileWorkspaceTabs();
  setupEditor();
  setupSession();
  setupVisualizerToggle();
  setupCompletionCard();
  setupCompanion();

  function setupSolveFlowStages() {
    const pageInner = $(".practice-page-inner");
    const thinkStage = $("#practice-stage-think");
    const readStage = $("#practice-stage-read");
    const codeStage = $("#practice-stage-code");
    const thinkHost = $("#practice-think-host");
    const readHost = $("#practice-read-host");
    const mobileBar = $("#practice-lesson-bar");
    const approach = getApproach(problem.id, problem);

    if (!thinkStage || !readStage || !codeStage) return;

    const flowBar = $("#solve-flow-bar");
    if (flowBar) {
      flowBar.hidden = Boolean(isArenaSession && !explicitStage);
    }
    const topicToggleBtn = $("#topic-toggle");
    if (topicToggleBtn) {
      topicToggleBtn.hidden = Boolean(isArenaSession && !realTopic);
    }

    function renderReadStage() {
      if (!readHost) return;
      const item = activeChallenge();
      const prompt = asArray(item.prompt || "").filter(Boolean);
      const examples = item.examples || [];
      const rules = item.rules || item.constraints || [];
      const keyIdea = (topic.explanation && topic.explanation[0]) || null;
      readHost.innerHTML = `
        <div class="read-stage-head">
          <div class="read-stage-meta">
            <span class="solve-kicker">Level ${topic.level} · ${escapeHTML(topic.title)}</span>
            <span class="badge-difficulty ${difficultyClass(item.difficulty)}">${difficultyLabel(item.difficulty)}</span>
          </div>
          <h2>${escapeHTML(item.title)}</h2>
        </div>
        ${
          roundMode === "similar" && item.twistNote
            ? `<div class="practice-round-note">${escapeHTML(item.twistNote)}</div>`
            : ""
        }
        <div class="read-layout-grid">
          <div class="read-main-col">
            <div class="read-problem-body">
              <h3>Question</h3>
              ${prompt.map((p) => `<p>${formatInlineCode(p)}</p>`).join("")}
              ${
                rules.length
                  ? `<div class="read-rules">
                      <strong>Rules &amp; notes</strong>
                      <ul>${rules.map((r) => `<li>${formatInlineCode(r)}</li>`).join("")}</ul>
                    </div>`
                  : ""
              }
            </div>
          </div>
          <div class="read-side-col">
            ${
              keyIdea || topic.summary
                ? `<div class="read-concept-box">
                    <div class="read-concept-top">
                      <strong>Concept reminder: ${escapeHTML(keyIdea?.title || topic.title)}</strong>
                      <button class="topic-inline-btn" type="button" id="read-open-topic">
                        ${icon("book", 12)} Watch lesson video
                      </button>
                    </div>
                    <p>${escapeHTML(keyIdea?.body || topic.summary || "")}</p>
                  </div>`
                : ""
            }
            ${
              examples.length
                ? `<div class="read-examples">
                    <strong>Examples</strong>
                    <div class="read-examples-grid">
                      ${examples
                        .map(
                          (ex, idx) => `
                        <div class="example-block">
                          <div class="example-head">Example ${idx + 1}</div>
                          <div class="example-body">
                            <div><b>Input:</b> ${escapeHTML(String(ex.input))}</div>
                            <div><b>Screen / Output:</b> ${renderExampleValueHtml(ex.output)}</div>
                          </div>
                        </div>`
                        )
                        .join("")}
                    </div>
                  </div>`
                : ""
            }
          </div>
        </div>`;

      $("#read-open-topic")?.addEventListener("click", () => $("#topic-toggle")?.click());
    }

    function setSolveStage(stage) {
      currentSolveStage = stage;
      if (pageInner) pageInner.dataset.solveStage = stage;
      document.body.dataset.solveStage = stage;

      thinkStagePlayer?.destroy?.();
      thinkStagePlayer = null;
      if (stage !== "think" && thinkHost) thinkHost.innerHTML = "";

      thinkStage.hidden = stage !== "think";
      readStage.hidden = stage !== "read";
      codeStage.hidden = stage !== "code";
      if (mobileBar) mobileBar.hidden = stage !== "code";

      const order = ["think", "read", "code"];
      const activeIdx = order.indexOf(stage);
      $$("[data-solve-stage-btn]").forEach((btn) => {
        const idx = order.indexOf(btn.dataset.solveStageBtn);
        const isActive = idx === activeIdx;
        const isDone = idx < activeIdx;
        btn.classList.toggle("is-active", isActive);
        btn.classList.toggle("is-done", isDone);
        btn.setAttribute("aria-selected", String(isActive));
      });

      if (stage === "think") {
        if (thinkHost && approach) {
          thinkStagePlayer = mountApproachPlayer({ container: thinkHost, approach, problem, topic });
        } else if (thinkHost) {
          thinkHost.innerHTML = `<p class="solve-copy">${escapeHTML(topic.summary || problem.title)}</p>`;
        }
      } else if (stage === "read") {
        renderReadStage();
      } else if (stage === "code") {
        if (window.innerWidth <= 900) switchMobilePaneIfCompact("problem");
        session?.paint?.();
      }
    }

    $$("[data-solve-stage-btn]").forEach((btn) => {
      btn.addEventListener("click", () => setSolveStage(btn.dataset.solveStageBtn));
    });
    $$("[data-goto-stage]").forEach((btn) => {
      btn.addEventListener("click", () => setSolveStage(btn.dataset.gotoStage));
    });

    setSolveStage(currentSolveStage);
  }

  function topicStepHref(mode) {
    const match = lessonState.steps.find((item) => item.mode === mode);
    if (!match) return `topic.html?topic=${encodeURIComponent(topic.id)}`;
    return `topic.html?topic=${encodeURIComponent(topic.id)}&step=${encodeURIComponent(match.id)}`;
  }

  function switchRoundMode(mode) {
    if (!followUp || (mode !== "worked" && mode !== "similar")) return;
    roundMode = mode;
    const item = activeChallenge();
    starter = challengeStarter(item);
    draftKey = challengeDraftKey(item);
    passedHere = mode === "worked" ? isSolved(problem.id) : isSimilarSolved();
    lastResult = null;
    if (hintEngine && typeof hintEngine.reset === "function") hintEngine.reset();
    else hintEngine = new HintEngine({ problem: item, onUpdate: renderHints });
    renderHead();
    renderDescription();
    renderHints();
    renderPracticeBar();
    if (editor) {
      const saved = readValidDraft(draftKey, item);
      editor.setValue(saved || starter);
      editor.setSuggestionContext?.(buildSuggestionCtx(item));
      editor.highlightLine(0);
    }
    session?.reset?.();
    $("#test-summary").innerHTML = "";
    $("#test-list").innerHTML = "";
    $("#result-placeholder").hidden = false;
    $("#result-chip").hidden = true;
    clearConsole();
    setEditorStatus(mode === "similar" ? "Similar variation loaded — apply the same logic!" : "Worked example ready.", "");
  }

  function renderHead() {
    const item = activeChallenge();
    const totalTests = item.tests?.length || 0;
    const bread = $("#practice-breadcrumbs");
    if (bread) {
      bread.innerHTML = isArenaSession
        ? `
          <a href="practice.html">Practice Arena</a>
          ${icon("chevron-right", 11)}
          <a href="problems.html?track=${encodeURIComponent(PROBLEM_TRACK.id)}">${escapeHTML(PROBLEM_TRACK.title)}</a>
          ${icon("chevron-right", 11)}
          <span>${escapeHTML(problem.category || topic.title)}</span>`
        : `
          <a href="roadmap.html">${escapeHTML(PROBLEM_TRACK.title)}</a>
          ${icon("chevron-right", 11)}
          <a href="${topicStepHref("watch")}" title="Open topic Watch lesson">${escapeHTML(topic.title)}</a>`;
    }

    if (isArenaSession) {
      const brandLink = document.querySelector(".focus-bar .focus-brand");
      if (brandLink) brandLink.href = backToListHref();
      const exitLink = document.querySelector(".focus-bar .focus-exit");
      if (exitLink) {
        exitLink.href = backToListHref();
        const label = exitLink.querySelector(".focus-exit-label");
        if (label) label.textContent = "Problems";
      }
    }

    const modeSlot = $("#practice-mode-badge");
    if (modeSlot) modeSlot.innerHTML = modeBadge("practice");
    const stepBadge = $("#practice-step-badge");
    if (stepBadge) stepBadge.innerHTML = modeBadge("practice", lessonStep?.label || "Practice", { compact: true });
    const stepLabel = $("#practice-step-label");
    if (stepLabel) stepLabel.textContent = lessonStep ? `${lessonStep.label} of ${lessonStep.modeTotal} · ${topic.title}` : topic.title;
    $("#problem-title").textContent = isArenaSession && problem.number ? `${problem.number}. ${item.title}` : item.title;
    const difficulty = String(item.difficulty || "easy").toLowerCase();
    const difficultyBadge = $("#problem-difficulty");
    difficultyBadge.className = `badge-difficulty ${difficultyClass(difficulty)}`;
    difficultyBadge.textContent = difficultyLabel(difficulty);
    const doneThisRound = roundMode === "similar" ? isSimilarSolved() : isSolved(problem.id);
    $("#problem-solved").hidden = !doneThisRound;

    const metaHost = $("#practice-meta");
    if (metaHost) {
      metaHost.innerHTML = [
        `<span class="solve-meta-item">${isArenaSession ? escapeHTML(problem.category || topic.title) : `Level ${topic.level || "-"}`}</span>`,
        `<span class="solve-meta-item">${totalTests} test${totalTests === 1 ? "" : "s"}</span>`,
        `<span class="solve-meta-item">${problem.estimatedMinutes || 12} min</span>`,
      ].join('<span class="solve-meta-dot" aria-hidden="true">·</span>');
    }

    const stepFor = (problemId) => topic.lessonSteps?.find((step) => step.mode === "practice" && step.problemId === problemId) || null;
    const previous = neighbours.previous;
    const next = neighbours.next;
    const prevHref = isArenaSession
      ? (previous ? problemArenaHref(previous, { fromPage: fromParam || "practice" }) : backToListHref())
      : (previous ? practiceHref(previous, topic, stepFor(previous.id)) : `topic.html?topic=${encodeURIComponent(topic.id)}`);
    const nextHref = isArenaSession
      ? (next ? problemArenaHref(next, { fromPage: fromParam || "practice" }) : backToListHref())
      : (next ? practiceHref(next, topic, stepFor(next.id)) : `topic.html?topic=${encodeURIComponent(topic.id)}`);
    $("#problem-prev-link").href = prevHref;
    $("#problem-prev-link").toggleAttribute("disabled", !previous);
    $("#problem-prev-link").style.opacity = previous ? "" : "0.4";
    $("#problem-next-link").href = nextHref;
    $("#problem-position").textContent = `${Math.max(1, neighbours.index + 1)} / ${Math.max(1, neighbours.total)}`;
    $("#result-runtime").textContent = "Not run yet";
    $("#practice-engine").textContent = engineInfo.label;
    $("#hint-count").textContent = String(hintEngine?.hints?.length || item.hints?.length || 4);
    const barTitle = $("#lesson-bar-title");
    if (barTitle) barTitle.textContent = item.title;
    const barCap = $("#lesson-bar-caption");
    if (barCap) barCap.textContent = `${lessonStep?.label || problem.category || "Practice"} · ${PROBLEM_TRACK.title}`;
  }

  function renderArenaSubmissionPane(item) {
    const attempt = getAttempts()?.[problem.id] || null;
    const solved = Boolean(attempt && attempt.status !== "attempted");
    const runtimeLabel = Number(attempt?.bestRuntimeMs) > 0 ? `${attempt.bestRuntimeMs} ms` : "—";
    const statusText = solved ? "Accepted" : attempt?.status === "attempted" ? "Attempted" : "Not submitted yet";
    const timeText = attempt?.solvedAt || attempt?.lastAttemptAt;
    const formattedDate = timeText ? new Date(timeText).toLocaleString() : "—";

    return `<div class="arena-submission-card">
      <div class="arena-submission-head ${solved ? "is-pass" : ""}">
        ${icon(solved ? "check-circle" : "clock", 18)}
        <div>
          <strong>${statusText}</strong>
          <span>${escapeHTML(item.title)}</span>
        </div>
      </div>
      <div class="arena-submission-grid">
        <div><span>Attempts</span><b>${Number(attempt?.attempts) || 0}</b></div>
        <div><span>Best runtime</span><b>${runtimeLabel}</b></div>
        <div><span>Hints revealed</span><b>${hintEngine?.used || Number(attempt?.hintsUsed) || 0} / ${(hintEngine?.hints || item.hints || []).length}</b></div>
        <div><span>Last activity</span><b>${escapeHTML(formattedDate)}</b></div>
      </div>
      ${lastResult ? `<div class="arena-submission-last">Latest test run output captured below the editor.</div>` : `<div class="arena-submission-last">Click <strong>Run &amp; check</strong> to record a graded submission.</div>`}
    </div>`;
  }

  function renderArenaHintsPane(item) {
    const list = hintEngine?.hints || item.hints || [];
    const used = hintEngine?.used || 0;
    return `<div class="arena-hints-pane">
      <div class="arena-hints-head">
        <span>Progressive Hints (${used}/${list.length})</span>
        ${hintEngine?.hasMore ? `<button class="btn btn-primary btn-sm" type="button" id="arena-inline-reveal">${icon("lightbulb", 13)} Reveal hint ${used + 1}</button>` : `<span class="arena-hints-done">All revealed</span>`}
      </div>
      <div class="arena-hints-stack">
        ${list.map((h, idx) => {
          const unlocked = idx < used;
          return `<article class="arena-hint-card${unlocked ? " is-open" : " is-locked"}">
            <div class="arena-hint-top">
              <strong>Hint ${h.level || idx + 1} · ${escapeHTML(hintKindLabel(h.kind || "nudge"))}</strong>
              <span>${unlocked ? icon("check-circle", 13) : icon("lock", 13)}</span>
            </div>
            ${unlocked
              ? `<p>${escapeHTML(h.body || "")}</p>${h.code ? `<pre class="companion-hint-code">${escapeHTML(h.code)}</pre>` : ""}`
              : `<button type="button" class="btn btn-ghost btn-sm" data-inline-hint-level="${h.level || idx + 1}">Unlock hint ${h.level || idx + 1}</button>`}
          </article>`;
        }).join("")}
      </div>
    </div>`;
  }

  function renderDescription() {
    const item = activeChallenge();
    const prompt = asArray(item.prompt || "").filter(Boolean);
    const examples = item.examples || [];
    const constraints = item.constraints || item.rules || [];
    const hasApproach = !isArenaSession && Boolean(getApproach(problem.id, problem));
    const hintsTotal = (hintEngine?.hints || item.hints || []).length;
    const arenaTabsHtml = isArenaSession
      ? `<div class="arena-pane-tabs" role="tablist" aria-label="Problem panel sections">
          <button type="button" class="arena-pane-tab${activeArenaTab === "description" ? " is-active" : ""}" data-arena-tab="description">Description</button>
          <button type="button" class="arena-pane-tab${activeArenaTab === "hints" ? " is-active" : ""}" data-arena-tab="hints">Hints (${hintsTotal})</button>
          <button type="button" class="arena-pane-tab${activeArenaTab === "submission" ? " is-active" : ""}" data-arena-tab="submission">Submission</button>
        </div>`
      : "";

    if (isArenaSession && activeArenaTab === "hints") {
      $("#problem-description").innerHTML = `${arenaTabsHtml}${renderArenaHintsPane(item)}`;
      $$("[data-arena-tab]", $("#problem-description")).forEach((btn) => {
        btn.addEventListener("click", () => {
          activeArenaTab = btn.dataset.arenaTab || "description";
          renderDescription();
        });
      });
      $("#arena-inline-reveal")?.addEventListener("click", () => {
        revealNextHint();
        renderDescription();
      });
      $$("[data-inline-hint-level]", $("#problem-description")).forEach((btn) => {
        btn.addEventListener("click", () => {
          revealHintLevel(Number(btn.dataset.inlineHintLevel));
          renderDescription();
        });
      });
      return;
    }

    if (isArenaSession && activeArenaTab === "submission") {
      $("#problem-description").innerHTML = `${arenaTabsHtml}${renderArenaSubmissionPane(item)}`;
      $$("[data-arena-tab]", $("#problem-description")).forEach((btn) => {
        btn.addEventListener("click", () => {
          activeArenaTab = btn.dataset.arenaTab || "description";
          renderDescription();
        });
      });
      return;
    }

    const roundTabsHtml = followUp
      ? `<div class="practice-round-bar" role="tablist" aria-label="Practice step mode">
          <button class="practice-round-btn${roundMode === "worked" ? " is-active" : ""}${isSolved(problem.id) ? " is-done" : ""}" type="button" data-round-pick="worked">
            ${isSolved(problem.id) ? icon("check-circle", 13) : icon("play", 12)} 1. Same as animation
          </button>
          <button class="practice-round-btn${roundMode === "similar" ? " is-active" : ""}${isSimilarSolved() ? " is-done" : ""}" type="button" data-round-pick="similar">
            ${isSimilarSolved() ? icon("check-circle", 13) : icon("code", 12)} 2. Similar challenge
          </button>
        </div>
        ${roundMode === "similar" ? `<div class="practice-round-note">${escapeHTML(item.twistNote || "Same logic you just solved — check the small twist carefully!")}</div>` : ""}`
      : "";
    $("#problem-description").innerHTML = `
      ${arenaTabsHtml}
      ${roundTabsHtml}
      ${
        hasApproach
          ? `<div class="solve-help-actions">
              <button class="approach-inline-btn" type="button" id="open-approach">
                ${icon("play", 12)} See worked animation &amp; code
              </button>
              ${realTopic ? `<button class="topic-inline-btn" type="button" id="open-topic-review">
                ${icon("book", 12)} Review ${escapeHTML(topic.title)}
              </button>` : ""}
            </div>`
          : (realTopic ? `<div class="solve-help-actions">
              <button class="topic-inline-btn" type="button" id="open-topic-review">
                ${icon("book", 12)} Review ${escapeHTML(topic.title)}
              </button>
            </div>` : "")
      }
      <div class="problem-statement">
        ${prompt.map((paragraph) => `<p>${formatInlineCode(paragraph)}</p>`).join("")}
      </div>
      ${examples.length
        ? `<div class="problem-section">
              <div class="problem-section-title">${icon("list", 12)} Examples</div>
              ${examples
          .map(
            (example, index) => `
                    <div class="example-block">
                      <div class="example-head">Example ${index + 1}</div>
                      <div class="example-body">
                        <div><b>Input:</b> ${escapeHTML(String(example.input))}</div>
                        <div><b>Output:</b> ${renderExampleValueHtml(example.output)}</div>
                        ${example.note ? `<div><b>Note:</b> ${escapeHTML(String(example.note))}</div>` : ""}
                      </div>
                    </div>`
          )
          .join("")}
            </div>`
        : ""
      }
      ${constraints.length
        ? `<div class="problem-section">
              <div class="problem-section-title">${icon("shield", 12)} Rules</div>
              <ul class="constraint-list">${constraints.map((constraint) => `<li>${formatInlineCode(constraint)}</li>`).join("")}</ul>
            </div>`
        : ""
      }
      <div class="problem-hint-note">
        ${icon("lightbulb", 16)}
        <div><strong>Need a hint?</strong> View step-by-step hints anytime.
          <button class="btn-link" type="button" data-companion-open>Open hints ${icon("arrow-right", 12)}</button>
        </div>
      </div>`;

    $$("[data-arena-tab]", $("#problem-description")).forEach((btn) => {
      btn.addEventListener("click", () => {
        activeArenaTab = btn.dataset.arenaTab || "description";
        renderDescription();
      });
    });
    $$("[data-round-pick]", $("#problem-description")).forEach((btn) => {
      btn.addEventListener("click", () => switchRoundMode(btn.dataset.roundPick));
    });
    $("#open-approach")?.addEventListener("click", () => openApproachModal());
    $("#open-topic-review")?.addEventListener("click", () => openTopicModal());
    bindCompanionOpeners();
  }

  function setupEditor() {
    toggleRunButtons(true);
    const host = $("#practice-editor");
    host.innerHTML = '<div class="editor-fallback-note">Loading the editor…</div>';
    const currentItem = activeChallenge();
    const savedDraft = readValidDraft(draftKey, currentItem);

    const saveDraft = debounce((value) => {
      writeValidDraft(draftKey, activeChallenge(), value);
      setEditorStatus("Draft saved locally", "mint");
    }, 500);

    createCodeEditor({
      parent: host,
      value: savedDraft || starter,
      theme: currentTheme(),
      suggestionContext: buildSuggestionCtx(activeChallenge()),
      onChange: (value) => {
        setEditorStatus("Unsaved changes", "warn");
        $("#result-runtime").textContent = lastResult ? "Code changed — run again" : "Not run yet";
        saveDraft(value);
      },
      onRun: () => runTests(),
    }).then((created) => {
      editor = created;
      createCodeEditorDone();
    });
  }

  function createCodeEditorDone() {
    toggleRunButtons(false);
    setEditorStatus("Ready · auto-indent & inline suggestions active (Tab to accept).", "");
  }

  function setEditorStatus(message, tone = "") {
    const host = $("#editor-status");
    const iconName = tone === "warn" ? "info" : tone === "mint" ? "check-circle" : "info";
    host.innerHTML = `${icon(iconName, 13)}<span>${escapeHTML(message)}</span>`;
    host.style.color = tone === "warn" ? "var(--gold)" : tone === "mint" ? "var(--mint)" : "";
  }

  function renderSolveProgress(state) {
    const host = document.querySelector(".solve-progress");
    if (!host) return;
    if (isArenaSession) {
      const trackArenaStats = computeProblemStats(getArenaProblems(PROBLEM_TRACK.id), getAttempts());
      const globalSummary = computeGlobalSolvedSummary(getAttempts());
      host.innerHTML = `<a class="solve-progress-step is-clickable is-arena-pill" href="${escapeHTML(backToListHref())}" title="Back to ${escapeHTML(PROBLEM_TRACK.title)} problems">
        <span class="arena-track-dot" style="background:${escapeHTML(PROBLEM_TRACK.color || "#e8591c")}"></span>
        <span>${escapeHTML(PROBLEM_TRACK.title)} · <b>${trackArenaStats.solved}/${trackArenaStats.total}</b> · Total: <b>${globalSummary.totalUniqueSolved}</b> solved</span>
      </a>`;
      return;
    }
    if (!state) return;
    host.innerHTML = ["watch", "check", "practice"]
      .map((mode, index) => {
        const step = state.steps.find((item) => item.mode === mode);
        const done = Boolean(step?.done);
        const current = mode === "practice";
        const unlocked = Boolean(step?.unlocked) || done;
        const classes = ["solve-progress-step"];
        if (done && !current) classes.push("is-done");
        if (current) classes.push("is-current");
        const mark = done && !current ? icon("check", 12) : String(index + 1);
        const label = step?.label || mode;
        if (!current && unlocked && step) {
          const href = `topic.html?topic=${encodeURIComponent(topic.id)}&step=${encodeURIComponent(step.id)}`;
          classes.push("is-clickable");
          return `<a class="${classes.join(" ")}" href="${href}" title="Revisit ${escapeHTML(label)}"><span>${mark}</span><span>${escapeHTML(label)}</span></a>`;
        }
        return `<span class="${classes.join(" ")}"><span>${mark}</span><span>${escapeHTML(label)}</span></span>`;
      })
      .join("");
  }

  function renderPracticeBar() {
    const barBadge = $("#lesson-bar-badge");
    if (barBadge) barBadge.innerHTML = modeBadge("practice", "", { compact: true });
    $$("[data-run-primary]").forEach((primary) => {
      if (passedHere) {
        primary.innerHTML = `${icon("arrow-right", 14)} <span>${escapeHTML(nextTarget?.label || "Next step")}</span>`;
        primary.disabled = false;
      } else {
        primary.innerHTML = `${icon("check-circle", 14)} <span>Run &amp; check</span>`;
        primary.disabled = running || !editor;
      }
    });
  }

  function setupPracticeBar() {
    $$("[data-run-primary]").forEach((button) => {
      button.addEventListener("click", () => {
        if (passedHere && nextTarget) {
          window.location.href = nextTarget.href;
          return;
        }
        runTests();
      });
    });
    $("#lesson-back").addEventListener("click", () => {
      if (isArenaSession) {
        window.location.href = backToListHref();
        return;
      }
      const step = lessonStep || lessonState.currentStep;
      const query = new URLSearchParams({ topic: topic.id });
      if (step) query.set("step", step.id);
      window.location.href = `topic.html?${query.toString()}`;
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !$("#completion-overlay").hidden) {
        closeCompletion();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        if (passedHere && nextTarget) window.location.href = nextTarget.href;
        else runTests();
        return;
      }
      if (event.key !== "Enter" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target instanceof Element && (target.closest("input, textarea, select, [contenteditable='true']") || target.closest(".cm-editor"))) return;
      if (!passedHere) runTests();
    });
  }

  function setupMobileWorkspaceTabs() {
    const switcher = $("#practice-mobile-tabs");
    const grid = $("#practice-grid");
    if (!switcher || !grid) return;

    const applyPane = (pane) => {
      mobilePane = pane;
      grid.dataset.mobilePane = pane;
      $$("[data-mobile-pane]", switcher).forEach((btn) => {
        const active = btn.dataset.mobilePane === pane;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      if (pane === "viz") {
        grid.classList.remove("is-viz-collapsed");
        $("#viz-toggle")?.setAttribute("aria-expanded", "true");
        session?.paint?.();
      }
    };

    $$("[data-mobile-pane]", switcher).forEach((btn) => {
      btn.addEventListener("click", () => applyPane(btn.dataset.mobilePane));
    });

    $("#practice-jump-code")?.addEventListener("click", () => {
      applyPane("code");
      editor?.focus?.();
    });

    applyPane("problem");
  }

  function switchMobilePaneIfCompact(pane) {
    if (window.innerWidth > 900) return;
    const switcher = $("#practice-mobile-tabs");
    const grid = $("#practice-grid");
    if (!switcher || !grid) return;
    mobilePane = pane;
    grid.dataset.mobilePane = pane;
    $$("[data-mobile-pane]", switcher).forEach((btn) => {
      const active = btn.dataset.mobilePane === pane;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    if (pane === "viz") {
      grid.classList.remove("is-viz-collapsed");
      session?.paint?.();
    }
  }

  function setupVisualizerToggle() {
    const grid = $("#practice-grid");
    const panel = $("#practice-viz-panel");
    const headToggle = $("#viz-toggle");
    const panelToggle = panel?.querySelector("[data-viz-toggle]");
    if (!grid || !panel || !headToggle) return;

    function setOpen(open) {
      grid.classList.toggle("is-viz-collapsed", !open);
      headToggle.setAttribute("aria-expanded", String(open));
      headToggle.classList.toggle("is-active", open);
      headToggle.innerHTML = `${icon("eye", 14)} <span>${open ? "Hide trace" : "Trace"}</span>`;
      panelToggle?.setAttribute("aria-expanded", String(open));
      panelToggle?.setAttribute("aria-label", open ? "Close trace" : "Open trace");
      panelToggle?.setAttribute("title", open ? "Close trace" : "Open trace");
      if (open) {
        if (window.innerWidth <= 900) switchMobilePaneIfCompact("viz");
        session?.paint?.();
      }
    }

    headToggle.addEventListener("click", () => {
      if (window.innerWidth <= 900 && mobilePane !== "viz") {
        setOpen(true);
        return;
      }
      setOpen(grid.classList.contains("is-viz-collapsed"));
    });
    panelToggle?.addEventListener("click", () => setOpen(false));
    setOpen(false);
  }

  function setupCompletionCard() {
    $("#completion-close").addEventListener("click", closeCompletion);
    $("#completion-stay").addEventListener("click", closeCompletion);
    $("#completion-overlay").addEventListener("click", (event) => {
      if (event.target === $("#completion-overlay")) closeCompletion();
    });
  }

  function closeCompletion() {
    const overlay = $("#completion-overlay");
    overlay.hidden = true;
    document.body.classList.remove("completion-open");
    $("#lesson-primary").focus({ preventScroll: true });
  }

  function setupApproachModal() {
    const approach = getApproach(problem.id, problem);
    const overlay = $("#approach-overlay");
    const host = $("#practice-approach-host");
    if (!overlay || !host || !approach) return;

    const open = () => {
      approachModalPlayer?.destroy();
      overlay.hidden = false;
      approachModalPlayer = mountApproachPlayer({ container: host, approach, problem, topic });
    };
    openApproachModal = open;
    const close = () => {
      overlay.hidden = true;
      approachModalPlayer?.destroy();
      approachModalPlayer = null;
      host.innerHTML = "";
    };

    $("#open-approach")?.addEventListener("click", open);
    $("#approach-close")?.addEventListener("click", close);
    $("#approach-start")?.addEventListener("click", () => {
      close();
      editor?.focus?.();
    });
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !overlay.hidden) close();
    });
  }

  function setupTopicModal() {
    const overlay = $("#topic-overlay");
    const host = $("#practice-topic-host");
    const fullLink = $("#topic-open-full");
    if (!overlay || !host) return;
    if (fullLink) fullLink.href = topicStepHref("watch");

    const media = lessonWatch(topic.id);
    const explanations = Array.isArray(topic.explanation) ? topic.explanation : [];
    const points = Array.isArray(topic.keyPoints) ? topic.keyPoints : [];
    const subtopics = Array.isArray(topic.subtopics) ? topic.subtopics : [];

    const renderContent = () => {
      host.innerHTML = `
        <div class="topic-modal-head">
          <div>
            <span class="solve-kicker">Level ${topic.level} · Topic recap</span>
            <h2 id="topic-modal-title">${escapeHTML(topic.title)}</h2>
            <p class="solve-copy" style="margin:6px 0 0;color:var(--ink-soft)">${escapeHTML(topic.summary || topic.tagline || "")}</p>
          </div>
          ${
            media
              ? `<button class="btn btn-ghost btn-sm" type="button" id="topic-watch-toggle" aria-expanded="false">
                  ${icon("play", 13)} Rewatch visual lesson
                </button>`
              : ""
          }
        </div>
        ${media ? `<div class="topic-watch-embed" id="practice-topic-watch-host" hidden></div>` : ""}
        ${
          subtopics.length
            ? `<div class="topic-subtopics-bar">
                <strong class="topic-subtopics-label">Subtopics covered (${subtopics.length}) — click any topic to jump video:</strong>
                <div class="topic-subtopics-list">
                  ${subtopics
                    .map(
                      (sub, idx) =>
                        `<button class="topic-subtopic-chip" type="button" data-jump-scene="${idx}">${escapeHTML(sub)}</button>`
                    )
                    .join("")}
                </div>
              </div>`
            : ""
        }
        ${
          explanations.length
            ? `<div class="topic-refresher-grid">
                ${explanations
                  .map(
                    (card, idx) => `
                  <article class="topic-refresher-card">
                    <span>${String(idx + 1).padStart(2, "0")}</span>
                    <h3>${escapeHTML(card.title)}</h3>
                    <p>${escapeHTML(card.body || "")}</p>
                  </article>`
                  )
                  .join("")}
              </div>`
            : ""
        }
        ${
          points.length
            ? `<div class="topic-refresher-points">
                <strong>Key takeaways</strong>
                <ul>${points.map((pt) => `<li>${escapeHTML(pt)}</li>`).join("")}</ul>
              </div>`
            : ""
        }`;

      const toggleWatchBtn = $("#topic-watch-toggle");
      const watchEmbed = $("#practice-topic-watch-host");
      const openWatchScene = (sceneIdx = 0) => {
        if (!watchEmbed || !media) return;
        watchEmbed.hidden = false;
        toggleWatchBtn?.setAttribute("aria-expanded", "true");
        if (topicWatchModalPlayer?.seekTo) {
          topicWatchModalPlayer.seekTo(sceneIdx);
        } else {
          topicWatchModalPlayer?.destroy();
          topicWatchModalPlayer = createWatchPlayer({
            container: watchEmbed,
            lesson: media,
            topic,
            initialScene: sceneIdx,
            onContinue: () => close(),
            onSkip: () => close(),
          });
        }
        if (toggleWatchBtn) toggleWatchBtn.innerHTML = `${icon("close", 13)} Hide video`;
      };

      toggleWatchBtn?.addEventListener("click", () => {
        if (!watchEmbed || !media) return;
        const opening = watchEmbed.hidden;
        if (opening) {
          openWatchScene(0);
        } else {
          watchEmbed.hidden = true;
          toggleWatchBtn.setAttribute("aria-expanded", "false");
          topicWatchModalPlayer?.destroy();
          topicWatchModalPlayer = null;
          watchEmbed.innerHTML = "";
          toggleWatchBtn.innerHTML = `${icon("play", 13)} Rewatch visual lesson`;
        }
      });

      $$("[data-jump-scene]", host).forEach((btn) => {
        btn.addEventListener("click", () => openWatchScene(Number(btn.dataset.jumpScene || 0)));
      });
    };

    const open = () => {
      topicWatchModalPlayer?.destroy();
      topicWatchModalPlayer = null;
      renderContent();
      overlay.hidden = false;
    };
    openTopicModal = open;

    const close = () => {
      overlay.hidden = true;
      topicWatchModalPlayer?.destroy();
      topicWatchModalPlayer = null;
      host.innerHTML = "";
      editor?.focus?.();
    };

    $("#topic-toggle")?.addEventListener("click", open);
    $("#open-topic-review")?.addEventListener("click", open);
    $("#topic-close")?.addEventListener("click", close);
    $("#topic-back")?.addEventListener("click", close);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !overlay.hidden) close();
    });
  }

  function showCompletion({ durationMs, firstSolve, previousStreak }) {
    const item = activeChallenge();
    const totalTests = item.tests?.length || 0;
    const streak = streakInfo();
    const next = nextTarget || { href: "roadmap.html", label: "Back to roadmap" };
    const learned = (topic.keyPoints || []).slice(0, 2);
    const hasFollowUpReady = Boolean(followUp && roundMode === "worked");

    if (hasFollowUpReady) {
      $("#completion-title").textContent = "Nice! Worked example passed.";
      $("#completion-copy").textContent = `Next up: practice "${followUp.title}" — same idea, small twist.`;
    } else if (followUp && roundMode === "similar") {
      $("#completion-title").textContent = "Both worked & similar problems solved!";
      $("#completion-copy").textContent = "You wrote the example AND solved the practice twist cleanly.";
    } else {
      $("#completion-title").textContent = firstSolve ? "Every test passed." : "Every test passed again.";
      $("#completion-copy").textContent = firstSolve
        ? "The solve is saved and this practice step is complete."
        : "The solve was already saved. Your lesson step is still complete.";
    }

    $("#completion-stats").innerHTML = `
      <div><b>${escapeHTML(formatDuration(durationMs))}</b><span>time on this problem</span></div>
      <div><b>${totalTests}/${totalTests}</b><span>tests passing</span></div>
      <div><b>${firstSolve && streak.current > previousStreak ? `+${streak.current - previousStreak}` : streak.current}</b><span>day streak</span></div>`;
    $("#completion-learned").innerHTML = (learned.length ? learned : [item.title, topic.tagline])
      .map((entry) => `<li>${escapeHTML(entry)}</li>`)
      .join("");

    const actionsWrap = $(".completion-actions");
    if (actionsWrap) {
      if (hasFollowUpReady) {
        actionsWrap.innerHTML = `
          <a class="btn btn-ghost btn-sm" id="completion-next" href="${escapeHTML(next.href)}">${escapeHTML(next.label)}</a>
          <button class="btn btn-primary btn-sm" type="button" id="completion-similar">Try similar problem ${icon("arrow-right", 14)}</button>`;
        $("#completion-similar")?.addEventListener("click", () => {
          closeCompletion();
          switchRoundMode("similar");
        });
      } else {
        actionsWrap.innerHTML = `
          <button class="btn btn-ghost btn-sm" type="button" id="completion-stay">Keep coding</button>
          <a class="btn btn-primary btn-sm" id="completion-next" href="${escapeHTML(next.href)}">${escapeHTML(next.label)}</a>`;
        $("#completion-stay")?.addEventListener("click", closeCompletion);
      }
    }

    $("#completion-overlay").hidden = false;
    document.body.classList.add("completion-open");
    (hasFollowUpReady ? $("#completion-similar") : $("#completion-next"))?.focus({ preventScroll: true });
  }

  function setupSession() {
    session = new ExecutionSession({
      container: $("#practice-viz"),
      engineName,
      visual: {
        ...(problem.visual || {}),
        engine: engineName,
        engineLabel: engineInfo.label,
      },
      onLine: (line) => {
        editor?.highlightLine(line);
      },
      onStep: (payload) => {
        $("#practice-description").textContent = payload.description || "Stepping through the trace.";
      },
      onEnd: () => {
        $("#practice-description").textContent = "Trace complete. Step backward or edit and run again.";
      },
    });
    controls = mountVizControls({ container: $("#practice-controls"), session });
    $("#practice-description").textContent = "Run your code to generate a trace you can scrub through.";
  }

  function firstTest() {
    const item = activeChallenge();
    return item.tests?.[0] || { args: [], expected: undefined };
  }

  async function traceCode() {
    if (!editor || running) return;
    const item = activeChallenge();
    running = true;
    toggleRunButtons(true);
    setEditorStatus("Building a trace…", "warn");
    clearConsole();
    try {
      const test = firstTest();
      const result = executePython(editor.getValue(), {
        functionName: item.functionName || null,
        args: test.args || [],
        collectEvents: true,
        maxEvents: 1600,
        maxSteps: 80000,
      });
      const grid = $("#practice-grid");
      if (grid?.classList.contains("is-viz-collapsed")) {
        grid.classList.remove("is-viz-collapsed");
        $("#viz-toggle")?.setAttribute("aria-expanded", "true");
        $("#viz-toggle")?.classList.add("is-active");
        const vt = $("#viz-toggle");
        if (vt) vt.innerHTML = `${icon("eye", 14)} <span>Hide trace</span>`;
      }
      showTrace(result);
      switchMobilePaneIfCompact("viz");
      if (result.output?.trim()) appendConsole(result.output, "normal");
      if (result.ok) {
        setEditorStatus("Trace ready. Scrub or play it below.", "mint");
      } else {
        setEditorStatus(errorText(result.error), "warn");
        appendConsole(errorText(result.error, true), "error");
        if (result.error?.line) editor.highlightLine(result.error.line);
      }
    } catch (error) {
      setEditorStatus(error?.message || "The trace could not run.", "warn");
      appendConsole(error?.message || "The trace could not run.", "error");
    } finally {
      running = false;
      toggleRunButtons(false);
    }
  }

  function showTrace(result) {
    lastResult = result;
    if (result?.events?.length) {
      session.loadTrace(result.events, {
        output: result.output,
        ok: result.ok,
        error: result.error,
        truncated: result.truncated,
      });
      session.play();
      $("#practice-description").textContent = "Playing the trace for the first test.";
    } else {
      session.reset();
      $("#practice-description").textContent = result?.ok ? "No visual events were produced for this run." : "Execution stopped before a trace was produced.";
    }
  }

  async function runTests() {
    if (!editor || running) return;
    running = true;
    toggleRunButtons(true);
    setEditorStatus("Running all tests…", "warn");
    $("#result-runtime").textContent = "Running…";
    $("#result-chip").hidden = true;
    $("#result-placeholder").hidden = true;
    clearConsole();

    try {
      const item = activeChallenge();
      const tests = item.tests?.length ? item.tests : [firstTest()];
      const results = [];
      let firstRun = null;

      for (let index = 0; index < tests.length; index += 1) {
        const test = tests[index];
        const result = executePython(editor.getValue(), {
          functionName: item.functionName || null,
          args: test.args || [],
          collectEvents: index === 0,
          maxEvents: 1600,
          maxSteps: 80000,
        });
        if (index === 0) firstRun = result;
        if (!result.ok) {
          results.push({ test, index, status: "fail", error: result.error, actual: null });
          continue;
        }
        const actualVal = item.compareMode === "stdout" ? String(result.output || "").trimEnd() : result.value;
        const equal = item.check === "unordered" ? unorderedEqual(actualVal, test.expected) : deepEqual(actualVal, test.expected);
        results.push({
          test,
          index,
          status: equal ? "pass" : "fail",
          actual: actualVal,
          durationMs: result.durationMs,
        });
      }

      const passed = results.filter((result) => result.status === "pass").length;
      const allPassed = passed === tests.length;
      renderTestResults(results, allPassed);

      if (firstRun) {
        showTrace(firstRun);
        if (firstRun.output?.trim()) appendConsole(firstRun.output, "normal");
        if (!firstRun.ok) {
          if (firstRun.error?.line) editor?.highlightLine(firstRun.error.line);
          appendConsole(errorText(firstRun.error, true), "error");
          setEditorStatus(errorText(firstRun.error), "warn");
        }
      }

      if (allPassed) {
        setEditorStatus(`All ${tests.length} tests passed.`, "mint");
        $("#problem-solved").hidden = false;
        const wasSolved = roundMode === "similar" ? isSimilarSolved() : isSolved(problem.id);
        const previousStreak = streakInfo().current;
        if (roundMode === "similar") {
          markSimilarSolved();
          renderDescription();
          toast("Both worked and similar challenges mastered!", "success", 3800);
          passedHere = true;
          nextTarget = resolveNextTarget();
          renderPracticeBar();
          showCompletion({
            durationMs: Date.now() - practiceStartedAt,
            firstSolve: !wasSolved,
            previousStreak,
          });
        } else {
          if (!wasSolved) {
            try {
              await recordSolve(problem, { language: "python", hintsUsed: hintEngine?.used || 0, runtimeMs: firstRun?.durationMs });
              refreshAppHeader("practice");
              renderSolveProgress(lessonState);
              $("#problem-solved").hidden = false;
              renderDescription();
              toast(isArenaSession ? "Accepted! Your solved count and streak were updated." : "Solved. Your roadmap and streak just moved forward.", "success", 3800);
            } catch (error) {
              toast("Tests passed, but the solve could not be saved yet.", "warn");
              console.warn(error);
            }
          } else {
            toast("All tests pass. Nice re-solve.", "success");
          }
          await finalizeLessonPass(firstRun, previousStreak, !wasSolved);
        }
      } else {
        try {
          recordAttempt(problem, { language: "python", runtimeMs: firstRun?.durationMs });
          refreshAppHeader("practice");
          if (isArenaSession && activeArenaTab === "submission") renderDescription();
        } catch (error) {
          console.warn("EXIOMATE: could not record the attempt.", error);
        }
        setEditorStatus(`${passed} of ${tests.length} tests passing. Use the details below.`, "warn");
      }

      $("#result-runtime").textContent = `${passed} / ${tests.length} tests · ${firstRun?.durationMs || 0} ms`;
      const chip = $("#result-chip");
      chip.hidden = false;
      chip.textContent = `${passed} / ${tests.length}`;
      chip.className = `chip ${allPassed ? "chip-mint" : "chip-danger"}`;
      const mobileBadge = $("#mobile-tests-badge");
      if (mobileBadge) {
        mobileBadge.hidden = false;
        mobileBadge.textContent = `${passed}/${tests.length}`;
        mobileBadge.className = `mobile-tab-badge ${allPassed ? "is-pass" : "is-fail"}`;
      }
      if (!allPassed) switchMobilePaneIfCompact("tests");
    } catch (error) {
      setEditorStatus(error?.message || "The tests could not run.", "warn");
      appendConsole(error?.message || "The tests could not run.", "error");
    } finally {
      running = false;
      toggleRunButtons(false);
    }
  }

  function toggleRunButtons(disabled) {
    const rt = $("#run-trace");
    if (rt) rt.disabled = disabled;
    if (!passedHere) {
      $$("[data-run-primary]").forEach((btn) => {
        btn.disabled = disabled;
      });
    }
  }

  async function finalizeLessonPass(firstRun, previousStreak, firstSolve) {
    let target = resolveNextTarget();
    if (lessonStep) {
      try {
        lessonState = getLessonState(topic);
        const current = lessonState.steps.find((step) => step.id === lessonStep.id) || lessonState.currentStep;
        const upcoming = current ? lessonState.steps[current.index + 1] : null;
        await completeLessonStep(topic.id, current?.id || lessonStep.id, upcoming?.id || current?.id || lessonStep.id);
        lessonState = getLessonState(topic);
        lessonStep = lessonState.steps.find((step) => step.id === lessonStep.id) || lessonState.currentStep;
        target = resolveNextTarget();
      } catch (error) {
        console.warn("EXIOMATE: could not save the lesson step.", error);
        toast("Tests passed, but the lesson step could not be saved yet.", "warn");
      }
    }
    passedHere = true;
    nextTarget = target;
    renderPracticeBar();
    showCompletion({
      durationMs: Date.now() - practiceStartedAt,
      firstSolve,
      previousStreak,
    });
  }

  function resolveNextTarget() {
    if (isArenaSession) {
      if (neighbours.next) {
        return {
          href: problemArenaHref(neighbours.next, { fromPage: fromParam || "practice" }),
          label: "Next challenge",
        };
      }
      return {
        href: backToListHref(),
        label: `All ${PROBLEM_TRACK.title} problems`,
      };
    }
    if (lessonStep) {
      const index = lessonState.steps.findIndex((step) => step.id === lessonStep.id);
      const upcoming = index >= 0 ? lessonState.steps[index + 1] : null;
      if (upcoming?.mode === "practice" && upcoming.problemId) {
        return {
          href: lessonStepHref(topic, upcoming),
          label: "Next problem",
        };
      }
      if (upcoming?.mode === "done") {
        return {
          href: lessonStepHref(topic, upcoming),
          label: "Finish lesson",
        };
      }
    }
    const follow = nextTopic(PROBLEM_TRACK, topic.id);
    if (follow) {
      const followState = getLessonState(follow);
      if (isTopicLocked(PROBLEM_TRACK, follow, { state: followState })) {
        return { href: premiumHref(follow), label: "Unlock next module" };
      }
      return {
        href: lessonStepHref(follow, followState.continueStep),
        label: "Next lesson",
      };
    }
    if (!lessonStep && neighbours.next) {
      return {
        href: practiceHref(neighbours.next, topic, topic.lessonSteps?.find((step) => step.problemId === neighbours.next.id)),
        label: "Next problem",
      };
    }
    return { href: "roadmap.html", label: "Back to roadmap" };
  }

  function renderActualLineWithDiff(expLine, actLine) {
    if (expLine === actLine) return `<span class="diff-line-ok">${escapeHTML(actLine) || "&nbsp;"}</span>`;
    if (expLine && actLine && expLine.startsWith(actLine)) {
      const missing = expLine.slice(actLine.length);
      return `<span class="diff-line-bad">${escapeHTML(actLine)}<span class="diff-missing" title="Missing at end of line">+ missing ${escapeHTML(JSON.stringify(missing))}</span></span>`;
    }
    if (expLine && actLine && actLine.startsWith(expLine)) {
      const keep = escapeHTML(expLine);
      const extra = escapeHTML(actLine.slice(expLine.length));
      return `<span class="diff-line-bad">${keep}<mark class="diff-extra">${extra}</mark></span>`;
    }
    let pre = 0;
    while (pre < expLine.length && pre < actLine.length && expLine[pre] === actLine[pre]) pre += 1;
    if (pre > 0) {
      return `<span class="diff-line-bad">${escapeHTML(actLine.slice(0, pre))}<mark class="diff-extra">${escapeHTML(actLine.slice(pre) || " ")}</mark></span>`;
    }
    return `<span class="diff-line-bad">${escapeHTML(actLine)}</span>`;
  }

  function formatTestComparisonHtml(result) {
    const expVal = result.test.expected;
    const isStdout = activeChallenge()?.compareMode === "stdout";
    if (result.error) {
      const kind = result.error?.kind === "parse" ? "SyntaxError" : "RuntimeError";
      const line = Number(result.error?.line) || 0;
      const msg = String(result.error?.message || "Execution failed.");
      const tip =
        result.error?.kind === "parse"
          ? "Check quotes, parentheses, colons (:), and 4-space indentation."
          : "Check variable names, types, and operations before printing or returning.";
      return `
        <div class="test-error-card">
          <div class="test-error-head">
            <span class="test-err-kind">${escapeHTML(kind)}</span>
            ${line ? `<span class="test-err-line">Line ${line}</span>` : ""}
          </div>
          <div class="test-err-msg">${escapeHTML(msg)}</div>
          <div class="test-err-tip">${tip}</div>
        </div>
        <div class="test-diff-grid is-single">
          <div class="test-diff-pane is-expected">
            <span class="test-diff-label">Expected ${isStdout ? "Screen" : "Output"}</span>
            ${typeof expVal === "string" && (expVal.includes("\n") || isStdout) ? `<pre class="test-screen-pre">${escapeHTML(expVal)}</pre>` : `<code class="test-diff-code">${escapeHTML(formatValue(expVal))}</code>`}
          </div>
        </div>`;
    }

    const actVal = result.actual;
    if (typeof expVal === "string" && typeof actVal === "string") {
      const expHasNewline = expVal.includes("\n") || actVal.includes("\n") || isStdout;
      if (expHasNewline) {
        const expLines = expVal.split("\n");
        const actLines = actVal === "" ? [] : actVal.split("\n");
        const onlySpaceDiff = expVal.trim() === actVal.trim() && expVal !== actVal;
        const lineCount = Math.max(expLines.length, actLines.length);
        const renderedActLines = [];
        for (let i = 0; i < lineCount; i += 1) {
          if (i >= actLines.length) {
            renderedActLines.push(`<span class="diff-missing-line">+ missing line ${i + 1}: ${escapeHTML(expLines[i])}</span>`);
          } else {
            renderedActLines.push(renderActualLineWithDiff(expLines[i] ?? "", actLines[i]));
          }
        }
        return `
          ${onlySpaceDiff ? `<div class="test-diff-note">Almost matches — check trailing spaces or blank lines.</div>` : ""}
          <div class="test-diff-grid">
            <div class="test-diff-pane is-expected">
              <span class="test-diff-label">Expected Screen</span>
              <pre class="test-screen-pre">${escapeHTML(expVal)}</pre>
            </div>
            <div class="test-diff-pane is-actual">
              <span class="test-diff-label">Your Screen</span>
              ${actVal === "" ? `<div class="test-diff-empty">(nothing printed yet)</div>` : `<pre class="test-screen-pre">${renderedActLines.join("\n")}</pre>`}
            </div>
          </div>`;
      }
    }

    return `
      <div class="test-diff-grid">
        <div class="test-diff-pane is-expected">
          <span class="test-diff-label">Expected</span>
          <code class="test-diff-code">${escapeHTML(formatValue(expVal))}</code>
        </div>
        <div class="test-diff-pane is-actual">
          <span class="test-diff-label">Received</span>
          <code class="test-diff-code">${escapeHTML(formatValue(actVal))}</code>
        </div>
      </div>`;
  }

  function renderTestResults(results, allPassed) {
    const passed = results.filter((result) => result.status === "pass").length;
    $("#test-summary").innerHTML = `
      <div class="test-summary ${allPassed ? "is-pass" : "is-fail"}">
        ${icon(allPassed ? "check-circle" : "info", 15)}
        <b>${allPassed ? "All tests passed" : `${passed} of ${results.length} tests passed`}</b>
        <span>${allPassed ? "Your solution matches every expected output." : "Compare expected vs your output below, then adjust your code."}</span>
        <span class="test-summary-counts"><b>${passed}</b> pass · <b>${results.length - passed}</b> fail</span>
      </div>`;
    $("#test-list").innerHTML = results
      .map((result) => {
        const testNumber = result.index + 1;
        const input = result.test.args?.length ? formatArgs(result.test.args) : "(run script)";
        if (result.status === "pass") {
          return `
            <div class="test-item is-pass">
              ${icon("check-circle", 15)}
              <div class="test-copy">
                <strong>Test ${testNumber}</strong>
                <span class="test-meta">input: ${escapeHTML(input)}</span>
              </div>
              <span class="test-badge">Passed</span>
            </div>`;
        }
        return `
          <div class="test-item is-fail">
            ${icon("close", 15)}
            <div class="test-copy">
              <strong>Test ${testNumber}</strong>
              <span class="test-meta">input: ${escapeHTML(input)}</span>
              ${formatTestComparisonHtml(result)}
            </div>
            <span class="test-badge">${result.error ? "Error" : "Failed"}</span>
          </div>`;
      })
      .join("");
  }

  function errorText(error, withLine = false) {
    const kind = error?.kind === "parse" ? "SyntaxError" : "RuntimeError";
    const line = Number(error?.line) || 0;
    return `${kind}${withLine && line ? ` (line ${line})` : ""}: ${error?.message || "Execution failed."}`;
  }

  function clearConsole() {
    $("#practice-console").innerHTML = "";
  }

  function appendConsole(text, tone = "normal") {
    const host = $("#practice-console");
    const line = document.createElement("div");
    line.className = tone === "error" ? "console-error" : tone === "muted" ? "console-muted" : "";
    line.textContent = String(text).trimEnd();
    host.append(line);
    host.scrollTop = host.scrollHeight;
  }

  function setupTabs() {
    $$("[data-problem-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        const target = button.dataset.problemTab;
        $$("[data-problem-tab]").forEach((node) => {
          const active = node === button;
          node.classList.toggle("is-active", active);
          node.setAttribute("aria-selected", String(active));
        });
        $$("[data-problem-pane]").forEach((pane) => {
          pane.hidden = pane.dataset.problemPane !== target;
        });
      });
    });
  }

  function setupCompanion() {
    hintEngine = new HintEngine({ problem, onUpdate: renderHints });
    previewRenderer = new HintPreviewRenderer({
      container: $("#companion-preview-host"),
      session,
      onDismiss: () => $("#companion-message").classList.remove("is-hidden"),
    });

    const threshold = $("#companion-threshold");
    if (threshold) threshold.textContent = `${thresholdSeconds}s`;
    setupTabs();
    bindCompanionOpeners();
    renderHints();

    $("#companion-reveal").addEventListener("click", () => revealNextHint());
    $("#companion-preview").addEventListener("click", () => {
      const hint = hintEngine.current;
      if (!hint) {
        toast("Reveal a hint before previewing the next state.", "info");
        return;
      }
      previewRenderer.show({ problem, hint, ghost: hintEngine.ghostSpec(hint) });
    });
    $("#companion-fab")?.addEventListener("click", () => setCompanionOpen(true));
    $("#companion-close").addEventListener("click", () => setCompanionOpen(false));
    $("#companion-backdrop").addEventListener("click", () => setCompanionOpen(false));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && $("#companion-root").classList.contains("is-open")) setCompanionOpen(false);
    });

    idleTracker = new IdleTracker({
      idleMs: thresholdSeconds * 1000,
      onIdle: () => {
        if (isSolved(problem.id) || !hintEngine.hasMore) return;
        idleSuggested = true;
        $("#companion-fab")?.classList.add("is-suggesting");
        const statusLabel = $("#companion-status-label");
        if (statusLabel) {
          statusLabel.classList.add("is-active");
          const span = statusLabel.querySelector("span");
          if (span) span.textContent = "Ready to help";
        }
        const statusText = $("#companion-status-text");
        if (statusText) statusText.textContent = "You’ve been quiet for a moment. Want a single nudge, or would you rather keep working?";
        const timerEl = $("#companion-idle-timer");
        if (timerEl) timerEl.textContent = "now";
      },
      onActive: () => {
        $("#companion-fab")?.classList.remove("is-suggesting");
        const statusLabel = $("#companion-status-label");
        if (statusLabel) {
          statusLabel.classList.remove("is-active");
          const span = statusLabel.querySelector("span");
          if (span) span.textContent = "Working quietly";
        }
        const statusText = $("#companion-status-text");
        if (statusText) statusText.textContent = "I’ll stay quiet while you work. If you stall for a moment, I’ll offer a nudge.";
        idleSuggested = false;
      },
    });
    idleTracker.start();

    idleInterval = setInterval(() => {
      const fillEl = $("#companion-idle-fill");
      const timerEl = $("#companion-idle-timer");
      if (!fillEl || !timerEl) return;
      if (!idleTracker || idleTracker.idle) {
        fillEl.style.width = "100%";
        if (idleTracker?.idle) timerEl.textContent = idleSuggested ? "now" : "paused";
        return;
      }
      const remaining = Math.max(0, idleTracker.idleMs - (Date.now() - idleTracker.lastInteraction));
      timerEl.textContent = `${Math.ceil(remaining / 1000)}s`;
      fillEl.style.width = `${Math.min(100, ((thresholdSeconds * 1000 - remaining) / (thresholdSeconds * 1000)) * 100)}%`;
    }, 1000);

    if (getParam("companion") === "1") {
      setTimeout(() => setCompanionOpen(true), 350);
    }

    $("#reset-code").addEventListener("click", async () => {
      if (!editor) return;
      const ok = await confirmDialog({
        title: "Reset to starter code?",
        body: "<p>Your current editor contents will be replaced with the original starter. Your saved draft will be cleared.</p>",
        confirmLabel: "Reset code",
        danger: true,
      });
      if (!ok) return;
      editor.setValue(starter);
      clearDraftStorage(draftKey);
      session.reset();
      lastResult = null;
      $("#test-summary").innerHTML = "";
      $("#test-list").innerHTML = "";
      $("#result-placeholder").hidden = false;
      $("#result-runtime").textContent = "Not run yet";
      $("#result-chip").hidden = true;
      clearConsole();
      editor.highlightLine(0);
      setEditorStatus("Starter code restored.", "mint");
    });

    window.addEventListener("beforeunload", () => {
      idleTracker?.stop();
      clearInterval(idleInterval);
      previewRenderer?.destroy();
      controls?.destroy();
      session?.destroy();
      editor?.destroy();
    });
  }

  function bindCompanionOpeners() {
    $$("[data-companion-open]").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        setCompanionOpen(true);
      });
    });
  }

  function setCompanionOpen(open) {
    const root = $("#companion-root");
    const drawer = $("#companion-drawer");
    const fab = $("#companion-fab");
    root.classList.toggle("is-open", open);
    $("#companion-backdrop").classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    fab?.setAttribute("aria-expanded", String(open));
    if (open) fab?.classList.remove("is-suggesting");
    if (!open) {
      previewRenderer?.clear();
      return;
    }
    $("#companion-close").focus({ preventScroll: true });
    renderHints();
  }

  function revealNextHint() {
    if (!hintEngine.hasMore) {
      toast("All four hint layers are already open.", "info");
      return;
    }
    const before = hintEngine.used;
    const hint = hintEngine.next();
    const added = hintEngine.used - before;
    if (added) logHintUsage(added);
    if (!hint) return;
    const current = hintEngine.current;
    previewRenderer.show({ problem, hint: current, ghost: hintEngine.ghostSpec(current) });
    const msg = $("#companion-message");
    if (msg) msg.innerHTML = `${icon("lightbulb", 15)}<span><strong>${escapeHTML(hintKindLabel(current.kind))} unlocked.</strong> Try the next small step before asking for another layer.</span>`;
    const statusText = $("#companion-status-text");
    if (statusText) statusText.textContent = "Use the hint, edit the code, and run again.";
    renderHints();
  }

  function revealHintLevel(level) {
    if (!hintEngine) return;
    const before = hintEngine.used;
    hintEngine.revealTo(level);
    const added = hintEngine.used - before;
    if (added) logHintUsage(added);
    const current = hintEngine.current;
    if (current) {
      previewRenderer.show({ problem, hint: current, ghost: hintEngine.ghostSpec(current) });
    }
    renderHints();
  }

  function logHintUsage(count) {
    try {
      recordHintUsage(count);
    } catch (error) {
      console.warn("EXIOMATE: could not record hint usage.", error);
    }
  }

  function renderHints() {
    if (!hintEngine) return;
    const hints = hintEngine.hints;
    const used = hintEngine.used;
    const total = hints.length;
    $("#hint-count").textContent = String(total);
    $("#companion-hint-count").textContent = `${used} / ${total} revealed`;
    const badge = $("#companion-fab-badge");
    if (badge) {
      badge.textContent = String(Math.max(0, total - used));
      badge.hidden = total - used <= 0;
    }
    $("#companion-preview").disabled = used === 0;

    const revealButton = $("#companion-reveal");
    if (!hintEngine.hasMore) {
      revealButton.disabled = true;
      revealButton.innerHTML = `${icon("check-circle", 13)} All hints revealed`;
    } else {
      revealButton.disabled = false;
      revealButton.innerHTML = `${icon("lightbulb", 13)} ${used === 0 ? "Reveal a hint" : "Reveal another hint"}`;
    }

    $("#companion-hints").innerHTML = hints
      .map((hint, index) => {
        const revealed = index < used;
        const current = index === used - 1;
        const body = revealed
          ? `<p>${escapeHTML(hint.body || "")}</p>${hint.code ? `<pre class="companion-hint-code">${escapeHTML(hint.code)}</pre>` : ""}`
          : `<span class="companion-hint-lock">${icon("lock", 11)} ${index === used ? "Next layer is ready below" : "Locked"}</span>`;
        return `
          <div class="companion-hint ${revealed ? "" : "is-locked"} ${current ? "is-current" : ""}">
            <span class="companion-hint-icon">${icon(revealed ? "lightbulb" : "lock", 14)}</span>
            <div class="companion-hint-copy">
              <strong>${revealed ? escapeHTML(hint.title || `Hint ${hint.level}`) : `Hint ${hint.level} · ${hintKindLabel(hint.kind)}`}<span class="companion-hint-level">0${hint.level}</span></strong>
              ${body}
            </div>
          </div>`;
      })
      .join("");

    const list = $("#problem-hint-list");
    if (list) {
      list.innerHTML = hints
        .map((hint, index) => {
          const revealed = index < used;
          return `
            <div class="hint-row ${revealed ? "is-open" : ""}" data-hint-level="${hint.level}" data-revealed="${revealed}">
              <div class="hint-row-head">
                <span class="hint-level-pips">${hints.map((_, pip) => `<i class="${pip <= index ? "on" : ""}"></i>`).join("")}</span>
                <span>${hintKindLabel(hint.kind)}</span>
                ${revealed ? icon("check-circle", 13) : icon("lock", 12)}
              </div>
              <div class="hint-row-body">${revealed ? `${escapeHTML(hint.body || "")}${hint.code ? `<pre style="margin-top:7px;white-space:pre-wrap;font-size:.62rem;line-height:1.5;color:var(--ink-soft)">${escapeHTML(hint.code)}</pre>` : ""}` : "Open this hint in Companion to reveal it."}</div>
            </div>`;
        })
        .join("");
      $$("#problem-hint-list .hint-row").forEach((row) => {
        row.addEventListener("click", () => {
          const revealed = row.dataset.revealed === "true";
          if (!revealed) revealHintLevel(Number(row.dataset.hintLevel));
          else row.classList.toggle("is-open");
        });
      });
    }

    if (isArenaSession && activeArenaTab === "hints") {
      renderDescription();
    }
  }

  $("#run-tests")?.addEventListener("click", runTests);
  $("#run-trace")?.addEventListener("click", traceCode);
}
