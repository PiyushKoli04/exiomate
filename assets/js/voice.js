const VOICE_STORAGE_KEY = "algoverse:voice-muted";

let cachedVoice = null;
let voicesHooked = false;
let warmPromise = null;

const MALE_VOICE_RE =
  /(\bDavid\b|\bMark\b|\bGuy\b|\bAndrew\b|\bGeorge\b|\bDaniel\b|\bChristopher\b|\bEric\b|\bBrian\b|\bRyan\b|\bRoger\b|\bSteffan\b|\bAlex\b|\bFred\b|\bTom\b|\bOliver\b|\bJames\b|\bPaul\b|\bRichard\b|\bSean\b|\bWilliam\b|\bMitchell\b|\bConnor\b|\bLiam\b|\bThomas\b|\bWayne\b|\bPrabhat\b|\bRavi\b|\bRishi\b|\bAlbert\b|\bBruce\b|\bRalph\b|\bJunior\b|\bArthur\b|\bMartin\b|\bAaron\b|\bMale\b|\bMan\b)/i;

const FEMALE_VOICE_RANKED = [
  /Microsoft (Aria|Jenny|Ava|Michelle|Ana|Sonia|Libby|Natasha|Neerja|Clara|Molly|Zira).*Natural/i,
  /Google UK English Female/i,
  /Google US English/i,
  /Microsoft (Zira|Hazel|Susan|Catherine|Heera)/i,
  /(Aria|Jenny|Ava|Samantha|Victoria|Karen|Serena|Tessa|Moira|Veena|Kate|Female)/i,
];

export function selectCalmFemaleVoice(voices = []) {
  if (!Array.isArray(voices) || !voices.length) return null;
  const eligible = voices.filter((v) => /en/i.test(v.lang || "") && !MALE_VOICE_RE.test(`${v.name || ""} ${v.voiceURI || ""}`));
  if (!eligible.length) return null;
  for (const pattern of FEMALE_VOICE_RANKED) {
    const match = eligible.find((v) => pattern.test(`${v.name || ""} ${v.lang || ""}`));
    if (match) return match;
  }
  return eligible[0] || null;
}

function refreshVoiceCache() {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  cachedVoice = selectCalmFemaleVoice(voices);
  return cachedVoice;
}

export function getPreferredVoice() {
  if (cachedVoice) return cachedVoice;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  if (!voicesHooked && "addEventListener" in window.speechSynthesis) {
    voicesHooked = true;
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      cachedVoice = null;
      refreshVoiceCache();
    });
  }
  return refreshVoiceCache();
}

export function warmVoiceEngine(maxWaitMs = 900) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve(null);
  }
  const existing = getPreferredVoice();
  const all = window.speechSynthesis.getVoices?.() || [];
  if (existing || all.length > 0) {
    return Promise.resolve(existing);
  }
  if (warmPromise) return warmPromise;
  warmPromise = new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.("voiceschanged", onVoices);
      clearTimeout(timer);
      warmPromise = null;
      resolve(getPreferredVoice());
    };
    const onVoices = () => {
      cachedVoice = null;
      refreshVoiceCache();
      finish();
    };
    window.speechSynthesis.addEventListener?.("voiceschanged", onVoices);
    const timer = setTimeout(finish, Math.max(200, maxWaitMs));
  });
  return warmPromise;
}

