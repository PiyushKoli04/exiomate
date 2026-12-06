import { createEngine } from "../engines/index.js";
import { executePython } from "./interpreter.js";
import { ExecutionTrace, TracePlayer } from "./execution-trace.js";

export class ExecutionSession {
  constructor({
    container = null,
    engine = null,
    engineName = "array",
    visual = {},
    onLine = null,
    onStep = null,
    onStateChange = null,
    onTrace = null,
    onError = null,
    onEnd = null,
  } = {}) {
    this.container = container;
    this.visual = { ...(visual || {}) };
    this.onLine = onLine;
    this.onStep = onStep;
    this.onStateChange = onStateChange;
    this.onTrace = onTrace;
    this.onError = onError;
    this.onEnd = onEnd;
    this.result = null;
    this.status = "idle";
    this.destroyed = false;

    this.engine =
      engine ||
      (container
        ? createEngine(engineName || this.visual.engine || "array", container, {
            primary: this.visual.primary || null,
            initial: this.visual.initial || null,
            initialTree: this.visual.initialTree || null,
            initialGraph: this.visual.initialGraph || null,
            layout: this.visual.layout || null,
            engineLabel: this.visual.engineLabel || null,
          })
        : null);
    this.player = new TracePlayer({
      engine: this.engine,
      onStep: (payload) => this.handleStep(payload),
      onStateChange: (summary) => this.handleState(summary),
      onEnd: (summary) => {
        this.status = "done";
        if (typeof this.onEnd === "function") this.onEnd(summary);
      },
    });
    this.lastLine = null;
  }

  handleStep(payload) {
    this.status = "playing";
    if (this.lastLine !== payload.currentLine) {
      this.lastLine = payload.currentLine;
      if (typeof this.onLine === "function") this.onLine(payload.currentLine, payload);
    }
    if (typeof this.onStep === "function") this.onStep(payload, this);
  }

  handleState(summary) {
    if (summary.playing) this.status = "playing";
    else if (summary.atEnd && summary.total > 0) this.status = "done";
    else if (summary.index < 0) this.status = "idle";
    else this.status = "paused";
    if (this.lastLine !== summary.currentLine) {
      this.lastLine = summary.currentLine;
      if (typeof this.onLine === "function") this.onLine(summary.currentLine, summary);
    }
    if (typeof this.onStateChange === "function") this.onStateChange({ ...summary, status: this.status }, this);
  }

  async runPython(code, { functionName = null, args = [], maxEvents = 800, maxSteps = 50000, autoPlay = false } = {}) {
    if (this.destroyed) return null;
    this.status = "running";
    const result = executePython(code, {
      functionName,
      args,
      collectEvents: true,
      maxEvents,
      maxSteps,
    });
    this.result = result;
    const trace = new ExecutionTrace(result.events || [], {
      output: result.output || "",
      outputChunks: result.outputChunks || [],
      durationMs: result.durationMs || 0,
      truncated: Boolean(result.truncated),
      steps: result.steps || 0,
      ok: result.ok,
      error: result.error || null,
      value: result.rawValue,
    });
    this.player.load(trace);
    if (typeof this.onTrace === "function") this.onTrace(result, trace, this);
    if (!result.ok && typeof this.onError === "function") this.onError(result.error || { message: "Execution failed" }, result);
    this.lastLine = null;
    if (autoPlay && trace.length) this.play();
    return result;
  }

  loadTrace(events, meta = {}) {
    const trace = events instanceof ExecutionTrace ? events : new ExecutionTrace(events || [], meta);
    this.player.load(trace);
    this.lastLine = null;
    return trace;
  }

  reset() {
    this.lastLine = null;
    this.player.reset();
  }

  play() {
    this.player.play();
  }

  pause() {
    this.player.pause();
  }

  toggle() {
    this.player.toggle();
  }

  next() {
    this.player.next();
  }

  prev() {
    this.player.prev();
  }

  seek(index) {
    this.player.seek(index);
  }

  setSpeed(speed) {
    this.player.setSpeed(speed);
  }

  showGhost(spec) {
    if (this.engine && typeof this.engine.ghost === "function") this.engine.ghost(spec);
  }

  clearGhost() {
    if (this.engine && typeof this.engine.clearGhost === "function") this.engine.clearGhost();
  }

  get trace() {
    return this.player.trace;
  }

  get events() {
    return this.player.trace.events;
  }

  get summary() {
    return this.player.summary();
  }

  output() {
    return this.result ? this.result.output || "" : "";
  }

  destroy() {
    this.destroyed = true;
    this.player.destroy();
    if (this.engine && typeof this.engine.destroy === "function") this.engine.destroy();
    this.engine = null;
  }
}

export function createSession(options) {
  return new ExecutionSession(options);
}
