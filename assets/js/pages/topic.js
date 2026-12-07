import { initAppPage } from "../app.js";
import { getProblem, getProblemsForTopic } from "../../../data/catalog.js";
import { createCodeEditor } from "../editor.js";
import { ExecutionSession } from "../../../core/execution-manager.js";
import { mountVizControls } from "../viz-controls.js";
import { renderTopicIllustration } from "../illustrations/render-illustration.js";
import {
  completeInteractStep,
  completeLessonStep,
  getLessonState,
  isTopicLocked,
  lessonStepHref,
  nextTopic,
  premiumHref,
  saveLessonCurrent,
} from "../lesson-flow.js";
import { lessonStepChip, modeBadge, modeCountsMarkup, modeLegendMarkup } from "../lesson-ui.js";
import { activeTrack } from "../track-context.js";
import {
  $,
  $$,
  copyText,
  currentTheme,
  escapeHTML,
  getParam,
  icon,
  plural,
  toast,
} from "../utils.js";

const ACTIVE_TRACK = activeTrack();
const { levels: LEVELS, topics: TOPICS } = ACTIVE_TRACK;

const boot = await initAppPage({ active: "roadmap" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 14));
  });
  initTopic();
}

function initTopic() {
  const requested = getParam("topic");
  const topic = TOPICS.find((item) => item.id === requested) || TOPICS[0];
  if (!topic) return;
  if (requested !== topic.id) {
    history.replaceState({}, "", lessonStepHref(topic, getLessonState(topic).currentStep));
  }

  const level = LEVELS.find((item) => item.id === topic.level) || LEVELS[0];
  const firstTopic = TOPICS[0];

  let state = getLessonState(topic);
  if (isTopicLocked(ACTIVE_TRACK, topic, { state })) {
    window.location.replace(premiumHref(topic));
    return;
  }

  let selectedId = state.currentStep?.id || state.steps[0]?.id || "";
  const requestedStepId = getParam("step");
  if (requestedStepId) {
    const requestedStep = state.steps.find((step) => step.id === requestedStepId && step.unlocked);
    if (requestedStep) selectedId = requestedStep.id;
  }

  let demoInitialized = false;
  let interactionMarked = false;
  let editor = null;
  let session = null;
  let controls = null;
  let selectedDemo = topic.demos?.[0] || null;
  let demoRunning = false;

  document.title = `${topic.title} — Lesson · EXIOMATE`;
  document.querySelector('meta[name="description"]')?.setAttribute("content", `${topic.tagline} Learn ${topic.title} with short study cards, a live visualizer, and verified practice problems in EXIOMATE.`);

  const levelBadge = $("#topic-level-badge");
  levelBadge.style.setProperty("--level-color", level.color);
  levelBadge.innerHTML = `<i>${String(topic.level).padStart(2, "0")}</i><span>Level ${topic.level} · ${escapeHTML(level.name)}</span>`;
  $("#topic-title").textContent = topic.title;
  $("#topic-tagline").textContent = topic.tagline;
  $("#topic-level-name").textContent = level.name;
  $("#topic-problem-count").textContent = plural(getProblemsForTopic(topic.id).length, "problem");
  $("#topic-demo-count").textContent = plural(topic.demos?.length || 0, "interactive demo");
  $("#topic-engine-chip").innerHTML = `${icon(engineIcon(topic.engine), 11)}<span>${escapeHTML(topic.engineLabel)}</span>`;
  $("#topic-minutes-chip").innerHTML = `${icon("clock", 11)}<span>${topic.minutes} min</span>`;

  if (firstTopic && firstTopic.id === topic.id) {
    $("#mode-legend").hidden = false;
    $("#mode-legend-items").innerHTML = modeLegendMarkup();
  }

  saveLessonCurrent(topic.id, selectedId).catch((error) => console.warn("EXIOMATE: could not save lesson position.", error));
  state = getLessonState(topic);
  history.replaceState({}, "", urlForStep(selectedId));

  renderChrome();
  renderStage();
  bindIllustration();
  bindStepper();
  bindActions();
  bindKeyboard();
  window.addEventListener("popstate", () => {
    const stepId = getParam("step");
    const step = state.steps.find((item) => item.id === stepId && item.unlocked);
    if (step) {
      selectedId = step.id;
      state = getLessonState(topic);
      renderChrome();
      renderStage();
      bindStepper();
    }
  });

  function currentStep() {
    return state.steps.find((step) => step.id === selectedId) || state.currentStep || state.steps[0];
  }

  function nextStep() {
    const current = currentStep();
    return current ? state.steps[current.index + 1] || null : null;
  }

  function urlForStep(stepId) {
    const step = state.steps.find((item) => item.id === stepId) || state.currentStep;
    if (!step) return `topic.html?topic=${encodeURIComponent(topic.id)}`;
    return `topic.html?topic=${encodeURIComponent(topic.id)}&step=${encodeURIComponent(step.id)}`;
  }

  function renderChrome() {
    const current = currentStep();
    if (!current) return;
    document.body.dataset.lessonMode = current.mode;
    $("#topic-progress-percent").textContent = `${state.percent}%`;
    $("#topic-progress-ring").style.setProperty("--progress", state.percent);
    $("#topic-step-count").textContent = `${state.completedSteps} of ${state.totalSteps} steps`;
    $("#topic-progress-note").textContent = state.complete
      ? "Every step is complete."
      : state.completedSteps
        ? `${state.totalSteps - state.completedSteps} step${state.totalSteps - state.completedSteps === 1 ? "" : "s"} to finish.`
        : "Start with the first card.";
    $("#topic-mode-badge").innerHTML = modeBadge(current.mode);
    $("#topic-breadcrumbs").innerHTML = `
      <a href="roadmap.html">Roadmap</a>
      ${icon("chevron-right", 11)}
      <a href="roadmap.html">Level ${topic.level}</a>
      ${icon("chevron-right", 11)}
      <span>${escapeHTML(topic.title)}</span>
      ${icon("chevron-right", 11)}
      <span class="breadcrumb-mode">${modeBadge(current.mode, "", { compact: true })}</span>`;

    $("#lesson-stepper").innerHTML = state.steps.map(lessonStepChip).join("");
    $("#lesson-bar-badge").innerHTML = modeBadge(current.mode, "", { compact: true });
    $("#lesson-bar-title").textContent = current.title;
    $("#lesson-bar-caption").textContent = `${current.label} · ${topic.title}`;
    const primary = $("#lesson-primary");
    primary.textContent = primaryLabel(current);
    primary.disabled = false;
    $("#lesson-back").innerHTML = `${icon("arrow-left", 14)} Back`;
    updateInteractNote(current);
  }

  function primaryLabel(step) {
    const next = state.steps[step.index + 1];
    if (step.mode === "practice") return step.done ? "Review problem" : "Start problem";
    if (step.mode === "interact") {
      if (!step.done) return "Try it";
      return next?.mode === "practice" ? "Start problem" : "Next";
    }
    if (step.mode === "done") {
      const nextLesson = nextTopic(ACTIVE_TRACK, topic.id);
      if (!nextLesson) return "Back to roadmap";
      return isTopicLocked(ACTIVE_TRACK, nextLesson) ? "Unlock next module" : "Next lesson";
    }
    return "Next";
  }

  function renderStage() {
    const current = currentStep();
    if (!current) return;
    $$("#lesson-stage [data-stage]").forEach((panel) => {
      panel.hidden = panel.dataset.stage !== current.mode;
    });
    if (current.mode === "study") renderStudy(current);
    if (current.mode === "practice") renderPracticeStage(current);
    if (current.mode === "done") renderDone(current);
    if (current.mode === "interact") {
      ensureDemo();
      updateInteractNote(current);
    }
  }

  function renderStudy(step) {
    const card = topic.explanation?.[step.card] || { title: step.title, body: "" };
    const isLastStudy = step.modeIndex === step.modeTotal;
    const illustrationHost = $("#study-illustration");
    const illustrationMarkup = renderTopicIllustration(topic.id, { instanceId: `${topic.id}-${step.id}` });
    illustrationHost.innerHTML = illustrationMarkup;
    illustrationHost.hidden = !illustrationMarkup;
    $("#study-kicker").innerHTML = `${modeBadge("study")} <span>Card ${step.modeIndex} of ${step.modeTotal}</span>`;
    $("#study-title").textContent = card.title;
    $("#study-lead").textContent = step.modeIndex === 1 ? topic.summary : "";
    $("#study-lead").hidden = step.modeIndex !== 1;
    $("#study-body").innerHTML = String(card.body || "")
      .split(/\n{2,}/)
      .filter(Boolean)
      .map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`)
      .join("");
    $("#study-step-count").textContent = step.done ? "Complete" : `${step.modeIndex} / ${step.modeTotal}`;

    const extras = [];
    if (step.modeIndex === 1) {
      extras.push(`
        <div class="lesson-callout">
          ${icon("lightbulb", 17)}
          <p><strong>Read this one idea, then move on.</strong> The next card adds the next piece. You do not need to memorise everything before the visualizer.</p>
        </div>`);
    }
    if (isLastStudy) {
      extras.push(`
        <div class="study-ready">
          <span class="study-ready-icon">${icon("play", 17)}</span>
          <div>
            <strong>Next: make it move.</strong>
            <p>Run the demo once without editing it. Follow the trace to the end, then come back and change one input.</p>
          </div>
        </div>`);
    }
    $("#study-extra").innerHTML = extras.join("");

    $("#topic-key-points").innerHTML = (topic.keyPoints || []).map((point) => `<li>${icon("check", 12)}<span>${escapeHTML(point)}</span></li>`).join("");
    $("#topic-complexity").innerHTML = (topic.complexity || [])
      .map((row) => `<div class="complexity-row"><span>${escapeHTML(row.operation)}</span><code>${escapeHTML(row.cost)}</code></div>`)
      .join("");
  }

  function renderPracticeStage(step) {
    const problem = getProblem(step.problemId);
    if (!problem) {
      $("#practice-stage-title").textContent = step.title;
      $("#practice-stage-summary").textContent = "Open the practice page to start this problem.";
      $("#practice-stage-meta").innerHTML = "";
      return;
    }
    const prompt = Array.isArray(problem.prompt) ? problem.prompt[0] : String(problem.prompt || "");
    $("#practice-stage-title").textContent = problem.title;
    $("#practice-stage-summary").innerHTML = prompt;
    $("#practice-stage-count").textContent = `Problem ${step.modeIndex} of ${step.modeTotal}`;
    $("#practice-stage-meta").innerHTML = `
      <span class="badge-difficulty ${problem.difficulty === "hard" ? "diff-hard" : problem.difficulty === "medium" ? "diff-medium" : "diff-easy"}">${escapeHTML(String(problem.difficulty || "easy"))}</span>
      <span class="chip">${icon("list", 11)} ${plural(problem.tests?.length || 0, "test")}</span>
      <span class="chip">${icon("clock", 11)} ${step.minutes} min</span>
      ${Array.isArray(problem.tags) ? problem.tags.slice(0, 2).map((tag) => `<span class="chip">${escapeHTML(tag)}</span>`).join("") : ""}`;
  }

  function renderDone(step) {
    const nextLesson = nextTopic(ACTIVE_TRACK, topic.id);
    const solvedCount = [...state.steps].filter((item) => item.mode === "practice" && item.done).length;
    $("#done-title").textContent = `${topic.title} is complete.`;
    $("#done-copy").textContent = "You read the idea, watched it run, and proved it with code. That is a full loop.";
    $("#done-summary").innerHTML = `
      <div class="done-stat"><b>${solvedCount}</b><span>problems passed</span></div>
      <div class="done-stat"><b>${state.totalSteps}</b><span>lesson steps</span></div>
      ${modeCountsMarkup(state, { compact: true })}`;
    const nextBlock = $("#done-next");
    if (nextLesson) {
      const nextState = getLessonState(nextLesson);
      const locked = isTopicLocked(ACTIVE_TRACK, nextLesson, { state: nextState });
      nextBlock.hidden = false;
      $("#done-next-icon").innerHTML = icon(locked ? "lock" : "arrow-right", 18);
      $("#done-next-title").textContent = locked ? `${nextLesson.title} is premium` : `Next: ${nextLesson.title}`;
      $("#done-next-caption").textContent = locked
        ? "Preview the module, or keep this lesson open for review."
        : `${nextLesson.minutes} min · ${nextLesson.engineLabel}`;
      $("#done-next-link").href = locked ? premiumHref(nextLesson) : lessonStepHref(nextLesson, nextState.continueStep);
      $("#done-next-link").textContent = locked ? "Preview" : "Open next";
    } else {
      nextBlock.hidden = true;
    }
    $("#study-step-count").textContent = step.done ? "Complete" : "";
  }

  function bindIllustration() {
    const host = $("#study-illustration");
    if (!host) return;
    host.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target.closest("[data-illustration-goto]") : null;
      if (!target) return;
      const figure = target.closest("[data-illustration]");
      if (!figure) return;
      const selectedIndex = Number(target.dataset.illustrationGoto);
      if (!Number.isInteger(selectedIndex)) return;
      $$("[data-illustration-panel]", figure).forEach((panel, index) => {
        panel.hidden = index !== selectedIndex;
      });
      $$("[data-illustration-goto]", figure).forEach((dot, index) => {
        const active = index === selectedIndex;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-pressed", active ? "true" : "false");
      });
    });
  }

  function bindStepper() {
    $$("#lesson-stepper [data-step-id]").forEach((button) => {
      button.addEventListener("click", () => {
        const step = state.steps.find((item) => item.id === button.dataset.stepId);
        if (!step || !step.unlocked) return;
        if (step.mode === "practice") {
          saveLessonCurrent(topic.id, step.id).catch((error) => console.warn(error));
          window.location.href = lessonStepHref(topic, step);
          return;
        }
        selectStep(step.id, { push: true });
      });
    });
  }

  function bindActions() {
    $("#lesson-primary").addEventListener("click", () => {
      handlePrimary().catch((error) => {
        console.warn("EXIOMATE: lesson action failed.", error);
        toast("That action could not finish. Please try again.", "warn");
      });
    });
    $("#lesson-back").addEventListener("click", () => {
      handleBack().catch((error) => console.warn("EXIOMATE: lesson back failed.", error));
    });
  }

  function bindKeyboard() {
    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.altKey || event.metaKey) return;
      const target = event.target;
      const typing = target instanceof Element && (target.closest("input, textarea, select, [contenteditable='true']") || target.closest(".cm-editor"));
      if (typing) return;
      if (event.key === "Enter" && !event.ctrlKey) {
        event.preventDefault();
        $("#lesson-primary").click();
      }
    });
  }

  async function handlePrimary() {
    const current = currentStep();
    if (!current) return;
    if (current.mode === "interact" && !current.done) {
      await runDemo();
      return;
    }
    if (current.mode === "practice") {
      await saveLessonCurrent(topic.id, current.id);
      window.location.href = lessonStepHref(topic, current);
      return;
    }
    if (current.mode === "done") {
      const nextLesson = nextTopic(ACTIVE_TRACK, topic.id);
      if (!nextLesson) {
        window.location.href = "roadmap.html";
        return;
      }
      const nextState = getLessonState(nextLesson);
      window.location.href = isTopicLocked(ACTIVE_TRACK, nextLesson, { state: nextState })
        ? premiumHref(nextLesson)
        : lessonStepHref(nextLesson, nextState.continueStep);
      return;
    }

    const next = nextStep();
    if (!next) return;
    await completeLessonStep(topic.id, current.id, next.id);
    state = getLessonState(topic);
    if (current.mode === "interact" && next.mode === "practice") {
      window.location.href = lessonStepHref(topic, next);
      return;
    }
    selectStep(next.id, { push: true });
  }

  async function handleBack() {
    const current = currentStep();
    if (!current || current.index === 0) {
      window.location.href = "roadmap.html";
      return;
    }
    const previous = state.steps[current.index - 1];
    await saveLessonCurrent(topic.id, previous.id);
    state = getLessonState(topic);
    selectStep(previous.id, { push: true });
  }

  async function selectStep(stepId, { push = true } = {}) {
    const step = state.steps.find((item) => item.id === stepId);
    if (!step || !step.unlocked) return;
    selectedId = step.id;
    await saveLessonCurrent(topic.id, step.id);
    state = getLessonState(topic);
    if (push) history.pushState({}, "", urlForStep(step.id));
    renderChrome();
    renderStage();
    bindStepper();
  }

  function updateInteractNote(current) {
    const note = $("#interact-complete-note");
    if (!note) return;
    if (current.mode !== "interact") return;
    const step = state.steps.find((item) => item.mode === "interact");
    note.classList.toggle("is-complete", Boolean(step?.done));
    note.innerHTML = step?.done
      ? `${icon("check-circle", 13)} <span>Hands-on complete. Start the practice problem when you are ready.</span>`
      : `${icon("info", 13)} <span>This step counts once you reach the end of a trace. Use the sticky <b>Try it</b> button to run the demo.</span>`;
  }

  function ensureDemo() {
    if (demoInitialized) return;
    demoInitialized = true;
    setupDemo();
  }

  async function setupDemo() {
    if (!selectedDemo) {
      $("#demo-runtime").textContent = "No demo";
      $("#demo-run").disabled = true;
      return;
    }
    const demos = topic.demos || [];
    session = new ExecutionSession({
      container: $("#demo-viz"),
      engineName: topic.engine,
      visual: { engine: topic.engine, engineLabel: topic.engineLabel },
      onLine: (line) => editor?.highlightLine(line),
      onError: () => {
        $("#demo-runtime").textContent = "Error";
      },
      onEnd: () => {
        $("#demo-runtime").textContent = "Trace complete";
      },
      onStateChange: (summary) => {
        if (!interactionMarked && summary?.atEnd && summary.total > 0) {
          interactionMarked = true;
          const interactStep = state.steps.find((step) => step.mode === "interact");
          if (interactStep) {
            completeInteractStep(topic.id, interactStep.id)
              .then(() => {
                state = getLessonState(topic);
                renderChrome();
                bindStepper();
              })
              .catch((error) => console.warn("EXIOMATE: could not mark the hands-on step complete.", error));
    }
        }
},
    });
controls = mountVizControls({ container: $("#demo-controls"), session });
$("#demo-runtime").textContent = "Ready";

$("#demo-tabs").innerHTML = demos
  .map(
    (item, index) =>
      `<button class="segment${index === 0 ? " is-active" : ""}" type="button" role="tab" aria-selected="${index === 0}" data-demo-index="${index}">${escapeHTML(item.title)}</button>`
  )
  .join("");

const runButton = $("#demo-run");
const copyButton = $("#demo-copy");
const resetButton = $("#demo-reset");
const output = $("#demo-output");
const editorHost = $("#demo-editor");
editorHost.innerHTML = '<div class="editor-fallback-note">Loading the editor…</div>';
runButton.disabled = true;

function setOutput(lines) {
  output.innerHTML = lines
    .map((line) => {
      const tone = line.tone ? ` ${line.tone}` : "";
      return `<div class="out-line${tone}">${escapeHTML(line.text)}</div>`;
    })
    .join("");
}

function resetVisualState(message) {
  session.reset();
  editor?.highlightLine(0);
  $("#demo-runtime").textContent = "Ready";
  setOutput([{ text: message || "Press “Run demo” to generate a trace.", tone: "out-muted" }]);
}

function selectDemo(index) {
  const item = demos[index];
  if (!item) return;
  selectedDemo = item;
  $$("#demo-tabs [data-demo-index]").forEach((button) => {
    const active = Number(button.dataset.demoIndex) === index;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });
  showDemoMeta(item);
  if (editor) editor.setValue(item.code);
  resetVisualState("Demo loaded. Run it when you are ready.");
}

async function runDemo() {
  if (demoRunning || !editor) {
    if (!editor) toast("The editor is still loading.", "info");
    return;
  }
  demoRunning = true;
  runButton.disabled = true;
  $("#lesson-primary").disabled = true;
  $("#demo-runtime").textContent = "Tracing…";
  setOutput([{ text: "Interpreting your code…", tone: "out-muted" }]);
  try {
    const result = await session.runPython(editor.getValue(), {
      autoPlay: true,
      maxEvents: 1400,
      maxSteps: 60000,
    });
    if (!result) return;
    const lines = [];
    const stdout = String(result.output || "").trim();
    if (stdout) stdout.split("\n").forEach((line) => lines.push({ text: line }));
    if (!result.ok) {
      const error = result.error || {};
      const kind = error.kind === "parse" ? "SyntaxError" : "RuntimeError";
      lines.push({ text: `${kind}${error.line ? ` (line ${error.line})` : ""}: ${error.message || "Execution failed."}`, tone: "out-error" });
      $("#demo-runtime").textContent = "Error";
      editor?.highlightLine(error.line || 0);
    } else {
      if (!stdout) lines.push({ text: "Trace ready — use the controls to step through the state changes.", tone: "out-muted" });
      const total = session.events.length;
      lines.push({ text: `${plural(total, "event")} captured${result.truncated ? " · trace truncated" : ""}`, tone: "out-muted" });
      $("#demo-runtime").textContent = total ? `${total} events` : "No events";
    }
    setOutput(lines);
  } catch (error) {
    setOutput([{ text: error?.message || "The demo could not run.", tone: "out-error" }]);
    $("#demo-runtime").textContent = "Error";
  } finally {
    demoRunning = false;
    runButton.disabled = false;
    $("#lesson-primary").disabled = false;
  }
}

$$("#demo-tabs [data-demo-index]").forEach((button) => {
  button.addEventListener("click", () => selectDemo(Number(button.dataset.demoIndex)));
});

editor = await createCodeEditor({
  parent: editorHost,
  value: selectedDemo.code,
  theme: currentTheme(),
  onRun: runDemo,
});
runButton.disabled = false;
showDemoMeta(selectedDemo);

function showDemoMeta(item) {
  const index = Math.max(0, demos.indexOf(item));
  $("#demo-title").textContent = item.title;
  $("#demo-note").textContent = item.note;
  $("#demo-file").textContent = `demo-${topic.id}-${index + 1}.py`;
}

runButton.addEventListener("click", runDemo);
resetButton.addEventListener("click", () => {
  if (editor) editor.setValue(selectedDemo.code);
  resetVisualState("Demo restored. Run it again when you are ready.");
});
copyButton.addEventListener("click", async () => {
  if (!editor) return;
  const ok = await copyText(editor.getValue());
  toast(ok ? "Demo code copied." : "Could not copy the code.", ok ? "success" : "error");
});

window.addEventListener("beforeunload", () => {
  controls?.destroy();
  session?.destroy();
  editor?.destroy();
});
  }

}

function engineIcon(engine) {
  return (
    {
      flow: "zap",
      array: "array",
      "linked-list": "linked",
      stack: "stack",
      sorting: "sort",
      hash: "hash",
      tree: "tree",
      graph: "graph",
      recursion: "recursion",
      dp: "grid",
      bit: "binary",
    }[engine] || "play"
  );
}