export function isVoiceMuted() {
  try {
    return localStorage.getItem(VOICE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setVoiceMuted(muted) {
  try {
    localStorage.setItem(VOICE_STORAGE_KEY, muted ? "1" : "0");
  } catch {
    /* ignore storage limits */
  }
}

export function humanizeSpeech(text) {
  return String(text || "")
    .replace(/\bdo not\b/gi, "don't")
    .replace(/\bcannot\b/gi, "can't")
    .replace(/\bit is\b/gi, "it's")
    .replace(/\byou are\b/gi, "you're")
    .replace(/\bwe are\b/gi, "we're")
    .replace(/\byou will\b/gi, "you'll")
    .replace(/\bthat is\b/gi, "that's")
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s*->\s*/g, ", giving you ")
    .replace(/!=\s*/g, " doesn't equal ")
    .replace(/==\s*/g, " matches ")
    .replace(/>=\s*/g, " is at least ")
    .replace(/<=\s*/g, " is at most ")
    .replace(/\s*%\s*/g, " remainder ")
    .replace(/\s*\/\/\s*/g, " whole-divided by ")
    .replace(/\bstr\(([^)]+)\)/g, "text of $1")
    .replace(/\blen\(([^)]+)\)/g, "count of items in $1")
    .replace(/\bint\(([^)]+)\)/g, "whole number of $1")
    .replace(/\babs\(([^)]+)\)/g, "distance of $1")
    .replace(/\bprint\(([^)]*)\)/g, (_, inner) => (inner.trim() ? `print ${inner.replace(/["']/g, "")}` : "print"))
    .replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([^\s,;]+)/g, "$1 stores $2")
    .replace(/[`{}[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const TEACHER_OPENERS = [
  "Let's see how this works together:",
  "Take a close look at this idea:",
  "Here is the intuition behind",
  "Watch closely what happens here:",
  "Think about this step for a second:",
];

/**
 * Turn caption + code walkthrough into conversational tutoring narration
 * instead of sounding like someone reading a textbook verbatim.
 */
export function buildTeacherCues(scene, { sceneIndex = 0, totalScenes = 1, rate = 0.97 } = {}) {
  const rawCaption = String(scene?.caption || scene?.narration || "").trim();
  const subtopic = String(scene?.subtopic || scene?.heading || "").trim();
  const displayChunks = splitNarrationPhrases(rawCaption);
  const codeLines = Array.isArray(scene?.codeLines) ? scene.codeLines : [];
  const lineNotes = codeLines
    .map((entry, idx) => ({
      lineIdx: idx,
      lineNo: idx + 1,
      note: String(entry?.note || "").trim(),
      text: String(entry?.text || "").trim(),
    }))
    .filter((entry) => entry.note);

  if (scene?.voiceScript) {
    const custom = splitNarrationPhrases(scene.voiceScript);
    return buildWeightedCues(
      custom.map((spoken, idx) => ({
        text: displayChunks[idx] || spoken,
        spoken,
        pitch: idx === 0 ? 1.07 : 1.03,
        rate: idx === 0 ? Math.min(1.04, rate + 0.03) : rate,
      })),
      rate
    );
  }

  const hookPrefix =
    sceneIndex === 0 && subtopic
      ? `Alright, let's learn ${subtopic}. `
      : subtopic
        ? `${TEACHER_OPENERS[sceneIndex % TEACHER_OPENERS.length]} `
        : "";

  const cues = displayChunks.map((chunk, idx) => {
    let spoken = chunk;
    if (idx === 0) {
      spoken = `${hookPrefix}${chunk}`;
    } else if (idx === displayChunks.length - 1 && !lineNotes.length) {
      spoken = `Notice that ${chunk.charAt(0).toLowerCase()}${chunk.slice(1)}`;
    }
    return {
      text: chunk,
      spoken,
      phase: "concept",
      pitch: idx === 0 ? 1.08 : 1.04,
      rate: idx === 0 ? Math.min(1.05, rate + 0.03) : rate,
    };
  });

  if (lineNotes.length) {
    lineNotes.forEach((entry, k) => {
      const cleanNote = entry.note.replace(/\s+$/, "");
      const prefix =
        k === 0
          ? `Now watch line ${entry.lineNo} in the code: `
          : k === lineNotes.length - 1
            ? `Finally, line ${entry.lineNo}: `
            : `Next, line ${entry.lineNo}: `;
      cues.push({
        text: `Line ${entry.lineNo}: ${cleanNote}`,
        spoken: `${prefix}${cleanNote}`,
        phase: "code",
        codeLineIdx: entry.lineIdx,
        pitch: 1.03,
        rate: Math.max(0.9, rate - 0.01),
      });
    });
  } else if (totalScenes > 1 && sceneIndex === totalScenes - 1 && cues.length) {
    const last = cues[cues.length - 1];
    last.spoken = `${last.spoken} Keep that picture in mind as we test your understanding next!`;
  }

  return buildWeightedCues(cues, rate);
}

/**
 * Align every code line highlight threshold `.at` directly with spoken cue boundaries
 * so the code runner card switches lines in lockstep with TTS narration and the SVG animation.
 */
export function alignCodeLinesToCues(codeLines = [], cues = [], { stepSpans = null } = {}) {
  if (!Array.isArray(codeLines) || !codeLines.length) return [];
  const total = codeLines.length;
  const codeCues = (cues || []).filter((c) => typeof c.codeLineIdx === "number");

  if (codeCues.length) {
    const cueByLine = new Map(codeCues.map((c) => [c.codeLineIdx, c]));
    const firstCodeStart = codeCues[0].start;
    return codeLines.map((entry, idx) => {
      let at = idx === 0 ? 0 : firstCodeStart;
      if (idx > 0) {
        if (cueByLine.has(idx)) {
          at = cueByLine.get(idx).start;
        } else {
          const prevCue = [...codeCues].reverse().find((c) => c.codeLineIdx < idx);
          const nextCue = codeCues.find((c) => c.codeLineIdx > idx);
          const lo = prevCue ? prevCue.start : firstCodeStart;
          const hi = nextCue ? nextCue.start : 0.94;
          at = lo + (hi - lo) * 0.5;
        }
      }
      return { ...entry, at: Number(at.toFixed(4)) };
    });
  }

  if (Array.isArray(stepSpans) && stepSpans.length) {
    const firstStart = stepSpans[0].start;
    const lastEnd = Math.min(0.92, stepSpans[stepSpans.length - 1].end - 0.03);
    return codeLines.map((entry, idx) => {
      if (idx === 0) return { ...entry, at: 0 };
      const at =
        total <= stepSpans.length
          ? stepSpans[Math.min(idx, stepSpans.length - 1)].start
          : firstStart + ((idx - 1) / Math.max(1, total - 1)) * Math.max(0.1, lastEnd - firstStart);
      return { ...entry, at: Number(at.toFixed(4)) };
    });
  }

  const startAt = cues.length > 1 ? cues[1].start : 0.14;
  return codeLines.map((entry, idx) => {
    if (idx === 0) return { ...entry, at: 0 };
    const at = startAt + ((idx - 1) / Math.max(1, total - 1)) * Math.max(0.15, 0.84 - startAt);
    return { ...entry, at: Number(at.toFixed(4)) };
  });
}

export function stopSpeech() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }
}

