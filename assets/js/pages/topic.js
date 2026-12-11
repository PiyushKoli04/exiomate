import { initAppPage } from "../app.js?v=20261211c";
import { getProblem } from "../../../data/catalog.js";
import { getApproach } from "../../../data/approaches.js";
import { lessonChecks, lessonWatch } from "../../../data/lessons.js";
import { mountApproachPlayer } from "../approach-player.js";
import { createWatchPlayer } from "../watch-player.js";
import {
  completeLessonStep,
  getLessonState,
  isTopicLocked,
  lessonStepHref,
  nextTopic,
  premiumHref,
  saveLessonCurrent,
} from "../lesson-flow.js?v=20261211c";
import { activeTrack } from "../track-context.js";
import { $, escapeHTML, getParam, icon, plural, toast } from "../utils.js";

const ACTIVE_TRACK = activeTrack();
const { levels: LEVELS, topics: TOPICS } = ACTIVE_TRACK;
const FLOW_MODES = ["watch", "check", "practice"];
const AUTO_ADVANCE_CORRECT = 1500;
const AUTO_ADVANCE_WRONG = 2600;

const boot = await initAppPage({ active: "roadmap", mountHeader: false });
if (boot) initLesson();

function initLesson() {
  const requested = getParam("topic");
  const topic = TOPICS.find((item) => item.id === requested) || TOPICS[0];
  if (!topic) return;

  let state = getLessonState(topic);
  if (isTopicLocked(ACTIVE_TRACK, topic, { state })) {
    window.location.replace(premiumHref(topic));
    return;
  }

  const requestedStepId = getParam("step");
  const rawSceneParam = getParam("scene");
  let initialSceneParam = rawSceneParam !== null && Number.isFinite(Number(rawSceneParam)) ? Number(rawSceneParam) : null;
  let currentStep = requestedStepId ? state.steps.find((step) => step.id === requestedStepId && step.unlocked) : null;
  if (initialSceneParam !== null && !requestedStepId) {
    currentStep = state.steps.find((step) => step.mode === "watch") || currentStep;
  }
  currentStep = currentStep || state.currentStep || state.steps[0];
  if (!currentStep) return;

  const checks = lessonChecks(topic.id);
  const primaryProblem = getProblem(currentStep.problemId) || getProblem(topic.problems?.[0]) || null;

  let watchPlayer = null;
  let approachPlayer = null;
  let selectedStep = currentStep;
  let checkTimer = null;
  let checkSession = null;

  document.body.dataset.lessonMode = currentStep.mode;
  document.title = `${topic.title} — Lesson · EXIOMATE`;
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute("content", `Watch, check, then solve ${topic.title} in one calm lesson flow.`);

  const stageHosts = {
    watch: $("#watch-stage"),
    check: $('[data-stage="check"]'),
    solve: $('[data-stage="solve"]'),
    done: $('[data-stage="done"]'),
  };
  const progressHost = $("#focus-progress");
  const checkKicker = $("#check-kicker");
  const checkFill = $("#check-fill");
  const checkCount = $("#check-count");
  const checkCard = $("#check-card");
  const checkContinue = $("#check-continue");
  const checkSkip = $("#check-skip");
  const solveOpen = $("#solve-open");

  $("#focus-exit-icon").innerHTML = icon("close", 16);
  $("#done-mark").innerHTML = icon("check", 24);
  if (checkSkip) checkSkip.hidden = true;

  history.replaceState({}, "", urlForStep(currentStep));
  saveLessonCurrent(topic.id, currentStep.id).catch((error) =>
    console.warn("EXIOMATE: could not save lesson position.", error)
  );

  bindChrome();
  showStep(currentStep, { push: false });

  window.addEventListener("popstate", () => {
    const stepId = getParam("step");
    state = getLessonState(topic);
    const step = state.steps.find((item) => item.id === stepId && item.unlocked);
    if (step) showStep(step, { push: false });
  });

  window.addEventListener("beforeunload", destroyWatchPlayer);

  function routeStep(step) {
    const next = state.steps.find((item) => item.id === step.id) || step;
    if (next.mode === "done") return "done";
    if (next.mode === "practice") return "solve";
    if (next.mode === "check") return "check";
    return "watch";
  }

  function showStep(step, { push = true } = {}) {
    state = getLessonState(topic);
    selectedStep = state.steps.find((item) => item.id === step.id) || step;
    destroyWatchPlayer();
    clearCheckTimer();

    const mode = routeStep(selectedStep);
    Object.entries(stageHosts).forEach(([key, host]) => {
      host.hidden = key !== mode;
    });
    document.body.dataset.lessonMode = selectedStep.mode;
    renderProgress(selectedStep.mode);
    if (push) history.pushState({}, "", urlForStep(selectedStep));

    if (mode === "watch") renderWatch(selectedStep);
    if (mode === "check") renderCheck(selectedStep);
    if (mode === "solve") renderSolve(selectedStep);
    if (mode === "done") renderDone();

    if (mode !== "watch") {
      saveLessonCurrent(topic.id, selectedStep.id).catch((error) =>
        console.warn("EXIOMATE: could not save lesson position.", error)
      );
    }
  }

  function goToStep(step) {
    if (!step) return;
    state = getLessonState(topic);
    const fresh = state.steps.find((item) => item.id === step.id) || step;
    showStep(fresh);
  }

  function nextStepAfter(step) {
    const fresh = state.steps.find((item) => item.id === step.id) || step;
    return state.steps[fresh.index + 1] || null;
  }

  function urlForStep(step) {
    if (!step) return `topic.html?topic=${encodeURIComponent(topic.id)}`;
    return `topic.html?topic=${encodeURIComponent(topic.id)}&step=${encodeURIComponent(step.id)}`;
  }

  function renderProgress(activeMode) {
    const activeIndex = activeMode === "done" ? FLOW_MODES.length : FLOW_MODES.indexOf(activeMode);
    const items = FLOW_MODES.map((mode, index) => {
      const step = state.steps.find((item) => item.mode === mode);
      if (!step) return "";
      const done = Boolean(step.done);
      const current = activeMode !== "done" && mode === activeMode;
      const open = Boolean(step.unlocked);
      const stateClass = current ? " is-current" : done ? " is-done" : open ? " is-open" : " is-locked";
      const mark = done && !current ? icon("check", 12) : String(index + 1);
      return `
        <li class="focus-step${stateClass}">
          <button class="focus-step-btn" type="button" data-focus-step="${escapeHTML(step.id)}" ${open ? "" : "disabled"} ${current ? 'aria-current="step"' : ""} aria-label="${escapeHTML(`${step.label}${done ? ", complete" : ""}`)}">
            <span class="focus-step-dot">${mark}</span>
            <span class="focus-step-label">${escapeHTML(step.label)}</span>
          </button>
        </li>`;
    }).join("");
    const completed = FLOW_MODES.reduce((sum, mode, index) => {
      const step = state.steps.find((item) => item.mode === mode);
      const done = Boolean(step?.done) || activeMode === "done" || index < activeIndex;
      return sum + (done ? 1 : 0);
    }, 0);
    progressHost.innerHTML = `<ol class="focus-steps">${items}</ol><span class="focus-progress-text">${completed} of ${FLOW_MODES.length}</span>`;
    progressHost.setAttribute("aria-label", `Lesson progress: ${completed} of ${FLOW_MODES.length} steps complete`);
  }

  function bindChrome() {
    progressHost.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target.closest("[data-focus-step]") : null;
      if (!target) return;
      const step = state.steps.find((item) => item.id === target.dataset.focusStep);
      if (!step || !step.unlocked) return;
      goToStep(step);
    });
    checkContinue.addEventListener("click", () => advanceCheck({ manual: true }));
  }

  function renderWatch(step) {
    const media = lessonWatch(topic.id);
    if (!media) {
      stageHosts.watch.innerHTML = `
        <div class="watch-empty">
          <p>This lesson has no motion clip yet.</p>
          <button class="btn btn-primary" type="button" id="watch-empty-next">Continue to check ${icon("arrow-right", 15)}</button>
        </div>`;
      $("#watch-empty-next")?.addEventListener("click", () => {
        completeStepThen(step, state.steps.find((item) => item.mode === "check"));
      });
      return;
    }

    const initialScene = initialSceneParam !== null ? initialSceneParam : Number(getParam("scene") || 0);
    initialSceneParam = null;
    watchPlayer = createWatchPlayer({
      container: stageHosts.watch,
      lesson: media,
      topic,
      initialScene: Number.isFinite(initialScene) ? initialScene : 0,
      onComplete: () => {
        const next = nextStepAfter(step);
        completeLessonStep(topic.id, step.id, next?.id || null)
          .then(() => {
            state = getLessonState(topic);
            renderProgress("watch");
          })
          .catch((error) => console.warn("EXIOMATE: could not save the watch step.", error));
      },
      onContinue: () => {
        state = getLessonState(topic);
        goToStep(state.steps.find((item) => item.mode === "check"));
      },
      onSkip: () => {
        completeStepThen(step, state.steps.find((item) => item.mode === "check"));
      },
    });
  }

  function completeStepThen(step, nextStep) {
    const next = nextStepAfter(step) || nextStep;
    return completeLessonStep(topic.id, step.id, next?.id || null)
      .catch((error) => console.warn("EXIOMATE: could not save the lesson step.", error))
      .finally(() => {
        state = getLessonState(topic);
        goToStep(next || state.steps.find((item) => item.mode === "check"));
      });
  }

  function destroyWatchPlayer() {
    watchPlayer?.destroy();
    watchPlayer = null;
    approachPlayer?.destroy();
    approachPlayer = null;
    stageHosts.watch.innerHTML = "";
    const approachHost = $("#solve-approach-host");
    if (approachHost) approachHost.innerHTML = "";
  }

  function renderCheck(step) {
    const questions = Array.isArray(checks) ? checks : [];
    checkSession = { index: 0, answers: [], locked: false, finishing: false, review: Boolean(step.done) };
    checkKicker.textContent = `${topic.title} · Check`;
    checkCard.innerHTML = "";
    checkContinue.hidden = true;

    if (!questions.length) {
      checkKicker.textContent = "Check";
      checkCard.innerHTML = `
        <div class="check-complete">
          <span class="check-complete-mark">${icon("check", 20)}</span>
          <h1>No questions for this one.</h1>
          <p>Jump straight to the problem.</p>
        </div>`;
      checkContinue.hidden = false;
      checkContinue.innerHTML = `Continue to solve ${icon("arrow-right", 15)}`;
      checkSession.finishing = false;
      return;
    }

    renderCheckQuestion();
  }

  function renderCheckQuestion() {
    const questions = checks;
    const index = checkSession.index;
    const question = questions[index];
    if (!question) {
      checkSession.finishing = false;
      checkContinue.hidden = false;
      checkContinue.innerHTML = `Continue to solve ${icon("arrow-right", 15)}`;
      renderCheckProgress();
      return;
    }

    checkSession.locked = false;
    checkCount.textContent = `Question ${index + 1} of ${questions.length}`;
    renderCheckProgress();

    const options = (question.options || [])
      .map(
        (option, optionIndex) => `
        <button class="check-option" type="button" data-option="${optionIndex}">
          <span class="check-option-key">${String.fromCharCode(65 + optionIndex)}</span>
          <span class="check-option-text">${escapeHTML(option)}</span>
          <span class="check-option-mark" aria-hidden="true"></span>
        </button>`
      )
      .join("");

    checkCard.innerHTML = `
      <div class="check-question" data-check-index="${index}">
        <h1 class="check-question-title">${escapeHTML(question.question || "Quick check")}</h1>
        <div class="check-options" role="group" aria-label="Answer options">${options}</div>
        <div class="check-feedback" id="check-feedback" hidden></div>
      </div>`;

    checkCard.querySelectorAll("[data-option]").forEach((button) => {
      button.addEventListener("click", () => answerCheck(Number(button.dataset.option)));
    });
  }

  function renderCheckProgress() {
    const total = Math.max(1, checks.length);
    const answered = Math.min(checkSession.index, total);
    checkFill.style.width = `${(answered / total) * 100}%`;
  }

  function answerCheck(optionIndex) {
    if (!checkSession || checkSession.locked) return;
    const question = checks[checkSession.index];
    if (!question) return;
    checkSession.locked = true;

    const buttons = Array.from(checkCard.querySelectorAll("[data-option]"));
    const correct = optionIndex === question.answer;
    checkSession.answers[checkSession.index] = correct;

    buttons.forEach((button, index) => {
      button.disabled = true;
      if (index === question.answer) button.classList.add("is-right");
      if (index === optionIndex && !correct) button.classList.add("is-wrong");
      if (index === optionIndex) button.classList.add("is-chosen");
    });

    const feedback = $("#check-feedback");
    if (feedback) {
      feedback.hidden = false;
      feedback.className = `check-feedback ${correct ? "is-correct" : "is-wrong"}`;
      feedback.innerHTML = `
        <span class="check-feedback-icon">${icon(correct ? "check" : "info", 16)}</span>
        <p><strong>${correct ? "Correct." : "Not quite."}</strong> ${escapeHTML(question.why || "")}</p>`;
    }

    const isLast = checkSession.index >= checks.length - 1;
    checkContinue.hidden = false;
    checkContinue.innerHTML = `${isLast ? "Continue to solve" : "Next question"} ${icon("arrow-right", 15)}`;

    clearCheckTimer();
    checkTimer = window.setTimeout(
      () => advanceCheck(),
      correct ? AUTO_ADVANCE_CORRECT : AUTO_ADVANCE_WRONG
    );
  }

  function advanceCheck({ manual = false } = {}) {
    if (!checkSession || checkSession.finishing) return;
    if (!manual && !checkSession.locked) return;
    clearCheckTimer();
    checkSession.index += 1;
    checkSession.locked = false;
    if (checkSession.index < checks.length) {
      renderCheckQuestion();
      return;
    }
    finishCheck();
  }

  async function finishCheck() {
    if (!checkSession || checkSession.finishing) return;
    checkSession.finishing = true;
    clearCheckTimer();
    const step = state.steps.find((item) => item.mode === "check");
    const practice = state.steps.find((item) => item.mode === "practice");
    if (step && !step.done) {
      try {
        await completeLessonStep(topic.id, step.id, practice?.id || null);
      } catch (error) {
        console.warn("EXIOMATE: could not save the check step.", error);
        toast("The check could not be saved yet.", "warn");
      }
    }
    state = getLessonState(topic);
    goToStep(state.steps.find((item) => item.mode === "practice") || state.doneStep);
  }

  function clearCheckTimer() {
    if (checkTimer) {
      window.clearTimeout(checkTimer);
      checkTimer = null;
    }
  }

  function renderSolve(step) {
    const problem = getProblem(step.problemId) || primaryProblem;
    const approachHost = $("#solve-approach-host");
    const fallbackShell = $("#solve-fallback-shell");
    if (!problem) {
      if (approachHost) approachHost.innerHTML = "";
      if (fallbackShell) fallbackShell.hidden = false;
      $("#solve-title").textContent = "Open the problem";
      $("#solve-copy").textContent = "This lesson's problem could not be found. Head back to the roadmap.";
      solveOpen.href = "roadmap.html";
      solveOpen.textContent = "Back to roadmap";
      return;
    }

    const approach = getApproach(problem.id, problem);
    if (approach && approachHost) {
      if (fallbackShell) fallbackShell.hidden = true;
      approachPlayer = mountApproachPlayer({ container: approachHost, approach, problem: primaryProblem, topic });
    } else {
      if (approachHost) approachHost.innerHTML = "";
      if (fallbackShell) fallbackShell.hidden = false;
      const prompt = Array.isArray(problem.prompt) ? problem.prompt[0] : String(problem.prompt || "");
      $("#solve-title").textContent = problem.title;
      $("#solve-copy").innerHTML = prompt;
    }

    $("#solve-meta").innerHTML = `
      <span class="solve-chip solve-difficulty ${problem.difficulty === "hard" ? "is-hard" : problem.difficulty === "medium" ? "is-medium" : "is-easy"}">${escapeHTML(problem.difficulty || "easy")}</span>
      <span class="solve-chip">${icon("list", 12)} ${plural(problem.tests?.length || 0, "test")}</span>
      <span class="solve-chip">${icon("clock", 12)} ${step.minutes || 10} min</span>`;
    const baseHref = lessonStepHref(topic, step);
    solveOpen.href = `${baseHref}${baseHref.includes("?") ? "&" : "?"}stage=read`;
    solveOpen.innerHTML = `I see the approach · Read problem ${icon("arrow-right", 15)}`;
  }

  function renderDone() {
    const next = nextTopic(ACTIVE_TRACK, topic.id);
    const solved = state.steps.filter((step) => step.mode === "practice" && step.done).length;
    $("#done-title").textContent = `${topic.title} is complete.`;
    $("#done-copy").textContent = "You watched it, proved the idea, and wrote working code. That is a full loop.";
    $("#done-stats").innerHTML = `
      <div class="done-stat"><b>${state.totalSteps}</b><span>steps done</span></div>
      <div class="done-stat"><b>${solved}</b><span>problems passed</span></div>
      <div class="done-stat"><b>${checks.length}</b><span>concepts checked</span></div>`;
    const nextLink = $("#done-next");
    if (next) {
      const nextState = getLessonState(next);
      const locked = isTopicLocked(ACTIVE_TRACK, next, { state: nextState });
      nextLink.href = locked ? premiumHref(next) : lessonStepHref(next, nextState.continueStep);
      nextLink.textContent = locked ? "Unlock next module" : `Next: ${next.title}`;
      nextLink.hidden = false;
    } else {
      nextLink.hidden = true;
    }
  }
}
