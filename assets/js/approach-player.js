import { isStoryVisual, mountStoryScene } from "./story-scenes.js";
import { buildWeightedCues, createSyncedNarrator, isVoiceMuted, setVoiceMuted, speakText, stopSpeech } from "./voice.js";
import { escapeHTML, icon } from "./utils.js";

const STAGE_SPANS = [
  { start: 0.0, end: 0.24 }, // Intro analogy
  { start: 0.24, end: 0.52 }, // Step 1
  { start: 0.52, end: 0.80 }, // Step 2
  { start: 0.80, end: 1.0 }, // Step 3 + code rule
];

export function mountApproachPlayer({ container, approach, durationSec = 10, holdSec = 2.2 } = {}) {
  if (!container || !approach) return null;

  const hasStory = isStoryVisual(approach.visual);
  const steps = Array.isArray(approach.steps) ? approach.steps : [];
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const SPEAK_RATE = 0.95;

  let muted = isVoiceMuted();
  let paused = false;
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

  const totalCycleSec = Math.max(5, durationSec) + holdSec;

  container.innerHTML = `
    <div class="approach-head">
      <div>
        <span class="solve-kicker">Think first · Computational approach</span>
        <h1>${escapeHTML(approach.headline || "How to approach this problem")}</h1>
      </div>
      <div class="approach-actions">
        <button class="x-watch-chip${muted ? " is-off" : ""}" type="button" data-approach-voice aria-pressed="${String(!muted)}" aria-label="${muted ? "Turn on subtle voice guide" : "Mute subtle voice guide"}">
          ${icon(muted ? "volume-off" : "volume", 13)} <span>${muted ? "Voice off" : "Voice"}</span>
        </button>
        <button class="x-watch-chip" type="button" data-approach-toggle>${icon("pause", 13)} Pause</button>
        <button class="x-watch-chip" type="button" data-approach-replay>${icon("reset", 13)} Replay</button>
      </div>
    </div>
    <p class="solve-copy" style="margin:0;color:var(--ink-soft)">${escapeHTML(approach.analogy || "")}</p>
    <div class="approach-stage">
      <div class="x-story-host" data-approach-story></div>
    </div>
    <div class="approach-steps" role="list">
      ${steps
        .map(
          (step, idx) => `
        <button class="approach-step" type="button" data-approach-step="${idx}" title="Jump to step ${idx + 1}">
          <span>${escapeHTML(step.kicker || `Step ${idx + 1}`)}</span>
          <strong>${escapeHTML(step.text || "")}</strong>
        </button>`
        )
        .join("")}
    </div>`;

  const storyHost = container.querySelector("[data-approach-story]");
  const toggleBtn = container.querySelector("[data-approach-toggle]");
  const replayBtn = container.querySelector("[data-approach-replay]");
  const voiceBtn = container.querySelector("[data-approach-voice]");
  const stepCards = Array.from(container.querySelectorAll("[data-approach-step]"));

  const storyCtrl = hasStory && storyHost ? mountStoryScene(storyHost, approach.visual) : null;

  const rawCues = [];
  const introText = approach.voiceIntro || approach.analogy || "";
  if (introText) {
    rawCues.push({ text: introText, spoken: introText, start: STAGE_SPANS[0].start, end: STAGE_SPANS[0].end });
  }
  steps.forEach((step, idx) => {
    const span = STAGE_SPANS[idx + 1] || { start: Math.min(0.8, 0.24 + idx * 0.26), end: Math.min(1, 0.50 + idx * 0.26) };
    rawCues.push({ text: step.text || "", spoken: step.voice || step.text || "", start: span.start, end: span.end });
  });
  const cues = buildWeightedCues(rawCues, SPEAK_RATE);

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
    } else {
      displayT = 0.88;
      storyCtrl?.setProgress(0.88);
    }
  }

  startGuidedRun();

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
        const stepIdx = frac < 0.22 ? -1 : frac < 0.52 ? 0 : frac < 0.80 ? 1 : 2;
        setStepHighlight(Math.min(steps.length - 1, stepIdx));
      }

      const alpha = 1 - Math.exp(-dt * 10);
      displayT += (targetT - displayT) * alpha;
      storyCtrl?.setProgress(displayT);
    }

    raf = requestAnimationFrame(tick);
  }

  raf = requestAnimationFrame(tick);

  toggleBtn?.addEventListener("click", () => {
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
    startGuidedRun();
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
      const cueTargetIdx = (introText ? 1 : 0) + idx;
      const span = STAGE_SPANS[idx + 1] || STAGE_SPANS[1];
      paused = false;
      guidedActive = false; // Stay in calm visual loop cleanly after focused step replay
      settling = false;
      toggleBtn.innerHTML = `${icon("pause", 13)} Pause`;
      silentClock = span.start * Math.max(5, durationSec);
      targetT = span.start;
      displayT = span.start;
      storyCtrl?.setProgress(span.start);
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
      void cueTargetIdx;
    });
  });

  return {
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      narrator.destroy();
      storyCtrl?.destroy?.();
      stopSpeech();
    },
  };
}