export function speakText(text, { volume = 0.88, rate = 0.96, pitch = 1.04, onStart, onBoundary, onEnd } = {}) {
  const clean = humanizeSpeech(text);
  if (!clean || typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return null;
  }
  const voice = getPreferredVoice();
  const allVoices = window.speechSynthesis.getVoices?.() || [];
  if (!voice && allVoices.length > 0) {
    // Only male voices exist on this browser; stay silent rather than playing a male voice.
    onEnd?.();
    return null;
  }
  if (voice && MALE_VOICE_RE.test(`${voice.name} ${voice.voiceURI}`)) {
    onEnd?.();
    return null;
  }
  stopSpeech();
  try {
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.volume = Math.min(1, Math.max(0.05, volume));
    utterance.rate = rate;
    utterance.pitch = pitch;
    if (voice) utterance.voice = voice;
    if (onStart) utterance.onstart = onStart;
    if (onBoundary) utterance.onboundary = onBoundary;
    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    window.speechSynthesis.speak(utterance);
    return utterance;
  } catch {
    onEnd?.();
    return null;
  }
}

/**
 * Split caption prose into clean spoken sentences (and break long em-dash / semicolon clauses
 * only when both halves carry >= 4 words) so highlights track voice cleanly phrase-by-phrase.
 */
