import { BaseEngine, el, valueLabel } from "./base-engine.js";

function formatArgs(args) {
  if (!Array.isArray(args) || !args.length) return "";
  return args
    .map((value) => {
      if (Array.isArray(value)) return `[${value.slice(0, 6).map(valueLabel).join(", ")}${value.length > 6 ? ", …" : ""}]`;
      return valueLabel(value);
    })
    .join(", ");
}

export class RecursionEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Call stack visualizer", icon: "↻" });
    this.frames = [];
    this.returns = [];
    this.peak = 0;
    this.lastReturn = null;
    this.reset();
  }

  reset() {
    super.reset();
    this.frames = [];
    this.returns = [];
    this.peak = 0;
    this.lastReturn = null;
    this.render();
    this.setStatus("idle");
  }

  apply(event) {
    if (event.type === "FUNCTION_CALL") {
      if (this.frames.length && this.frames[this.frames.length - 1].depth >= event.depth) {
        this.frames = this.frames.filter((frame) => frame.depth < event.depth);
      }
      this.frames.push({
        name: event.name || "fn",
        args: event.args || [],
        depth: event.depth || this.frames.length + 1,
      });
      this.peak = Math.max(this.peak, this.frames.length);
      this.lastReturn = null;
      this.setStatus(`depth ${this.frames.length}`, "info");
      this.setCaption(`Called ${event.name}(${formatArgs(event.args)}) — a new frame is pushed.`);
      this.render();
      return;
    }
    if (event.type === "FUNCTION_RETURN") {
      const frame = this.frames.pop();
      if (frame) {
        frame.result = event.value;
        frame.error = Boolean(event.error);
        this.returns.push(frame);
        if (this.returns.length > 8) this.returns.shift();
      }
      this.lastReturn = { name: event.name, value: event.value, error: Boolean(event.error) };
      this.setStatus(`return ${valueLabel(event.value)}`, event.error ? "warn" : "ok");
      this.setCaption(`${event.name} returns ${valueLabel(event.value)} — its frame is popped and the caller resumes.`);
      this.render();
    }
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "rec-stage");
    const top = el("div", "array-topline");
    top.append(
      el("span", "viz-chip", "call stack"),
      el("span", "viz-muted", `depth ${this.frames.length} · peak ${this.peak}`),
      this.legend([{ label: "top frame runs next", tone: "orange" }])
    );
    stage.append(top);

    if (!this.frames.length && !this.returns.length) {
      this.emptyState("Run a recursive function to grow the call stack.");
      return;
    }

    if (!this.frames.length) {
      const done = el("div", "rec-done");
      done.append(el("span", "rec-done-icon", "✓"));
      done.append(el("p", "", "All calls returned. The stack is empty."));
      if (this.lastReturn) done.append(el("code", "rec-final", `${this.lastReturn.name} → ${valueLabel(this.lastReturn.value)}`));
      stage.append(done);
      this.content.append(stage);
      return;
    }

    const stack = el("div", "rec-stack");
    const hidden = Math.max(0, this.frames.length - 9);
    if (hidden) {
      stage.append(el("div", "rec-hidden", `↳ ${hidden} deeper frame${hidden === 1 ? "" : "s"} hidden`));
    }
    this.frames.slice(hidden).reverse().forEach((frame, index) => {
      const isTop = index === 0;
      const card = el("div", `rec-frame${isTop ? " is-top" : ""}`);
      const depth = el("span", "rec-depth", `#${frame.depth}`);
      const signature = el("code", "rec-signature", `${frame.name}(${formatArgs(frame.args)})`);
      const state = el("span", "rec-state", isTop ? "running" : "waiting");
      card.append(depth, signature, state);
      stack.append(card);
      if (!isTop) stack.append(el("div", "rec-connector", "↑"));
    });
    stage.append(stack);

    if (this.lastReturn) {
      const toast = el("div", `rec-return${this.lastReturn.error ? " error" : ""}`);
      toast.textContent = `↩ ${this.lastReturn.name} returned ${valueLabel(this.lastReturn.value)}`;
      stage.append(toast);
    }

    if (this.returns.length) {
      const strip = el("div", "rec-returns");
      strip.append(el("span", "graph-tray-label", "recent returns"));
      this.returns.slice(-6).forEach((frame) => {
        strip.append(el("span", "rec-return-chip", `${frame.name} → ${valueLabel(frame.result)}`));
      });
      stage.append(strip);
    }
    this.content.append(stage);
  }
}
