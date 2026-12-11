import { escapeHTML, icon } from "./utils.js";
import { isStoryVisual, mountStoryScene } from "./story-scenes.js";
import { alignCodeLinesToCues, buildTeacherCues, createSyncedNarrator, isVoiceMuted, setVoiceMuted, stopSpeech, warmVoiceEngine } from "./voice.js";

const VISUAL_LABELS = {
  array: "Array",
  bars: "Values",
  chain: "Linked nodes",
  stack: "Stack",
  queue: "Queue",
  tree: "Tree",
  graph: "Graph",
  grid: "Table",
  bits: "Bits",
  hash: "Buckets",
  metrics: "Key facts",
  flow: "Execution",
  trace: "Live Python trace",
};

function pickTopicTip(topic, lesson, firstScene) {
  const candidates = [
    topic?.tagline,
    Array.isArray(topic?.keyPoints) ? topic.keyPoints[0] : "",
    topic?.summary,
    firstScene?.heading,
    lesson?.title,
  ];
  for (const raw of candidates) {
    const clean = String(raw || "").replace(/`([^`]+)`/g, "$1").trim();
    if (clean) return clean;
  }
  return "Watch how each visual step connects directly to the code on the right.";
}

export function createWatchPlayer({ container, lesson, topic, initialScene = 0, loaderMs = null, onComplete, onContinue, onSkip } = {}) {
  if (!container || !lesson?.scenes?.length) return null;

  const SPEAK_RATE = 0.97;
  const scenes = lesson.scenes.map((scene, idx) => {
    const caption = String(scene.caption || scene.narration || "");
    const cues = buildTeacherCues(scene, {
      sceneIndex: idx,
      totalScenes: lesson.scenes.length,
      rate: SPEAK_RATE,
    });
    const captionChunks = cues.map((c) => c.text);
    const estDuration = Math.max(7, Math.round(cues.reduce((s, c) => s + c.estSec, 0) + 0.6));
    return {
      ...scene,
      caption,
      captionChunks,
      cues,
      duration: Number(scene.duration) || estDuration,
    };
  });
  const totalDuration = scenes.reduce((sum, scene) => sum + scene.duration, 0);
  const starts = [];
  let cursor = 0;
  for (const scene of scenes) {
    starts.push(cursor);
    cursor += scene.duration;
  }

  let sceneIndex = -1;
  let frameIndex = -1;
  let storyCtrl = null;
  let narrator = null;
  let targetFrac = 0;
  let displayFrac = 0;
  let activeCaptionIdx = 0;
  let codeCtrl = null;
  let settling = false;
  let settleClock = 0;
  let elapsed = 0;
  let playing = false;
  let loaderDone = false;
  let loaderTimer = null;
  let muted = isVoiceMuted();
  let captionsOn = true;
  let completed = false;
  let raf = null;
  let lastFrame = 0;
  let destroyed = false;
  const tipText = pickTopicTip(topic, lesson, scenes[0]);
  const levelLabel = topic?.level ? `Level ${String(topic.level).padStart(2, "0")}` : "Visual lesson";

  container.innerHTML = `
    <div class="x-watch">
      <div class="x-watch-stage">
        <div class="x-watch-loader" data-watch-loader role="status" aria-live="polite">
          <div class="x-watch-loader-card">
            <div class="x-watch-loader-brand">
              <img src="assets/images/icon-192.png" alt="" width="38" height="38" />
              <span>${escapeHTML(levelLabel)} · Preparing your lesson</span>
            </div>
            <h2 class="x-watch-loader-title">${escapeHTML(topic?.title || lesson.title)}</h2>
            <div class="x-watch-loader-tip">
              <span class="x-watch-loader-tip-tag">Quick tip</span>
              <p>${escapeHTML(tipText)}</p>
            </div>
            <div class="x-watch-loader-bar" aria-hidden="true"><i></i></div>
            <div class="x-watch-loader-foot">
              <span>Warming up teacher guide &amp; animation…</span>
              <button class="x-watch-chip" type="button" data-watch-start-now>Start now ${icon("arrow-right", 12)}</button>
            </div>
          </div>
        </div>
        <div class="x-watch-bg" aria-hidden="true">
          <span class="x-watch-orb x-watch-orb-a"></span>
          <span class="x-watch-orb x-watch-orb-b"></span>
          <span class="x-watch-grid"></span>
        </div>
        <div class="x-watch-top">
          <div class="x-watch-kicker-wrap">
            <span class="x-watch-kicker">${escapeHTML(topic ? `Level ${String(topic.level).padStart(2, "0")} · ${topic.title}` : lesson.title)}</span>
            <span class="x-watch-topic-pill" data-watch-subtopic></span>
          </div>
          <div class="x-watch-top-actions">
            <button class="x-watch-chip" type="button" data-watch-captions aria-pressed="true">CC</button>
            <button class="x-watch-chip" type="button" data-watch-skip>Skip to check ${icon("arrow-right", 12)}</button>
          </div>
        </div>
        <div class="x-watch-visual" data-watch-visual aria-live="off"></div>
        <div class="x-watch-copy">
          <span class="x-watch-scene" data-watch-scene-no></span>
          <h2 class="x-watch-heading" data-watch-heading></h2>
          <div class="x-watch-captions" data-watch-caption-text aria-live="polite"></div>
        </div>
        <div class="x-watch-controls">
          <button class="x-watch-play" type="button" data-watch-play aria-label="Pause lesson">${icon("pause", 18)}</button>
          <div class="x-watch-timeline" data-watch-timeline role="group" aria-label="Lesson scenes">
            ${scenes
              .map(
                (scene, index) =>
                  `<button class="x-watch-seg" type="button" data-watch-scene="${index}" style="flex:${Math.max(
                    1,
                    scene.duration
                  )}" aria-label="Scene ${index + 1}: ${escapeHTML(scene.heading || "Lesson scene")}"><i></i></button>`
              )
              .join("")}
          </div>
          <span class="x-watch-time" data-watch-time>0:00 / ${formatTime(totalDuration)}</span>
          <button class="x-watch-play${muted ? " is-off" : ""}" type="button" data-watch-mute aria-label="${muted ? "Unmute narration" : "Mute narration"}">${icon(muted ? "volume-off" : "volume", 17)}</button>
        </div>
      </div>
      <div class="x-watch-foot">
        <button class="x-watch-skip-link" type="button" data-watch-skip>I already know this</button>
        <button class="btn btn-primary x-watch-continue" type="button" data-watch-continue disabled>
          Continue ${icon("arrow-right", 16)}
        </button>
      </div>
    </div>`;

  const els = {
    stage: container.querySelector(".x-watch-stage"),
    subtopic: container.querySelector("[data-watch-subtopic]"),
    visual: container.querySelector("[data-watch-visual]"),
    sceneNo: container.querySelector("[data-watch-scene-no]"),
    heading: container.querySelector("[data-watch-heading]"),
    captions: container.querySelector("[data-watch-caption-text]"),
    timeline: container.querySelector("[data-watch-timeline]"),
    time: container.querySelector("[data-watch-time]"),
    play: container.querySelector("[data-watch-play]"),
    mute: container.querySelector("[data-watch-mute]"),
    continue: container.querySelector("[data-watch-continue]"),
    captionToggle: container.querySelector("[data-watch-captions]"),
    loader: container.querySelector("[data-watch-loader]"),
  };

  const segments = Array.from(container.querySelectorAll(".x-watch-seg"));

  const clampedStart = Number.isFinite(Number(initialScene))
    ? Math.max(0, Math.min(scenes.length - 1, Math.trunc(Number(initialScene))))
    : 0;
  elapsed = starts[clampedStart] || 0;
  renderScene(clampedStart, { speak: false });
  requestAnimationFrame(loop);

  function launchLesson() {
    if (destroyed || loaderDone) return;
    loaderDone = true;
    if (loaderTimer) {
      clearTimeout(loaderTimer);
      loaderTimer = null;
    }
    if (els.loader) {
      els.loader.classList.add("is-leaving");
      setTimeout(() => {
        if (els.loader) els.loader.hidden = true;
      }, 210);
    }
    if (!completed) {
      playing = true;
      setPlayIcon();
      narrator?.start?.(0);
    }
  }

  const reducedPref = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const resolvedLoaderMs = typeof loaderMs === "number" && Number.isFinite(loaderMs)
    ? Math.max(0, loaderMs)
    : clampedStart > 0
      ? 400
      : reducedPref
        ? 950
        : 1250;

  if (resolvedLoaderMs === 0) {
    launchLesson();
  } else {
    requestAnimationFrame(() => {
      if (destroyed || loaderDone) return;
      Promise.all([
        warmVoiceEngine(resolvedLoaderMs),
        new Promise((resolve) => {
          loaderTimer = setTimeout(resolve, resolvedLoaderMs);
        }),
      ]).then(() => launchLesson());
    });
  }

  container.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    if (target.closest("[data-watch-start-now]")) {
      launchLesson();
      return;
    }
    if (target.closest("[data-watch-play]")) {
      if (!loaderDone) launchLesson();
      else togglePlay();
      return;
    }
    if (target.closest("[data-watch-mute]")) {
      toggleMute();
      return;
    }
    if (target.closest("[data-watch-captions]")) {
      toggleCaptions();
      return;
    }
    if (target.closest("[data-watch-continue]")) {
      if (!completed) return;
      onContinue?.();
      return;
    }
    const skip = target.closest("[data-watch-skip]");
    if (skip) {
      onSkip?.();
      return;
    }
    const seg = target.closest("[data-watch-scene]");
    if (seg) {
      seekToScene(Number(seg.dataset.watchScene));
    }
  });

  document.addEventListener("keydown", handleKeydown);

  function handleKeydown(event) {
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    const active = document.activeElement;
    if (active && active !== document.body && active.closest("input, textarea, select, [contenteditable='true']")) return;
    if (event.code === "Space") {
      event.preventDefault();
      togglePlay();
    }
  }

  function loop(timestamp) {
    if (destroyed) return;
    if (!lastFrame) lastFrame = timestamp;
    const delta = Math.min(0.05, (timestamp - lastFrame) / 1000);
    lastFrame = timestamp;
    if (playing && !completed) {
      if (settling) {
        settleClock += delta;
        targetFrac = 1;
        displayFrac += (1 - displayFrac) * (1 - Math.exp(-delta * 10));
        if (settleClock >= 0.45) {
          settling = false;
          if (sceneIndex >= scenes.length - 1) {
            finish();
          } else {
            renderScene(sceneIndex + 1, { speak: true });
          }
        }
      } else if (narrator) {
        const st = narrator.tick(delta);
        targetFrac = st.progress;
        const alpha = 1 - Math.exp(-delta * 11);
        displayFrac += (targetFrac - displayFrac) * alpha;
      }
      const curScene = scenes[sceneIndex];
      if (curScene) {
        elapsed = Math.min(totalDuration, starts[sceneIndex] + displayFrac * curScene.duration);
      }
    }
    paint();
    raf = requestAnimationFrame(loop);
  }

  function highlightCaption(idx) {
    activeCaptionIdx = idx;
    if (!els.captions || els.captions.hidden) return;
    const captionEls = els.captions.querySelectorAll(".x-watch-caption");
    captionEls.forEach((node, nodeIndex) => {
      node.classList.toggle("is-current", nodeIndex === idx);
      node.classList.toggle("is-said", nodeIndex < idx);
    });
  }

  function renderScene(index, { speak = false } = {}) {
    if (index === sceneIndex && !completed) return;
    sceneIndex = index;
    frameIndex = -1;
    codeCtrl = null;
    settling = false;
    settleClock = 0;
    targetFrac = 0;
    displayFrac = 0;
    activeCaptionIdx = 0;
    narrator?.destroy?.();
    narrator = null;
    storyCtrl?.destroy?.();
    storyCtrl = null;
    const scene = scenes[index];
    if (!scene) return;
    const subtopicLabel = scene.subtopic || topic?.title || scene.heading || lesson.title;
    if (els.subtopic) {
      els.subtopic.textContent = `Learning: ${subtopicLabel}`;
      els.subtopic.hidden = !subtopicLabel;
    }
    els.sceneNo.textContent = `${String(index + 1).padStart(2, "0")} / ${String(scenes.length).padStart(2, "0")}`;
    els.heading.textContent = scene.heading || lesson.title;
    renderCaptions(scene);
    const codeLines = alignCodeLinesToCues(normalizeCodeLines(scene), scene.cues);
    const hasCode = codeLines.length > 0;
    const animHtml = isStoryVisual(scene.visual)
      ? `<div class="x-visual x-visual-story"><div class="x-story-host" data-story-host></div></div>`
      : renderVisualHtmlForFrame(scene, 0);
    els.visual.innerHTML = hasCode
      ? `<div class="x-watch-split">
          <div class="x-watch-anim-pane" data-watch-anim>${animHtml}</div>
          ${renderCodeCardHtml(codeLines, subtopicLabel)}
        </div>`
      : `<div class="x-watch-single" data-watch-anim>${animHtml}</div>`;

    if (hasCode) {
      codeCtrl = createCodeCardController(els.visual, codeLines);
    }
    scene._codeLines = codeLines;

    if (isStoryVisual(scene.visual)) {
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      const tInit = reduced ? 0.88 : 0.01;
      const host = els.visual.querySelector("[data-story-host]");
      let storyVisual = scene.visual;
      if (storyVisual.type === "story-screen") {
        const firstCodeCue = (scene.cues || []).find((c) => typeof c.codeLineIdx === "number");
        const startAt = firstCodeCue ? Math.min(0.45, Math.max(0.06, firstCodeCue.start)) : 0.06;
        storyVisual = {
          ...storyVisual,
          startAt,
          idleBadge: storyVisual.idleBadge || scene.heading || "Watch Python run top to bottom",
        };
      }
      storyCtrl = mountStoryScene(host, storyVisual);
      storyCtrl?.setProgress(tInit);
    } else {
      frameIndex = 0;
    }
    els.visual.dataset.visualType = scene.visual?.type || "metrics";
    segments.forEach((seg, segIndex) => {
      seg.classList.toggle("is-active", segIndex === index);
      seg.classList.toggle("is-past", segIndex < index);
    });

    narrator = createSyncedNarrator({
      cues: scene.cues,
      muted,
      volume: 0.86,
      rate: SPEAK_RATE,
      onCueChange: (ci) => highlightCaption(ci),
      onDone: () => {
        if (destroyed || !playing || completed) return;
        settling = true;
        settleClock = 0;
      },
    });
    if (speak) {
      narrator.start(0);
    }
  }

  function renderVisualHtmlForFrame(scene, nextFrame) {
    const frames = Array.isArray(scene.visual?.frames) ? scene.visual.frames : null;
    if (frames && frames.length) {
      const clamped = Math.min(frames.length - 1, Math.max(0, nextFrame));
      frameIndex = clamped;
      return renderVisual({ ...scene.visual, _frame: frames[clamped], _frameIndex: clamped, _frameTotal: frames.length });
    }
    frameIndex = 0;
    return renderVisual(scene.visual);
  }

  function renderVisualForFrame(scene, nextFrame) {
    if (!scene) return;
    const animHost = els.visual.querySelector("[data-watch-anim]") || els.visual;
    const frames = Array.isArray(scene.visual?.frames) ? scene.visual.frames : null;
    if (frames && frames.length) {
      const clamped = Math.min(frames.length - 1, Math.max(0, nextFrame));
      if (clamped === frameIndex) return;
      frameIndex = clamped;
      animHost.innerHTML = renderVisual({ ...scene.visual, _frame: frames[clamped], _frameIndex: clamped, _frameTotal: frames.length });
      return;
    }
    if (frameIndex !== 0) {
      frameIndex = 0;
      animHost.innerHTML = renderVisual(scene.visual);
    }
  }

  function syncCodeSnapshot(_scene, fraction, activeCue = null) {
    codeCtrl?.sync(fraction, activeCue);
  }

  function renderCaptions(scene) {
    const chunks = scene.captionChunks || splitNarrationPhrases(scene.caption);
    els.captions.innerHTML = chunks
      .map((chunk, index) => `<span class="x-watch-caption${index === 0 ? " is-current" : ""}" style="--i:${index}">${escapeHTML(chunk)}</span>`)
      .join("");
    els.captions.hidden = !captionsOn;
  }

  function paint() {
    const index = Math.max(0, sceneIndex);
    const scene = scenes[index];
    const fraction = Math.min(1, Math.max(0, displayFrac));
    const codeFraction = Math.min(1, Math.max(0, playing && !settling ? targetFrac : fraction));
    const activeCue = playing && !settling ? narrator?.currentCue || null : null;
    if (isStoryVisual(scene?.visual)) {
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      const targetT = reduced ? 0.88 : fraction;
      storyCtrl?.setProgress(targetT);
    } else {
      const frames = Array.isArray(scene?.visual?.frames) ? scene.visual.frames : null;
      if (frames && frames.length) {
        const nextFrame = Math.min(frames.length - 1, Math.floor(fraction * frames.length));
        if (nextFrame !== frameIndex) renderVisualForFrame(scene, nextFrame);
      }
    }
    syncCodeSnapshot(scene, codeFraction, activeCue);
    segments.forEach((seg, segIndex) => {
      const fill = seg.querySelector("i");
      if (!fill) return;
      let amount = 0;
      if (completed || segIndex < index) amount = 1;
      else if (segIndex === index) amount = fraction;
      fill.style.width = `${amount * 100}%`;
    });
    els.time.textContent = `${formatTime(elapsed)} / ${formatTime(totalDuration)}`;
  }

  function togglePlay() {
    if (destroyed) return;
    if (completed) {
      reset();
      play();
      return;
    }
    if (playing) pause();
    else play();
  }

  function play() {
    if (destroyed || completed) return;
    playing = true;
    els.play.innerHTML = icon("pause", 18);
    els.play.setAttribute("aria-label", "Pause lesson");
    narrator?.resume();
  }

  function pause() {
    playing = false;
    els.play.innerHTML = icon("play", 18);
    els.play.setAttribute("aria-label", "Play lesson");
    narrator?.pause();
  }

  function reset() {
    elapsed = 0;
    completed = false;
    sceneIndex = -1;
    renderScene(0, { speak: false });
    els.continue.disabled = true;
    els.stage.classList.remove("is-complete");
    setPlayIcon();
  }

  function finish() {
    completed = true;
    playing = false;
    displayFrac = 1;
    elapsed = totalDuration;
    narrator?.destroy?.();
    narrator = null;
    stopSpeech();
    els.stage.classList.add("is-complete");
    els.play.innerHTML = icon("reset", 18);
    els.play.setAttribute("aria-label", "Replay lesson");
    els.continue.disabled = false;
    els.continue.classList.add("is-ready");
    paint();
    onComplete?.();
  }

  function seekToScene(index) {
    if (!Number.isInteger(index) || index < 0 || index >= scenes.length) return;
    const wasComplete = completed;
    completed = false;
    elapsed = starts[index];
    sceneIndex = -1;
    els.continue.disabled = true;
    els.stage.classList.remove("is-complete");
    if (wasComplete) {
      playing = true;
      setPlayIcon();
    }
    renderScene(index, { speak: playing });
    paint();
  }

  function setPlayIcon() {
    els.play.innerHTML = icon(playing ? "pause" : "play", 18);
    els.play.setAttribute("aria-label", playing ? "Pause lesson" : "Play lesson");
  }

  function toggleMute() {
    muted = !muted;
    setVoiceMuted(muted);
    els.mute.innerHTML = icon(muted ? "volume-off" : "volume", 17);
    els.mute.setAttribute("aria-label", muted ? "Unmute narration" : "Mute narration");
    els.mute.classList.toggle("is-off", muted);
    narrator?.setMuted(muted);
  }

  function toggleCaptions() {
    captionsOn = !captionsOn;
    els.captions.hidden = !captionsOn;
    els.captionToggle.setAttribute("aria-pressed", String(captionsOn));
    els.captionToggle.classList.toggle("is-off", !captionsOn);
    if (captionsOn) highlightCaption(activeCaptionIdx);
  }

  paint();

  return {
    destroy() {
      destroyed = true;
      if (loaderTimer) clearTimeout(loaderTimer);
      if (raf) cancelAnimationFrame(raf);
      narrator?.destroy?.();
      storyCtrl?.destroy?.();
      stopSpeech();
      document.removeEventListener("keydown", handleKeydown);
    },
    pause,
    play,
    seekTo(idx) {
      if (!loaderDone) launchLesson();
      const targetIdx = Math.max(0, Math.min(scenes.length - 1, Math.trunc(Number(idx) || 0)));
      seekToScene(targetIdx);
      if (!playing) play();
    },
    get completed() {
      return completed;
    },
  };
}

function formatTime(seconds) {
  const value = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(value / 60);
  const rest = value % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function normalizeCodeLines(scene) {
  if (!scene) return [];
  const raw = Array.isArray(scene.codeLines) && scene.codeLines.length
    ? scene.codeLines
    : scene.visual?.code
      ? String(scene.visual.code).split("\n")
      : Array.isArray(scene.visual?.steps)
        ? scene.visual.steps
        : [];
  if (!raw.length) return [];
  const total = raw.length;
  return raw.map((entry, idx) => {
    if (typeof entry === "string") {
      return {
        text: entry,
        at: total === 1 ? 0 : idx / total,
        note: "",
        vars: null,
      };
    }
    return {
      text: String(entry.text ?? entry.code ?? ""),
      at: typeof entry.at === "number" ? entry.at : (total === 1 ? 0 : idx / total),
      note: entry.note ? String(entry.note) : "",
      vars: entry.vars || null,
    };
  });
}

export function renderCodeCardHtml(codeLines, subtopicLabel) {
  return `
    <div class="x-watch-codecard" aria-label="Live code execution snapshot">
      <div class="x-code-head">
        <span class="x-code-title">${escapeHTML(subtopicLabel || "How it works in code")}</span>
        <span class="x-code-badge" data-code-status>Running line 1/${codeLines.length}</span>
      </div>
      <div class="x-code-lines">
        ${codeLines
          .map(
            (line, idx) => `
          <div class="x-code-line${idx === 0 ? " is-running" : ""}" data-code-line="${idx}">
            <span class="x-code-ln">${idx + 1}</span>
            <span class="x-code-arrow" aria-hidden="true">&#9654;</span>
            <code>${escapeHTML(line.text)}</code>
          </div>`
          )
          .join("")}
      </div>
      <div class="x-code-foot" data-code-foot${codeLines[0]?.note || codeLines[0]?.vars ? "" : " hidden"}>
        <span class="x-code-note" data-code-note${codeLines[0]?.note ? "" : " hidden"}>${escapeHTML(codeLines[0]?.note || "")}</span>
        <span class="x-code-vars" data-code-vars>${
          codeLines[0]?.vars
            ? Object.entries(codeLines[0].vars)
                .map(([k, v]) => `<span class="x-code-var"><b>${escapeHTML(k)}</b><i>=</i><span>${escapeHTML(String(v))}</span></span>`)
                .join("")
            : ""
        }</span>
      </div>
    </div>`;
}

export function createCodeCardController(host, codeLines) {
  if (!host || !codeLines?.length) return null;
  const codeRowEls = Array.from(host.querySelectorAll("[data-code-line]"));
  const codeStatusEl = host.querySelector("[data-code-status]");
  const codeFootEl = host.querySelector("[data-code-foot]");
  const codeNoteEl = host.querySelector("[data-code-note]");
  const codeVarsEl = host.querySelector("[data-code-vars]");
  if (!codeRowEls.length) return null;
  let activeIdx = -1;

  return {
    sync(fraction, activeCue = null) {
      let nextIdx = 0;
      if (activeCue && typeof activeCue.codeLineIdx === "number" && activeCue.codeLineIdx >= 0 && activeCue.codeLineIdx < codeLines.length) {
        nextIdx = activeCue.codeLineIdx;
      } else {
        for (let i = 0; i < codeLines.length; i += 1) {
          if (fraction + 0.005 >= codeLines[i].at) nextIdx = i;
        }
      }
      if (nextIdx === activeIdx) return;
      activeIdx = nextIdx;
      codeRowEls.forEach((row, idx) => {
        row.classList.toggle("is-running", idx === nextIdx);
        row.classList.toggle("is-ran", idx < nextIdx);
      });
      const active = codeLines[nextIdx];
      if (codeStatusEl) {
        codeStatusEl.textContent = `Running line ${nextIdx + 1}/${codeLines.length}`;
      }
      if (codeFootEl && codeNoteEl && codeVarsEl) {
        const hasNote = Boolean(active?.note);
        const varEntries = active?.vars
          ? (Array.isArray(active.vars) ? active.vars : Object.entries(active.vars))
          : [];
        codeFootEl.hidden = !hasNote && !varEntries.length;
        codeNoteEl.textContent = active?.note || "";
        codeNoteEl.hidden = !hasNote;
        codeVarsEl.innerHTML = varEntries
          .map(([k, v]) => `<span class="x-code-var"><b>${escapeHTML(k)}</b><i>=</i><span>${escapeHTML(String(v))}</span></span>`)
          .join("");
        codeVarsEl.hidden = !varEntries.length;
      }
    },
  };
}

function renderVisual(visual) {
  const type = visual?.type || "metrics";
  const renderer = VISUAL_RENDERERS[type] || renderMetrics;
  const label = VISUAL_LABELS[type] || "Lesson";
  return `<div class="x-visual x-visual-${escapeHTML(type)}" aria-label="${escapeHTML(label)}"><div class="x-visual-inner">${renderer(
    visual || {}
  )}</div></div>`;
}

function renderFlow(visual) {
  const steps = Array.isArray(visual.steps) ? visual.steps : [];
  const active = Number(visual.active) || 0;
  const vars = Array.isArray(visual.vars) ? visual.vars : [];
  return `
    <div class="x-flow">
      <div class="x-flow-code">
        ${steps
          .map(
            (step, index) => `
          <div class="x-flow-line${index === active ? " is-active" : ""}${index < active ? " is-past" : ""}" style="--i:${index}">
            <span class="x-flow-num">${index + 1}</span>
            <code>${escapeHTML(step)}</code>
            ${index === active ? '<span class="x-flow-caret" aria-hidden="true"></span>' : ""}
          </div>`
          )
          .join("")}
      </div>
      ${
        vars.length
          ? `<div class="x-flow-vars">
              <span class="x-visual-label">State</span>
              ${vars
                .map(
                  (row) => `<div class="x-var" style="--i:${vars.indexOf(row)}">
                    <span>${escapeHTML(row.name)}</span>
                    <b>${escapeHTML(row.value)}</b>
                  </div>`
                )
                .join("")}
            </div>`
          : ""
      }
    </div>`;
}

function renderArray(visual) {
  const values = Array.isArray(visual.values) ? visual.values : [];
  const active = new Set(asArray(visual.active).map(String));
  const pointers = visual.pointers && typeof visual.pointers === "object" ? visual.pointers : {};
  const pointerEntries = Object.entries(pointers).filter(([, index]) => Number.isInteger(Number(index)));
  return `
    <div class="x-array">
      <div class="x-array-row">
        ${values
          .map((value, index) => {
            const labels = pointerEntries
              .filter(([, target]) => Number(target) === index)
              .map(([name]) => `<span class="x-array-pointer">${escapeHTML(name)}</span>`)
              .join("");
            return `
              <div class="x-array-slot" style="--i:${index}">
                <span class="x-array-pointers">${labels}</span>
                <span class="x-array-cell${active.has(String(index)) ? " is-active" : ""}">${escapeHTML(value)}</span>
                <span class="x-array-index">${index}</span>
              </div>`;
          })
          .join("")}
      </div>
    </div>`;
}

function renderBars(visual) {
  const values = Array.isArray(visual.values) ? visual.values : [];
  const active = new Set(asArray(visual.active).map(String));
  const sorted = new Set(asArray(visual.sorted).map(String));
  const max = Math.max(1, ...values.map((value) => Number(value) || 0));
  return `
    <div class="x-bars">
      ${values
        .map((value, index) => {
          const height = Math.max(8, Math.round(((Number(value) || 0) / max) * 100));
          const classes = ["x-bar"];
          if (active.has(String(index))) classes.push("is-active");
          if (sorted.has(String(index))) classes.push("is-sorted");
          return `
            <div class="${classes.join(" ")}" style="--i:${index};--h:${height}%">
              <span class="x-bar-value">${escapeHTML(value)}</span>
              <i class="x-bar-fill"></i>
              <span class="x-bar-index">${index}</span>
            </div>`;
        })
        .join("")}
    </div>`;
}

function renderChain(visual) {
  const values = Array.isArray(visual.values) ? visual.values : [];
  const active = new Set(asArray(visual.active).map(String));
  return `
    <div class="x-chain">
      ${values
        .map(
          (value, index) => `
        <div class="x-chain-node${active.has(String(index)) ? " is-active" : ""}" style="--i:${index}">
          <span>${escapeHTML(value)}</span>
          <small>node ${index}</small>
        </div>
        ${index < values.length - 1 ? '<span class="x-chain-link" aria-hidden="true">→</span>' : '<span class="x-chain-null">∅</span>'}
      `
        )
        .join("")}
    </div>`;
}

function renderStack(visual) {
  const values = Array.isArray(visual.values) ? visual.values : [];
  const active = new Set(asArray(visual.active).map(String));
  return `
    <div class="x-stack-wrap">
      <div class="x-stack">
        ${values
          .map(
            (value, index) => `
          <div class="x-stack-item${active.has(String(index)) ? " is-active" : ""}" style="--i:${index}">
            <span>${escapeHTML(value)}</span>
            ${index === values.length - 1 ? '<em>top</em>' : ""}
          </div>`
          )
          .join("")}
      </div>
      <span class="x-stack-base">bottom</span>
    </div>`;
}

function renderQueue(visual) {
  const values = Array.isArray(visual.values) ? visual.values : [];
  const active = new Set(asArray(visual.active).map(String));
  return `
    <div class="x-queue-wrap">
      <span class="x-queue-side">front</span>
      <div class="x-queue">
        ${values
          .map(
            (value, index) => `
          <div class="x-queue-item${active.has(String(index)) ? " is-active" : ""}" style="--i:${index}">
            ${escapeHTML(value)}
          </div>`
          )
          .join("")}
      </div>
      <span class="x-queue-side">back</span>
    </div>`;
}

function renderTree(visual) {
  const values = Array.isArray(visual.values) ? visual.values : [];
  const active = new Set(asArray(visual.active).map(String));
  const visited = new Set(asArray(visual.visited).map(String));
  const positions = treePositions(values.length);
  const edges = [];
  values.forEach((value, index) => {
    if (value === null || value === undefined) return;
    const left = index * 2 + 1;
    const right = index * 2 + 2;
    for (const child of [left, right]) {
      if (child < values.length && values[child] !== null && values[child] !== undefined) {
        edges.push(
          `<line class="x-tree-edge${visited.has(String(child)) ? " is-visited" : ""}" x1="${positions[index].x}" y1="${
            positions[index].y
          }" x2="${positions[child].x}" y2="${positions[child].y}" />`
        );
      }
    }
  });
  const nodes = values
    .map((value, index) => {
      if (value === null || value === undefined) return "";
      const classes = ["x-tree-node"];
      if (active.has(String(index))) classes.push("is-active");
      if (visited.has(String(index))) classes.push("is-visited");
      return `
        <g class="${classes.join(" ")}" style="--i:${index}">
          <circle cx="${positions[index].x}" cy="${positions[index].y}" r="34"></circle>
          <text x="${positions[index].x}" y="${positions[index].y + 6}" text-anchor="middle">${escapeHTML(value)}</text>
        </g>`;
    })
    .join("");
  return `<svg class="x-tree" viewBox="0 0 1000 440" role="img" aria-label="Tree diagram">${edges.join("")}${nodes}</svg>`;
}

