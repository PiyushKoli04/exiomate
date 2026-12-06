import { eventDescription } from "./event-manager.js";

export class ExecutionTrace {
  constructor(events = [], meta = {}) {
    this.events = Array.isArray(events) ? events : [];
    this.meta = { ...meta };
    this.truncated = Boolean(meta.truncated);
  }

  get length() {
    return this.events.length;
  }

  at(index) {
    return this.events[index] || null;
  }

  lineAt(index) {
    for (let i = Math.min(index, this.events.length - 1); i >= 0; i -= 1) {
      if (typeof this.events[i].line === "number" && this.events[i].line > 0) return this.events[i].line;
    }
    return 0;
  }
}

export class TracePlayer {
  constructor({
    engine,
    trace = null,
    speed = 1,
    baseInterval = 170,
    onStep = null,
    onStateChange = null,
    onEnd = null,
  } = {}) {
    this.engine = engine;
    this.trace = trace instanceof ExecutionTrace ? trace : new ExecutionTrace(trace || []);
    this.speed = speed;
    this.baseInterval = baseInterval;
    this.onStep = onStep;
    this.onStateChange = onStateChange;
    this.onEnd = onEnd;
    this.index = -1;
    this.playing = false;
    this.timer = null;
    this.currentLine = 0;
    this.destroyed = false;
    this.state();
  }

  get total() {
    return this.trace.length;
  }

  get currentEvent() {
    return this.trace.at(this.index);
  }

  setEngine(engine) {
    this.pause();
    this.engine = engine;
    this.reset();
  }

  load(trace, { reset = true } = {}) {
    this.pause();
    this.trace = trace instanceof ExecutionTrace ? trace : new ExecutionTrace(trace || []);
    this.index = -1;
    this.currentLine = 0;
    if (reset && this.engine) this.engine.reset();
    this.state();
  }

  setSpeed(speed) {
    this.speed = Math.max(0.1, Math.min(8, Number(speed) || 1));
    if (this.playing) {
      this.clearTimer();
      this.schedule();
    }
    this.state();
  }

  interval() {
    return Math.max(16, Math.round(this.baseInterval / this.speed));
  }

  reset() {
    this.pause();
    this.index = -1;
    this.currentLine = 0;
    if (this.engine) this.engine.reset();
    this.state();
  }

  clearTimer() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  apply(index) {
    if (!this.engine || this.destroyed) return;
    const event = this.trace.at(index);
    if (!event) return;
    if (typeof event.line === "number" && event.line > 0) this.currentLine = event.line;
    try {
      this.engine.apply(event);
    } catch (error) {
      console.warn("Visualizer engine error", error, event);
    }
  }

  next({ fromPlay = false } = {}) {
    if (this.index >= this.trace.length - 1) {
      if (!fromPlay) this.pause();
      return false;
    }
    this.index += 1;
    this.apply(this.index);
    this.notifyStep();
    this.state();
    if (this.index >= this.trace.length - 1) {
      this.pause();
      if (typeof this.onEnd === "function") this.onEnd(this.summary());
    }
    return true;
  }

  prev() {
    if (this.index < 0) return false;
    this.pause();
    const target = this.index - 1;
    this.rebuild(target);
    return true;
  }

  rebuild(target) {
    if (this.engine) this.engine.reset();
    this.index = -1;
    this.currentLine = 0;
    for (let i = 0; i <= target; i += 1) {
      this.index = i;
      this.apply(i);
    }
    if (target < 0) {
      this.index = -1;
      this.currentLine = 0;
    }
    this.notifyStep();
    this.state();
  }

  seek(target) {
    this.pause();
    const clamped = Math.max(-1, Math.min(Number(target), this.trace.length - 1));
    this.rebuild(clamped);
  }

  play() {
    if (this.playing || this.trace.length === 0 || this.destroyed) return;
    if (this.index >= this.trace.length - 1) this.rebuild(-1);
    this.playing = true;
    this.state();
    this.schedule();
  }

  schedule() {
    this.clearTimer();
    if (!this.playing) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (!this.playing) return;
      const advanced = this.next({ fromPlay: true });
      if (advanced && this.playing) this.schedule();
    }, this.interval());
  }

  pause() {
    const wasPlaying = this.playing;
    this.playing = false;
    this.clearTimer();
    if (wasPlaying) this.state();
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  notifyStep() {
    if (typeof this.onStep !== "function") return;
    this.onStep({
      event: this.currentEvent,
      index: this.index,
      total: this.trace.length,
      currentLine: this.currentLine,
      description: eventDescription(this.currentEvent),
      playing: this.playing,
      engine: this.engine,
    });
  }

  summary() {
    return {
      index: this.index,
      total: this.trace.length,
      playing: this.playing,
      currentLine: this.currentLine,
      atEnd: this.index >= this.trace.length - 1,
      atStart: this.index < 1,
      speed: this.speed,
      truncated: this.trace.truncated,
    };
  }

  state() {
    if (typeof this.onStateChange === "function") this.onStateChange(this.summary());
  }

  destroy() {
    this.pause();
    this.destroyed = true;
    this.clearTimer();
  }
}

export function createTrace(events, meta = {}) {
  return new ExecutionTrace(events, meta);
}
