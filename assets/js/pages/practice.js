import { initAppPage, refreshAppHeader } from "../app.js";
import { getProblem, getProblemNeighbours, getTopic } from "../../../data/catalog.js";
import { isSolved, recordAttempt, recordHintUsage, recordSolve, streakInfo } from "../../../firebase/firestore.js";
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
} from "../lesson-flow.js";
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

const ACTIVE_TRACK = activeTrack();
const { problems: PROBLEMS } = ACTIVE_TRACK;

const boot = await initAppPage({ active: "practice" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 14));
  });
  initPractice();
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

function initPractice() {
  const requested = getParam("problem");
  const fallback = PROBLEMS.find((problem) => !isSolved(problem.id)) || PROBLEMS[0];
  const problem = getProblem(requested) || fallback;
  if (!problem) return;
  const topic = getTopic(problem.topicId) || getTopic(getParam("topic"));
  if (!topic) return;
  let lessonState = getLessonState(topic);
  if (isTopicLocked(ACTIVE_TRACK, topic, { state: lessonState })) {
    window.location.replace(premiumHref(topic));
    return;
  }
  const requestedStep = getParam("step");
  let lessonStep = requestedStep
    ? lessonState.steps.find((step) => step.id === requestedStep && step.mode === "practice")
    : null;
  lessonStep = lessonStep || lessonState.steps.find((step) => step.mode === "practice" && step.problemId === problem.id) || null;
  if (lessonStep) {
    saveLessonCurrent(topic.id, lessonStep.id).catch((error) => console.warn("EXIOMATE: could not save practice position.", error));
  }
  if (requested !== problem.id) {
    history.replaceState({}, "", practiceHref(problem, topic, lessonStep));
  }

  document.title = `${problem.title} — Practice · EXIOMATE`;
  document.querySelector('meta[name="description"]')?.setAttribute("content", `Solve ${problem.title} in EXIOMATE with live tests, a visual trace, and layered hints.`);

  const neighbours = getProblemNeighbours(problem.topicId, problem.id);
  const engineName = resolveEngineName(problem.visual?.engine || "array");
  const engineInfo = ENGINE_INFO[engineName] || ENGINE_INFO.array;
  const totalTests = problem.tests?.length || 0;
  const starter = problem.starter?.python || "";
  const draftKey = `algoverse:draft:${problem.id}`;
  const thresholdSeconds = readIdleThreshold();
  const practiceStartedAt = Date.now();

  let editor = null;
  let session = null;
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

  let mobilePane = "problem";

  renderHead();
  renderDescription();
  renderPracticeBar();
  setupPracticeBar();
  setupMobileWorkspaceTabs();
  setupEditor();
  setupSession();
  setupVisualizerToggle();
  setupCompletionCard();
  setupCompanion();

  function renderHead() {
    $("#practice-breadcrumbs").innerHTML = `
      <a href="roadmap.html">Roadmap</a>
      ${icon("chevron-right", 11)}
      <a href="topic.html?topic=${encodeURIComponent(topic.id)}">${escapeHTML(topic.title)}</a>
      ${icon("chevron-right", 11)}
      <span>${escapeHTML(problem.title)}</span>
      ${icon("chevron-right", 11)}
      <span class="breadcrumb-mode">${modeBadge("practice", "", { compact: true })}</span>`;

    $("#practice-mode-badge").innerHTML = modeBadge("practice");
    $("#practice-step-badge").innerHTML = modeBadge("practice", lessonStep?.label || "Practice", { compact: true });
    $("#practice-step-label").textContent = lessonStep ? `${lessonStep.label} of ${lessonStep.modeTotal} · ${topic.title}` : topic.title;
    $("#problem-title").textContent = problem.title;
    const difficulty = String(problem.difficulty || "easy").toLowerCase();
    const difficultyBadge = $("#problem-difficulty");
    difficultyBadge.className = `badge-difficulty ${difficultyClass(difficulty)}`;
    difficultyBadge.textContent = difficultyLabel(difficulty);
    $("#problem-solved").hidden = !isSolved(problem.id);

    const tags = Array.isArray(problem.tags) ? problem.tags.slice(0, 3) : [];
    $("#practice-meta").innerHTML = [
      `<span class="chip">${icon("layers", 11)} Level ${topic.level || "-"}</span>`,
      `<span class="chip">${icon("code", 11)} Python</span>`,
      ...tags.map((tag) => `<span class="chip">${escapeHTML(tag)}</span>`),
      `<span class="chip">${icon("list", 11)} ${totalTests} test${totalTests === 1 ? "" : "s"}</span>`,
    ].join("");

    const stepFor = (problemId) => topic.lessonSteps?.find((step) => step.mode === "practice" && step.problemId === problemId) || null;
    const previous = neighbours.previous;
    const next = neighbours.next;
    const prevHref = previous ? practiceHref(previous, topic, stepFor(previous.id)) : `topic.html?topic=${encodeURIComponent(topic.id)}`;
    const nextHref = next ? practiceHref(next, topic, stepFor(next.id)) : `topic.html?topic=${encodeURIComponent(topic.id)}`;
    $("#practice-prev").href = prevHref;
    $("#practice-next").href = nextHref;
    $("#practice-prev").toggleAttribute("disabled", !previous);
    $("#practice-prev").style.opacity = previous ? "" : "0.45";
    $("#problem-prev-link").href = prevHref;
    $("#problem-prev-link").toggleAttribute("disabled", !previous);
    $("#problem-prev-link").style.opacity = previous ? "" : "0.4";
    $("#problem-next-link").href = nextHref;
    $("#problem-position").textContent = `${Math.max(1, neighbours.index + 1)} / ${neighbours.total}`;
    $("#result-runtime").textContent = "Not run yet";
    $("#practice-engine").textContent = engineInfo.label;
    $("#hint-count").textContent = String(hintEngine?.hints?.length || problem.hints?.length || 4);
    $("#lesson-bar-title").textContent = problem.title;
    $("#lesson-bar-caption").textContent = `${lessonStep?.label || "Practice"} · ${topic.title}`;
  }

  function renderDescription() {
    const prompt = asArray(problem.prompt || "").filter(Boolean);
    const examples = problem.examples || [];
    const constraints = problem.constraints || [];
    $("#problem-description").innerHTML = `
      <div class="problem-statement">
        ${prompt.map((paragraph) => `<p>${paragraph}</p>`).join("")}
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
                        <div><b>Output:</b> <span class="out">${escapeHTML(String(example.output))}</span></div>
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
              <div class="problem-section-title">${icon("shield", 12)} Constraints</div>
              <ul class="constraint-list">${constraints.map((constraint) => `<li>${escapeHTML(constraint)}</li>`).join("")}</ul>
            </div>`
        : ""
      }
      <div class="problem-hint-note">
        ${icon("lightbulb", 16)}
        <div><strong>Need a nudge?</strong> Hints live in the Companion drawer so the statement stays readable.
          <button class="btn-link" type="button" data-companion-open>Open hints ${icon("arrow-right", 12)}</button>
        </div>
      </div>`;
  }

  function setupEditor() {
    $("#lesson-primary").disabled = true;
    $("#run-trace").disabled = true;
    const host = $("#practice-editor");
    host.innerHTML = '<div class="editor-fallback-note">Loading the editor…</div>';
    const savedDraft = (() => {
      try {
        return localStorage.getItem(draftKey);
      } catch {
        return null;
      }
    })();

    const saveDraft = debounce((value) => {
      try {
        if (value.trim()) localStorage.setItem(draftKey, value);
        else localStorage.removeItem(draftKey);
      } catch {
        /* storage can be unavailable */
      }
      setEditorStatus("Draft saved locally", "mint");
    }, 500);

    createCodeEditor({
      parent: host,
      value: savedDraft || starter,
      theme: currentTheme(),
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
    $("#lesson-primary").disabled = false;
    $("#run-trace").disabled = false;
    setEditorStatus("Ready. All tests run in your browser.", "");
  }

  function setEditorStatus(message, tone = "") {
    const host = $("#editor-status");
    const iconName = tone === "warn" ? "info" : tone === "mint" ? "check-circle" : "info";
    host.innerHTML = `${icon(iconName, 13)}<span>${escapeHTML(message)}</span>`;
    host.style.color = tone === "warn" ? "var(--gold)" : tone === "mint" ? "var(--mint)" : "";
  }

  function renderPracticeBar() {
    $("#lesson-bar-badge").innerHTML = modeBadge("practice", "", { compact: true });
    const primary = $("#lesson-primary");
    if (passedHere) {
      primary.innerHTML = `${icon("arrow-right", 15)} <span>${escapeHTML(nextTarget?.label || "Next step")}</span>`;
      primary.disabled = false;
      return;
    }
    primary.innerHTML = `${icon("check-circle", 15)} <span>Run &amp; check</span>`;
    primary.disabled = running || !editor;
  }

  function setupPracticeBar() {
    $("#lesson-primary").addEventListener("click", () => {
      if (passedHere && nextTarget) {
        window.location.href = nextTarget.href;
        return;
      }
      runTests();
    });
    $("#lesson-back").addEventListener("click", () => {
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
      headToggle.innerHTML = `${icon("eye", 14)} <span>${open ? "Hide visualizer" : "Visualizer"}</span>`;
      panelToggle?.setAttribute("aria-expanded", String(open));
      panelToggle?.setAttribute("aria-label", open ? "Collapse visualizer" : "Expand visualizer");
      panelToggle?.setAttribute("title", open ? "Collapse visualizer" : "Expand visualizer");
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
    panelToggle?.addEventListener("click", () => setOpen(grid.classList.contains("is-viz-collapsed")));
    setOpen(window.innerWidth >= 1180);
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

  function showCompletion({ durationMs, firstSolve, previousStreak }) {
    const streak = streakInfo();
    const next = nextTarget || { href: "roadmap.html", label: "Back to roadmap" };
    const learned = (topic.keyPoints || []).slice(0, 2);
    $("#completion-title").textContent = firstSolve ? "Every test passed." : "Every test passed again.";
    $("#completion-copy").textContent = firstSolve
      ? "The solve is saved and this practice step is complete."
      : "The solve was already saved. Your lesson step is still complete.";
    $("#completion-stats").innerHTML = `
      <div><b>${escapeHTML(formatDuration(durationMs))}</b><span>time on this problem</span></div>
      <div><b>${totalTests}/${totalTests}</b><span>tests passing</span></div>
      <div><b>${firstSolve && streak.current > previousStreak ? `+${streak.current - previousStreak}` : streak.current}</b><span>day streak</span></div>`;
    $("#completion-learned").innerHTML = (learned.length ? learned : [problem.title, topic.tagline])
      .map((item) => `<li>${escapeHTML(item)}</li>`)
      .join("");
    $("#completion-next").href = next.href;
    $("#completion-next").textContent = next.label;
    $("#completion-overlay").hidden = false;
    document.body.classList.add("completion-open");
    $("#completion-next").focus({ preventScroll: true });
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
    return problem.tests?.[0] || { args: [], expected: undefined };
  }

  async function traceCode() {
    if (!editor || running) return;
    running = true;
    toggleRunButtons(true);
    setEditorStatus("Building a trace…", "warn");
    clearConsole();
    try {
      const test = firstTest();
      const result = executePython(editor.getValue(), {
        functionName: problem.functionName,
        args: test.args,
        collectEvents: true,
        maxEvents: 1600,
        maxSteps: 80000,
      });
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
      const tests = problem.tests?.length ? problem.tests : [firstTest()];
      const results = [];
      let firstRun = null;

      for (let index = 0; index < tests.length; index += 1) {
        const test = tests[index];
        const result = executePython(editor.getValue(), {
          functionName: problem.functionName,
          args: test.args,
          collectEvents: index === 0,
          maxEvents: 1600,
          maxSteps: 80000,
        });
        if (index === 0) firstRun = result;
        if (!result.ok) {
          results.push({ test, index, status: "fail", error: result.error, actual: null });
          continue;
        }
        const equal = problem.check === "unordered" ? unorderedEqual(result.value, test.expected) : deepEqual(result.value, test.expected);
        results.push({
          test,
          index,
          status: equal ? "pass" : "fail",
          actual: result.value,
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
        const wasSolved = isSolved(problem.id);
        const previousStreak = streakInfo().current;
        if (!wasSolved) {
          try {
            await recordSolve(problem, { language: "python", hintsUsed: hintEngine?.used || 0, runtimeMs: firstRun?.durationMs });
            refreshAppHeader("practice");
            $("#problem-solved").hidden = false;
            toast("Solved. Your roadmap and streak just moved forward.", "success", 3800);
          } catch (error) {
            toast("Tests passed, but the solve could not be saved yet.", "warn");
            console.warn(error);
          }
        } else {
          toast("All tests pass. Nice re-solve.", "success");
        }
        await finalizeLessonPass(firstRun, previousStreak, !wasSolved);
      } else {
        try {
          recordAttempt(problem, { language: "python", runtimeMs: firstRun?.durationMs });
          refreshAppHeader("practice");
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
    $("#run-trace").disabled = disabled;
    if (!passedHere) $("#lesson-primary").disabled = disabled;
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
    if (lessonStep) {
      const index = lessonState.steps.findIndex((step) => step.id === lessonStep.id);
      const upcoming = index >= 0 ? lessonState.steps[index + 1] : null;
      if (upcoming?.mode === "practice" && upcoming.problemId) {
        return {
          href: lessonStepHref(topic, upcoming),
          label: "Next problem",
        };
      }
    }
    const follow = nextTopic(ACTIVE_TRACK, topic.id);
    if (follow) {
      const followState = getLessonState(follow);
      if (isTopicLocked(ACTIVE_TRACK, follow, { state: followState })) {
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

  function renderTestResults(results, allPassed) {
    const passed = results.filter((result) => result.status === "pass").length;
    $("#test-summary").innerHTML = `
      <div class="test-summary ${allPassed ? "is-pass" : "is-fail"}">
        ${icon(allPassed ? "check-circle" : "info", 15)}
        <b>${allPassed ? "All tests passed" : `${passed} of ${results.length} tests passed`}</b>
        <span>${allPassed ? "Your solution matches every expected output." : "Check the first failing test, then trace it below."}</span>
        <span class="test-summary-counts"><b>${passed}</b> pass · <b>${results.length - passed}</b> fail</span>
      </div>`;
    $("#test-list").innerHTML = results
      .map((result) => {
        const testNumber = result.index + 1;
        const input = formatArgs(result.test.args);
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
        const expected = formatValue(result.test.expected);
        const actual = result.error ? errorText(result.error, true) : formatValue(result.actual);
        return `
          <div class="test-item is-fail">
            ${icon("close", 15)}
            <div class="test-copy">
              <strong>Test ${testNumber}</strong>
              <span class="test-meta">input: ${escapeHTML(input)}</span>
              <div class="test-expected">Expected: ${escapeHTML(expected)}<br />Received: ${escapeHTML(actual)}</div>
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

    $("#companion-threshold").textContent = `${thresholdSeconds}s`;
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
    $("#companion-fab").addEventListener("click", () => setCompanionOpen(true));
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
        $("#companion-fab").classList.add("is-suggesting");
        $("#companion-status-label").classList.add("is-active");
        $("#companion-status-label span").textContent = "Ready to help";
        $("#companion-status-text").textContent = "You’ve been quiet for a moment. Want a single nudge, or would you rather keep working?";
        $("#companion-idle-timer").textContent = "now";
        toast("Companion is ready with a nudge.", "info", 3600);
      },
      onActive: () => {
        $("#companion-fab").classList.remove("is-suggesting");
        $("#companion-status-label").classList.remove("is-active");
        $("#companion-status-label span").textContent = "Working quietly";
        $("#companion-status-text").textContent = "I’ll stay quiet while you work. If you stall for a moment, I’ll offer a nudge.";
        idleSuggested = false;
      },
    });
    idleTracker.start();

    idleInterval = setInterval(() => {
      if (!idleTracker || idleTracker.idle) {
        $("#companion-idle-fill").style.width = "100%";
        if (idleTracker?.idle) $("#companion-idle-timer").textContent = idleSuggested ? "now" : "paused";
        return;
      }
      const remaining = Math.max(0, idleTracker.idleMs - (Date.now() - idleTracker.lastInteraction));
      $("#companion-idle-timer").textContent = `${Math.ceil(remaining / 1000)}s`;
      $("#companion-idle-fill").style.width = `${Math.min(100, ((thresholdSeconds * 1000 - remaining) / (thresholdSeconds * 1000)) * 100)}%`;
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
      try {
        localStorage.removeItem(draftKey);
      } catch {
        /* ignore */
      }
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
    fab.setAttribute("aria-expanded", String(open));
    if (open) fab.classList.remove("is-suggesting");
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
    $("#companion-message").innerHTML = `${icon("lightbulb", 15)}<span><strong>${escapeHTML(hintKindLabel(current.kind))} unlocked.</strong> Try the next small step before asking for another layer.</span>`;
    $("#companion-status-text").textContent = "Use the hint, edit the code, and run again. I’ll wait.";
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
    $("#companion-fab-badge").textContent = String(Math.max(0, total - used));
    $("#companion-fab-badge").hidden = total - used <= 0;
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
  }

  $("#run-tests")?.addEventListener("click", runTests);
  $("#run-trace")?.addEventListener("click", traceCode);
}