function treePositions(count) {
  const positions = [];
  const width = 1000;
  const levels = [];
  for (let index = 0; index < count; index += 1) {
    const level = Math.floor(Math.log2(index + 1));
    levels[level] = levels[level] || [];
    levels[level].push(index);
  }
  levels.forEach((items, level) => {
    const y = 70 + level * 130;
    items.forEach((index, itemIndex) => {
      const x = (width * (itemIndex + 1)) / (items.length + 1);
      positions[index] = { x, y };
    });
  });
  return positions;
}

function renderGraph(visual) {
  const nodes = Array.isArray(visual.nodes) ? visual.nodes : [];
  const edges = Array.isArray(visual.edges) ? visual.edges : [];
  const active = new Set(asArray(visual.active).map(String));
  const visited = new Set(asArray(visual.visited).map(String));
  const positions = graphPositions(nodes.length);
  const indexOf = new Map(nodes.map((node, index) => [String(node), index]));
  const edgeMarkup = edges
    .map(([from, to]) => {
      const a = positions[indexOf.get(String(from))];
      const b = positions[indexOf.get(String(to))];
      if (!a || !b) return "";
      return `<line class="x-graph-edge" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" />`;
    })
    .join("");
  const nodeMarkup = nodes
    .map((node, index) => {
      const position = positions[index];
      const classes = ["x-graph-node"];
      if (active.has(String(index))) classes.push("is-active");
      if (visited.has(String(index))) classes.push("is-visited");
      return `
        <g class="${classes.join(" ")}" style="--i:${index}">
          <circle cx="${position.x}" cy="${position.y}" r="40"></circle>
          <text x="${position.x}" y="${position.y + 7}" text-anchor="middle">${escapeHTML(node)}</text>
        </g>`;
    })
    .join("");
  return `<svg class="x-graph" viewBox="0 0 1000 440" role="img" aria-label="Graph diagram">${edgeMarkup}${nodeMarkup}</svg>`;
}