export function splitNarrationPhrases(text) {
  const value = String(text || "").trim();
  if (!value) return [""];
  const sentences = (value.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [value]).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const s of sentences) {
    const words = s.split(/\s+/);
    if (words.length > 16) {
      const parts = s.split(/(?<=[—;])\s+/);
      if (parts.length > 1 && parts.every((p) => p.trim().split(/\s+/).length >= 4)) {
        out.push(...parts.map((p) => p.trim()));
        continue;
      }
    }
    out.push(s);
  }
  return out.length ? out : [value];
}

/**
 * Estimate how long a caption phrase takes to speak/read naturally.
 */
export function estimatePhraseSeconds(text, rate = 0.96) {
  const clean = humanizeSpeech(text);
  const words = clean ? clean.split(/\s+/).length : 0;
  const pauses = (clean.match(/[,;:—]/g) || []).length * 0.14;
  const wordsPerSec = 2.6 * Math.max(0.6, rate);
  return Math.max(1.45, words / wordsPerSec + pauses + 0.32);
}

/**
 * Convert phrases with optional explicit [start, end] spans into normalized weighted cues.
 */
export function buildWeightedCues(items, rate = 0.96) {
  const raw = (items || []).map((item) => {
    const text = typeof item === "string" ? item : String(item.spoken || item.text || "");
    const itemRate = Number(item?.rate) || rate;
    const estSec = Math.max(0.9, Number(item?.estSec) || estimatePhraseSeconds(text, itemRate));
    return {
      text: typeof item === "string" ? item : String(item.text || text),
      spoken: humanizeSpeech(text),
      estSec,
      pitch: typeof item?.pitch === "number" ? item.pitch : null,
      rate: typeof item?.rate === "number" ? item.rate : null,
      phase: typeof item === "object" && item?.phase ? item.phase : null,
      codeLineIdx: typeof item === "object" && typeof item?.codeLineIdx === "number" ? item.codeLineIdx : null,
      start: typeof item?.start === "number" ? item.start : null,
      end: typeof item?.end === "number" ? item.end : null,
    };
  });
  const totalSec = raw.reduce((sum, item) => sum + item.estSec, 0) || 1;
  let cursor = 0;
  return raw.map((item) => {
    const start = item.start !== null ? item.start : cursor / totalSec;
    cursor += item.estSec;
    const end = item.end !== null ? item.end : cursor / totalSec;
    return { ...item, start, end };
  });
}

/**
 * Coordinates Web Speech API playback so captions and SVG progress stay locked to the
 * actual spoken phrases instead of drifting on a fixed wall-clock timer.
 */
