export class IdleTracker {
  constructor({ idleMs = 60000, onIdle = null, onActive = null, disabled = false, events = null } = {}) {
    this.idleMs = Math.max(5000, Number(idleMs) || 60000);
    this.onIdle = onIdle;
    this.onActive = onActive;
    this.disabled = disabled;
    this.running = false;
    this.idle = false;
    this.timer = null;
    this.lastInteraction = Date.now();
    this.lastMove = 0;
    this.events = events || ["pointerdown", "keydown", "input", "scroll", "touchstart", "mousemove"];
    this.bus = new EventTarget();
    this.handleActivity = this.handleActivity.bind(this);
    this.handleVisibility = this.handleVisibility.bind(this);
  }

  addEventListener(type, listener, options) {
    this.bus.addEventListener(type, listener, options);
  }

  removeEventListener(type, listener, options) {
    this.bus.removeEventListener(type, listener, options);
  }

  start() {
    if (this.running) return this;
    this.running = true;
    this.idle = false;
    this.lastInteraction = Date.now();
    for (const eventName of this.events) {
      window.addEventListener(eventName, this.handleActivity, { passive: true, capture: true });
    }
    document.addEventListener("visibilitychange", this.handleVisibility);
    this.schedule();
    return this;
  }

  stop() {
    this.running = false;
    clearTimeout(this.timer);
    this.timer = null;
    for (const eventName of this.events) {
      window.removeEventListener(eventName, this.handleActivity, { capture: true });
    }
    document.removeEventListener("visibilitychange", this.handleVisibility);
    return this;
  }

  setDisabled(disabled) {
    this.disabled = Boolean(disabled);
    if (this.disabled) {
      clearTimeout(this.timer);
      this.timer = null;
    } else if (this.running && !this.idle) {
      this.schedule();
    }
    return this;
  }

  setThreshold(idleMs) {
    this.idleMs = Math.max(5000, Number(idleMs) || 60000);
    if (this.running && !this.idle) this.schedule();
    return this;
  }

  schedule() {
    clearTimeout(this.timer);
    if (!this.running || this.disabled || this.idle) return;
    const elapsed = Date.now() - this.lastInteraction;
    const wait = Math.max(0, this.idleMs - elapsed);
    this.timer = setTimeout(() => this.triggerIdle(), wait);
  }

  triggerIdle() {
    if (!this.running || this.disabled || this.idle) return;
    this.idle = true;
    this.timer = null;
    if (typeof this.onIdle === "function") {
      this.onIdle({ idleMs: this.idleMs, lastInteraction: this.lastInteraction });
    }
    this.dispatch("idle");
  }

  handleActivity(event) {
    if (!this.running) return;
    const now = Date.now();
    if (event?.type === "mousemove") {
      if (now - this.lastMove < 800) return;
      this.lastMove = now;
    }
    this.lastInteraction = now;
    if (this.idle) {
      this.idle = false;
      if (typeof this.onActive === "function") {
        this.onActive({ lastInteraction: this.lastInteraction });
      }
      this.dispatch("active");
    }
    this.schedule();
  }

  handleVisibility() {
    if (document.visibilityState === "hidden") {
      clearTimeout(this.timer);
      this.timer = null;
      return;
    }
    this.lastInteraction = Date.now();
    this.idle = false;
    this.schedule();
  }

  dispatch(name) {
    this.bus.dispatchEvent(new CustomEvent(name, { detail: { idleMs: this.idleMs } }));
  }

  destroy() {
    this.stop();
    this.onIdle = null;
    this.onActive = null;
  }
}

export function createIdleTracker(options) {
  return new IdleTracker(options);
}
