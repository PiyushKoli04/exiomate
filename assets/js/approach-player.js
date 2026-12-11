import { isStoryVisual, mountStoryScene } from "./story-scenes.js";
import { createCodeCardController, normalizeCodeLines, renderCodeCardHtml } from "./watch-player.js";
import { alignCodeLinesToCues, buildWeightedCues, createSyncedNarrator, isVoiceMuted, setVoiceMuted, speakText, stopSpeech, warmVoiceEngine } from "./voice.js";
import { escapeHTML, icon } from "./utils.js";

function stripCodeTicks(text) {
  return String(text || "").replace(/`([^`]+)`/g, "$1");
}

function deriveWorkedCodeLines(approach, problem) {
  if (Array.isArray(approach?.codeLines) && approach.codeLines.length) {
    return normalizeCodeLines({ codeLines: approach.codeLines });
  }
  const src = String(problem?.solution || "").trim();
  const showWorked = !problem || Number(problem.level || 1) <= 13;
  if (!showWorked || !src) return [];
  const rawLines = src.split("\n").filter((l) => l.trim().length > 0);
  const steps = Array.isArray(approach?.steps) ? approach.steps : [];
  const sampleArg = problem?.tests?.[0]?.args?.[0];
  const sampleOut = problem?.tests?.[0]?.expected;
  return rawLines.map((line, idx) => {
    const trimmed = line.trim();
    let note = "";
    let vars = null;
    if (trimmed.startsWith("def ")) {
      note = "Define the function and receive inputs inside ().";
    } else if (trimmed.startsWith("return ")) {
      note = steps[2]?.text || "Send the finished answer back to the caller.";
      if (sampleOut !== undefined) vars = { answer: JSON.stringify(sampleOut) };
    } else if (trimmed.startsWith("print(")) {
      note = "Show this message right on the screen.";
      if (sampleOut !== undefined) vars = { screen: JSON.stringify(sampleOut) };
    } else if (trimmed.startsWith("for ")) {
      note = "Visit each item one at a time in a loop.";
    } else if (trimmed.startsWith("if ") || trimmed.startsWith("elif ")) {
      note = "Check a condition before running the indented lines.";
    } else if (trimmed.includes("=") && !trimmed.startsWith("#")) {
      note = steps[Math.min(idx, 1)]?.text || "Calculate and save this value in a variable.";
      if (idx === 0 && sampleArg !== undefined) vars = { input: JSON.stringify(sampleArg) };
    } else {
      note = steps[Math.min(idx, steps.length - 1)]?.text || "Run this step cleanly.";
    }
    return {
      text: line,
      at: rawLines.length === 1 ? 0.15 : Number(((idx / rawLines.length) * 0.85 + 0.06).toFixed(2)),
      note,
      vars,
    };
  });
}

export function mountApproachPlayer({ container, approach, problem = null, topic = null, durationSec = 10, holdSec = 2.2 } = {}) {
  if (!container || !approach) return null;

  const hasStory = isStoryVisual(approach.visual);
  const steps = Array.isArray(approach.steps) ? approach.steps : [];
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const SPEAK_RATE = 0.96;

  const questionText = stripCodeTicks(
    approach.question || (Array.isArray(problem?.prompt) ? problem.prompt[0] : problem?.prompt) || approach.analogy || ""
  );
  const firstEx = problem?.examples?.[0];
  const sampleIn = approach.sampleIn ?? firstEx?.input ?? "";
  const sampleOut = approach.sampleOut ?? firstEx?.output ?? "";
  const rawCodeLines = deriveWorkedCodeLines(approach, problem);

  const rawCues = [];
  const introText = approach.voiceIntro || approach.analogy || "";
  if (introText) {
    rawCues.push({
      text: introText,
      spoken: `Okay, let's think through this problem together! ${introText}`,
      pitch: 1.08,
      rate: 0.99,
      phase: "intro",
    });
  }
  steps.forEach((step, idx) => {
    rawCues.push({
      text: step.text || "",
      spoken: step.voice || step.text || "",
      pitch: idx === steps.length - 1 ? 1.06 : 1.03,
      rate: idx === steps.length - 1 ? 0.94 : SPEAK_RATE,
      phase: "step",
    });
  });
  const cues = buildWeightedCues(rawCues, SPEAK_RATE);
  const hasIntro = Boolean(introText);
  const stepOffset = hasIntro ? 1 : 0;
  const stepSpans = steps.map((_, idx) => ({
    start: cues[stepOffset + idx]?.start ?? (idx / Math.max(1, steps.length)),
    end: cues[stepOffset + idx]?.end ?? ((idx + 1) / Math.max(1, steps.length)),
  }));
  const codeLines = alignCodeLinesToCues(rawCodeLines, cues, { stepSpans });
  const hasCodeCard = codeLines.length > 0;

  let muted = isVoiceMuted();
  let paused = !reduced;
  let loaderDone = Boolean(reduced);
  let loaderTimer = null;
  let speaking = false;
  let guidedActive = true;
  let settling = false;
  let settleClock = 0;
  let silentClock = 0;
  let targetT = 0;
  let displayT = 0;
  let activeStepIndex = -1;
  let raf = null;
  let lastTs = 0;
  let destroyed = false;

  const loaderTopicTitle = topic?.title || problem?.title || approach.headline || "Topic Warm-Up";
  const loaderTip = stripCodeTicks(approach.analogy || problem?.hints?.[0]?.body || topic?.tagline || "Watch the picture and code move together before typing.");

  const totalCycleSec = Math.max(5, durationSec) + holdSec;

  const ioChipsHtml = sampleOut
    ? `<div class="approach-io-chips" aria-label="Sample input and expected answer">
        ${sampleIn ? `<span class="approach-io-pill">${escapeHTML(String(sampleIn))}</span><span class="approach-io-arrow">&rarr;</span>` : ""}
        <span class="approach-io-pill is-out">${escapeHTML(String(sampleOut))}</span>
      </div>`
    : "";

  container.innerHTML = `
    <div class="approach-head">
      <div>
        <span class="solve-kicker">Watch &amp; Understand · Question, Idea &amp; Answer</span>
        <h1>${escapeHTML(approach.headline || "How to solve this step by step")}</h1>
      </div>
      <div class="approach-actions">
        <button class="x-watch-chip${muted ? " is-off" : ""}" type="button" data-approach-voice aria-pressed="${String(!muted)}" aria-label="${muted ? "Turn on subtle voice guide" : "Mute subtle voice guide"}">
          ${icon(muted ? "volume-off" : "volume", 13)} <span>${muted ? "Voice off" : "Voice"}</span>
        </button>
        <button class="x-watch-chip" type="button" data-approach-toggle>${icon("pause", 13)} Pause</button>
        <button class="x-watch-chip" type="button" data-approach-replay>${icon("reset", 13)} Replay</button>
      </div>
    </div>
    <div class="approach-workspace${hasCodeCard ? "" : " is-single"}">
      <div class="approach-visual-col">
        <div class="approach-stage">
          ${
            loaderDone
              ? ""
              : `<div class="approach-loader" data-approach-loader role="status" aria-live="polite">
                  <div class="approach-loader-card">
                    <div class="approach-loader-top">
                      <img src="assets/images/icon-192.png" alt="" width="28" height="28" />
                      <span>Topic: ${escapeHTML(loaderTopicTitle)}</span>
                    </div>
                    <p class="approach-loader-tip"><strong>Tip:</strong> ${escapeHTML(loaderTip)}</p>
                    <div class="x-watch-loader-bar" aria-hidden="true"><i></i></div>
                    <div class="approach-loader-foot">
                      <span>Warming up teacher voice…</span>
                      <button class="x-watch-chip" type="button" data-approach-start-now>Start now ${icon("arrow-right", 12)}</button>
                    </div>
                  </div>
                </div>`
          }
          <div class="x-story-host" data-approach-story></div>
        </div>
        <div class="approach-steps" role="list">
          ${steps
            .map(
              (step, idx) => `
            <button class="approach-step" type="button" data-approach-step="${idx}" title="Jump to step ${idx + 1}">
              <span>${escapeHTML(step.kicker || `Step ${idx + 1}`)}</span>
              <strong>${escapeHTML(stripCodeTicks(step.text || ""))}</strong>
            </button>`
            )
            .join("")}
        </div>
      </div>
      <div class="approach-guide-col">
        <div class="approach-question-banner">
          <div class="approach-q-head">
            <div class="approach-q-copy">
              <span class="approach-q-label">Question to solve</span>
              <p class="approach-q-text">${escapeHTML(questionText)}</p>
            </div>
            ${ioChipsHtml}
          </div>
          ${approach.analogy ? `<p class="approach-analogy">${escapeHTML(approach.analogy)}</p>` : ""}
        </div>
        ${hasCodeCard ? `<div class="approach-code-pane" data-approach-code-host>${renderCodeCardHtml(codeLines, "Worked Answer · Step-by-step code")}</div>` : ""}
      </div>
    </div>`;

  const storyHost = container.querySelector("[data-approach-story]");
  const codeHost = container.querySelector("[data-approach-code-host]");
  const toggleBtn = container.querySelector("[data-approach-toggle]");
  const replayBtn = container.querySelector("[data-approach-replay]");
  const voiceBtn = container.querySelector("[data-approach-voice]");
  const stepCards = Array.from(container.querySelectorAll("[data-approach-step]"));

  let storyVisual = approach.visual;
  if (hasStory && storyVisual?.type === "story-screen") {
    const startAt = stepSpans[0]?.start ?? 0.2;
    const endAt = Math.min(0.92, (stepSpans[Math.max(0, steps.length - 1)]?.end ?? 0.9) - 0.04);
    storyVisual = {
      ...storyVisual,
      startAt,
      endAt: Math.max(startAt + 0.18, endAt),
      idleBadge: approach.headline || "Get ready — watch each step in order",
    };
  }
  const storyCtrl = hasStory && storyHost ? mountStoryScene(storyHost, storyVisual) : null;
  const codeCtrl = hasCodeCard && codeHost ? createCodeCardController(codeHost, codeLines) : null;

  function syncVoiceButton() {
    if (!voiceBtn) return;
    voiceBtn.classList.toggle("is-off", muted);
    voiceBtn.classList.toggle("is-speaking", speaking && !muted);
    voiceBtn.setAttribute("aria-pressed", String(!muted));
    voiceBtn.setAttribute("aria-label", muted ? "Turn on subtle voice guide" : "Mute subtle voice guide");
    voiceBtn.innerHTML = `${icon(muted ? "volume-off" : "volume", 13)} <span>${muted ? "Voice off" : "Voice"}</span>`;
  }

  function setStepHighlight(idx) {
    if (idx === activeStepIndex) return;
    activeStepIndex = idx;
    stepCards.forEach((card, i) => card.classList.toggle("is-active", i === idx));
  }

  const narrator = createSyncedNarrator({
    cues,
    muted,
    volume: 0.66,
    rate: SPEAK_RATE,
    onCueChange(cueIdx) {
      const hasIntro = Boolean(introText);
      const stepIdx = hasIntro ? cueIdx - 1 : cueIdx;
      setStepHighlight(stepIdx >= 0 ? Math.min(steps.length - 1, stepIdx) : -1);
    },
    onDone() {
      speaking = false;
      settling = true;
      settleClock = 0;
      syncVoiceButton();
    },
  });

  function startGuidedRun() {
    stopSpeech();
    guidedActive = true;
    settling = false;
    settleClock = 0;
    silentClock = 0;
    targetT = 0;
    displayT = 0;
    speaking = !muted && !reduced;
    syncVoiceButton();
    if (!reduced) {
      narrator.start(0);
      codeCtrl?.sync(0);
    } else {
      displayT = 0.88;
      storyCtrl?.setProgress(0.88);
      codeCtrl?.sync(0.88);
    }
  }

  const loaderHost = container.querySelector("[data-approach-loader]");
  const startNowBtn = container.querySelector("[data-approach-start-now]");

  function dismissLoaderAndRun() {
    if (destroyed || loaderDone) return;
    loaderDone = true;
    paused = false;
    if (loaderTimer) {
      clearTimeout(loaderTimer);
      loaderTimer = null;
    }
    if (loaderHost) {
      loaderHost.classList.add("is-leaving");
      setTimeout(() => {
        if (loaderHost) loaderHost.hidden = true;
      }, 200);
    }
    startGuidedRun();
  }

  if (loaderDone) {
    startGuidedRun();
  } else {
    storyCtrl?.setProgress(0.01);
    codeCtrl?.sync(0);
    startNowBtn?.addEventListener("click", dismissLoaderAndRun);
    Promise.all([
      warmVoiceEngine(680),
      new Promise((resolve) => {
        loaderTimer = setTimeout(resolve, 680);
      }),
    ]).then(() => dismissLoaderAndRun());
  }

  function tick(ts) {
    if (destroyed) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!paused && !reduced) {
      if (guidedActive) {
        if (settling) {
          settleClock += dt;
          targetT = 1;
          if (settleClock >= holdSec) {
            guidedActive = false;
            settling = false;
            silentClock = 0;
            displayT = 0;
            targetT = 0;
          }
        } else {
          const st = narrator.tick(dt);
          targetT = st.progress;
          speaking = st.speaking;
          syncVoiceButton();
        }
      } else {
        silentClock += dt;
        if (silentClock >= totalCycleSec) silentClock = 0;
        const frac = Math.min(1, silentClock / Math.max(5, durationSec));
        targetT = frac;
        const matchedIdx = stepSpans.findIndex((sp) => frac >= sp.start && frac < sp.end);
        const stepIdx = matchedIdx >= 0
          ? matchedIdx
          : frac >= (stepSpans[stepSpans.length - 1]?.end ?? 1)
            ? steps.length - 1
            : -1;
        setStepHighlight(Math.min(steps.length - 1, stepIdx));
      }

      const alpha = 1 - Math.exp(-dt * 10);
      displayT += (targetT - displayT) * alpha;
      storyCtrl?.setProgress(displayT);
      codeCtrl?.sync(guidedActive && !settling ? targetT : displayT);
    }

    raf = requestAnimationFrame(tick);
  }

  raf = requestAnimationFrame(tick);

  toggleBtn?.addEventListener("click", () => {
    if (!loaderDone) {
      dismissLoaderAndRun();
      return;
    }
    paused = !paused;
    toggleBtn.innerHTML = `${icon(paused ? "play" : "pause", 13)} ${paused ? "Play" : "Pause"}`;
    if (paused) {
      narrator.pause();
      speaking = false;
      syncVoiceButton();
    } else if (guidedActive && !settling) {
      narrator.resume();
    }
  });

  replayBtn?.addEventListener("click", () => {
    paused = false;
    toggleBtn.innerHTML = `${icon("pause", 13)} Pause`;
    if (!loaderDone) {
      dismissLoaderAndRun();
    } else {
      startGuidedRun();
    }
  });

  voiceBtn?.addEventListener("click", () => {
    muted = !muted;
    setVoiceMuted(muted);
    speaking = !muted && guidedActive && !paused && !settling;
    narrator.setMuted(muted);
    syncVoiceButton();
  });

  stepCards.forEach((card, idx) => {
    card.addEventListener("click", () => {
      if (!loaderDone) dismissLoaderAndRun();
      const span = stepSpans[idx] || { start: idx / Math.max(1, steps.length), end: 1 };
      const focusT = Math.min(0.95, span.start + 0.02);
      paused = false;
      guidedActive = false; // Stay in calm visual loop cleanly after focused step replay
      settling = false;
      toggleBtn.innerHTML = `${icon("pause", 13)} Pause`;
      silentClock = focusT * Math.max(5, durationSec);
      targetT = focusT;
      displayT = focusT;
      storyCtrl?.setProgress(focusT);
      codeCtrl?.sync(focusT);
      setStepHighlight(idx);
      narrator.pause();
      if (!muted) {
        speaking = true;
        syncVoiceButton();
        const line = steps[idx]?.voice || steps[idx]?.text || "";
        speakText(line, {
          volume: 0.66,
          rate: SPEAK_RATE,
          onEnd() {
            speaking = false;
            syncVoiceButton();
          },
        });
      }
    });
  });

  return {
    destroy() {
      destroyed = true;
      if (loaderTimer) clearTimeout(loaderTimer);
      if (raf) cancelAnimationFrame(raf);
      narrator.destroy();
      storyCtrl?.destroy?.();
      stopSpeech();
    },
  };
}