export function createSyncedNarrator({
  cues = [],
  muted = false,
  volume = 0.85,
  rate = 0.95,
  pitch = 1,
  onCueChange,
  onDone,
} = {}) {
  const normalized = cues.length ? cues : [{ text: "", spoken: "", estSec: 2, start: 0, end: 1 }];
  let idx = 0;
  let cueElapsed = 0;
  let wpsScale = 1;
  let startedAudio = false;
  let boundaryFrac = -1;
  let speakingActive = false;
  let waitTimer = null;
  let gapTimer = null;
  let destroyed = false;
  let paused = false;
  let done = false;
  let runToken = 0;
  let currentUtterance = null;

  function clearTimers() {
    if (waitTimer) {
      clearTimeout(waitTimer);
      waitTimer = null;
    }
    if (gapTimer) {
      clearTimeout(gapTimer);
      gapTimer = null;
    }
  }

  function hasSpeechSupport() {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || muted) return false;
    const voice = getPreferredVoice();
    const allVoices = window.speechSynthesis.getVoices?.() || [];
    if (allVoices.length > 0 && !voice) return false;
    if (voice && MALE_VOICE_RE.test(`${voice.name} ${voice.voiceURI}`)) return false;
    return true;
  }

  function launchCue(cueIndex, token) {
    if (destroyed || paused || token !== runToken) return;
    if (cueIndex >= normalized.length) {
      done = true;
      speakingActive = false;
      onDone?.();
      return;
    }
    idx = cueIndex;
    cueElapsed = 0;
    boundaryFrac = -1;
    startedAudio = false;
    speakingActive = false;
    clearTimers();
    onCueChange?.(idx);

    const cue = normalized[idx];
    if (!hasSpeechSupport() || !cue.spoken) {
      startedAudio = true;
      return;
    }

    // Do NOT call speechSynthesis.cancel() between flowing phrases cleanly, only if silent wait stalls.
    try {
      const utterance = new SpeechSynthesisUtterance(cue.spoken);
      currentUtterance = utterance;
      utterance.volume = Math.min(1, Math.max(0.05, volume));
      utterance.rate = cue.rate || rate;
      utterance.pitch = Math.max(1.02, cue.pitch || pitch);
      const voice = getPreferredVoice();
      if (!voice || MALE_VOICE_RE.test(`${voice.name} ${voice.voiceURI}`)) {
        startedAudio = true;
        return;
      }
      utterance.voice = voice;

      utterance.onstart = () => {
        if (destroyed || token !== runToken || currentUtterance !== utterance) return;
        if (cueElapsed < 0.25) cueElapsed = 0;
        startedAudio = true;
        speakingActive = true;
      };

      utterance.onboundary = (event) => {
        if (destroyed || token !== runToken || currentUtterance !== utterance) return;
        if (typeof event.charIndex === "number" && cue.spoken.length > 0) {
          const next = (event.charIndex + (event.charLength || 4)) / cue.spoken.length;
          boundaryFrac = Math.min(0.97, Math.max(boundaryFrac, next));
        }
      };

      const finishCue = () => {
        if (destroyed || paused || token !== runToken || currentUtterance !== utterance) return;
        if (speakingActive && cueElapsed > 0.4 && cue.estSec > 0.5) {
          const obsScale = Math.min(1.38, Math.max(0.72, cueElapsed / cue.estSec));
          wpsScale = wpsScale * 0.65 + obsScale * 0.35;
        }
        currentUtterance = null;
        clearTimers();
        boundaryFrac = 1;
        cueElapsed = cue.estSec * wpsScale;
        const isLast = idx >= normalized.length - 1;
        gapTimer = setTimeout(() => {
          if (!destroyed && !paused && token === runToken) {
            launchCue(idx + 1, token);
          }
        }, isLast ? 140 : 85);
      };

      utterance.onend = finishCue;
      utterance.onerror = () => {
        if (destroyed || paused || token !== runToken || currentUtterance !== utterance) return;
        currentUtterance = null;
        speakingActive = false;
        startedAudio = true;
      };

      // Give OS / cloud voices enough warm-start window (520ms) so animation and voice begin on beat 1.
      waitTimer = setTimeout(() => {
        if (!startedAudio && !destroyed && !paused && token === runToken) {
          startedAudio = true;
          speakingActive = false;
        }
      }, 520);

      window.speechSynthesis.speak(utterance);
    } catch {
      startedAudio = true;
      speakingActive = false;
    }
  }

  function start(fromIndex = 0) {
    clearTimers();
    stopSpeech();
    runToken += 1;
    paused = false;
    done = false;
    launchCue(Math.max(0, Math.min(normalized.length - 1, fromIndex)), runToken);
  }

  function pause() {
    paused = true;
    clearTimers();
    runToken += 1;
    currentUtterance = null;
    speakingActive = false;
    stopSpeech();
  }

  function resume() {
    if (destroyed || done) return;
    paused = false;
    clearTimers();
    stopSpeech();
    runToken += 1;
    launchCue(idx, runToken);
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (muted) {
      clearTimers();
      runToken += 1;
      currentUtterance = null;
      speakingActive = false;
      stopSpeech();
      startedAudio = true;
    } else if (!paused && !done) {
      stopSpeech();
      runToken += 1;
      launchCue(idx, runToken);
    }
  }

  function seekToCue(cueIndex) {
    const target = Math.max(0, Math.min(normalized.length - 1, cueIndex));
    idx = target;
    cueElapsed = 0;
    boundaryFrac = -1;
    done = false;
    clearTimers();
    stopSpeech();
    runToken += 1;
    if (!paused) {
      launchCue(target, runToken);
    } else {
      onCueChange?.(target);
    }
  }

  function tick(dt) {
    if (destroyed || done || paused) {
      const cue = normalized[Math.min(idx, normalized.length - 1)];
      const effEst = Math.max(0.4, cue.estSec * wpsScale);
      const heldFrac = done ? 1 : Math.min(1, cueElapsed / effEst);
      const heldProg = done ? 1 : cue.start + (cue.end - cue.start) * heldFrac;
      return {
        cueIndex: idx,
        cueFrac: heldFrac,
        progress: heldProg,
        done,
        speaking: false,
      };
    }

    const cue = normalized[idx];
    const effEst = Math.max(0.5, cue.estSec * wpsScale);
    if (startedAudio) {
      cueElapsed += dt;
    }

    const timeFrac = Math.min(1, cueElapsed / effEst);
    let cueFrac = boundaryFrac >= 0 ? Math.max(boundaryFrac, timeFrac * 0.72) : timeFrac;

    if (speakingActive) {
      const stallCap = effEst * 2.2 + 3.0;
      if (cueElapsed >= stallCap) {
        speakingActive = false;
        currentUtterance = null;
        clearTimers();
        launchCue(idx + 1, runToken);
      } else if (boundaryFrac < 1) {
        cueFrac = Math.min(0.95, cueFrac);
      }
    } else if (startedAudio) {
      if (cueElapsed >= effEst) {
        cueFrac = 1;
        launchCue(idx + 1, runToken);
      }
    }

    const clampedCue = Math.max(0, Math.min(1, cueFrac));
    const progress = cue.start + (cue.end - cue.start) * clampedCue;
    return {
      cueIndex: idx,
      cueFrac: clampedCue,
      progress: Math.max(0, Math.min(1, progress)),
      done,
      speaking: speakingActive,
    };
  }

  return {
    start,
    pause,
    resume,
    setMuted,
    seekToCue,
    tick,
    get cueIndex() {
      return idx;
    },
    get currentCue() {
      return normalized[Math.min(idx, normalized.length - 1)] || null;
    },
    get totalEstSeconds() {
      return normalized.reduce((s, c) => s + c.estSec, 0);
    },
    destroy() {
      destroyed = true;
      paused = true;
      clearTimers();
      runToken += 1;
      currentUtterance = null;
      stopSpeech();
    },
  };
}

export function speakCueSequence(cues, { volume = 0.68, rate = 0.95, pitch = 1, onCue, onDone } = {}) {
  const weighted = buildWeightedCues(cues, rate);
  let raf = null;
  let lastTs = 0;
  const narrator = createSyncedNarrator({
    cues: weighted,
    muted: false,
    volume,
    rate,
    pitch,
    onCueChange: onCue,
    onDone: () => {
      if (raf) cancelAnimationFrame(raf);
      onDone?.();
    },
  });
  narrator.start(0);
  function step(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const st = narrator.tick(dt);
    if (!st.done) raf = requestAnimationFrame(step);
  }
  raf = requestAnimationFrame(step);
  return () => {
    if (raf) cancelAnimationFrame(raf);
    narrator.destroy();
  };
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", stopSpeech);
}