function graphPositions(count) {
  const positions = [];
  const cx = 500;
  const cy = 220;
  const radius = Math.min(170, 60 + count * 24);
  for (let index = 0; index < count; index += 1) {
    const angle = (Math.PI * 2 * index) / Math.max(1, count) - Math.PI / 2;
    positions.push({ x: cx + Math.cos(angle) * radius * 1.6, y: cy + Math.sin(angle) * radius });
  }
  return positions;
}

function renderGrid(visual) {
  const rows = Array.isArray(visual.rows) ? visual.rows : [];
  const [activeRow, activeCol] = asArray(visual.active);
  const cols = Math.max(1, ...rows.map((row) => (Array.isArray(row) ? row.length : 0)));
  return `
    <div class="x-grid" style="--cols:${cols}">
      ${rows
        .map((row, rowIndex) =>
          (Array.isArray(row) ? row : [])
            .map((value, colIndex) => {
              const isActive = Number(activeRow) === rowIndex && Number(activeCol) === colIndex;
              return `<span class="x-grid-cell${isActive ? " is-active" : ""}" style="--i:${
                rowIndex * cols + colIndex
              }">${escapeHTML(value)}</span>`;
            })
            .join("")
        )
        .join("")}
    </div>`;
}

function renderBits(visual) {
  const value = String(visual.value || "");
  const active = new Set(asArray(visual.active).map(String));
  return `
    <div class="x-bits">
      ${value
        .split("")
        .map(
          (bit, index) => `
        <span class="x-bit${active.has(String(index)) ? " is-active" : ""}" style="--i:${index}">${escapeHTML(bit)}</span>`
        )
        .join("")}
    </div>`;
}

function renderHash(visual) {
  const items = Array.isArray(visual.items) ? visual.items : [];
  const active = Number(visual.active);
  return `
    <div class="x-hash">
      ${items
        .map(
          (bucket, index) => `
        <div class="x-bucket${index === active ? " is-active" : ""}" style="--i:${index}">
          <span class="x-bucket-label">bucket ${index}</span>
          <div class="x-bucket-items">
            ${(Array.isArray(bucket) ? bucket : [])
              .map((item) => `<span class="x-bucket-item">${escapeHTML(item)}</span>`)
              .join("")}
          </div>
        </div>`
        )
        .join("")}
    </div>`;
}

function renderMetrics(visual) {
  const items = Array.isArray(visual.items) ? visual.items : [];
  return `
    <div class="x-metrics">
      ${items
        .map(
          (item, index) => `
        <div class="x-metric" style="--i:${index}">
          <span class="x-metric-label">${escapeHTML(item.label || "")}</span>
          <b class="x-metric-value">${escapeHTML(item.value || "")}</b>
          <span class="x-metric-note">${escapeHTML(item.note || "")}</span>
        </div>`
        )
        .join("")}
    </div>`;
}

function renderTrace(visual) {
  const lines = Array.isArray(visual.lines) ? visual.lines : [];
  const frame = visual._frame || (Array.isArray(visual.frames) ? visual.frames[0] : {}) || {};
  const active = Number.isInteger(frame.active) ? frame.active : 0;
  const vars = Array.isArray(frame.vars) ? frame.vars : [];
  const output = frame.output ? String(frame.output) : "";
  const note = frame.note ? String(frame.note) : "";
  const total = Number(visual._frameTotal) || (Array.isArray(visual.frames) ? visual.frames.length : 1);
  const current = (Number(visual._frameIndex) || 0) + 1;

  return `
    <div class="x-trace">
      <div class="x-trace-code">
        <div class="x-trace-head">
          <span class="x-visual-label">Python</span>
          <span class="x-trace-step">Step ${current} of ${total}</span>
        </div>
        ${lines
          .map(
            (line, index) => `
          <div class="x-flow-line${index === active ? " is-active" : ""}${index < active ? " is-past" : ""}" style="--i:${index}">
            <span class="x-flow-num">${index + 1}</span>
            <code>${escapeHTML(line)}</code>
            ${index === active ? '<span class="x-flow-caret" aria-hidden="true"></span>' : ""}
          </div>`
          )
          .join("")}
        ${note ? `<div class="x-trace-note">${escapeHTML(note)}</div>` : ""}
      </div>
      <div class="x-trace-side">
        <div class="x-trace-panel">
          <span class="x-visual-label">Memory</span>
          <div class="x-flow-vars">
            ${
              vars.length
                ? vars
                    .map(
                      (row, idx) => `<div class="x-var${row.changed ? " is-changed" : ""}" style="--i:${idx}">
                        <span>${escapeHTML(row.name)}</span>
                        <b>${escapeHTML(row.value)}</b>
                      </div>`
                    )
                    .join("")
                : `<div class="x-trace-empty">No variables yet</div>`
            }
          </div>
        </div>
        ${
          output
            ? `<div class="x-trace-panel x-trace-out">
                <span class="x-visual-label">Output</span>
                <code>${escapeHTML(output)}</code>
              </div>`
            : ""
        }
      </div>
    </div>`;
}

const VISUAL_RENDERERS = {
  trace: renderTrace,
  flow: renderFlow,
  array: renderArray,
  bars: renderBars,
  chain: renderChain,
  stack: renderStack,
  queue: renderQueue,
  tree: renderTree,
  graph: renderGraph,
  grid: renderGrid,
  bits: renderBits,
  hash: renderHash,
  metrics: renderMetrics,
};

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value === undefined || value === null) return [];
  return [value];
}
