import { BaseEngine, arrayValues, el, valueLabel } from "./base-engine.js";

function isStackName(name) {
  return /(^|_)(stack|stk)(_|$)/i.test(name || "") || /^(stack|stk)/i.test(name || "");
}

export class StackEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Stack visualizer", icon: "▤" });
    this.hasInitial = Array.isArray(options.initial) && options.initial.length > 0;
    this.initialItems = this.hasInitial ? options.initial.slice() : [];
    this.items = this.initialItems.slice();
    this.lastAction = null;
    this.autoPrimary = options.primary || null;
    if (this.autoPrimary) this.primary = this.autoPrimary;
    this.reset();
  }

  reset() {
    super.reset();
    this.items = this.initialItems.slice();
    this.lastAction = null;
    this.render();
    this.setStatus("idle");
  }

  owns(name) {
    if (this.primary) return name === this.primary;
    if (isStackName(name)) {
      this.primary = name;
      this.updateHeader();
      return true;
    }
    return false;
  }

  apply(event) {
    if (event.type === "ARRAY_WRITE") {
      if (!this.owns(event.name)) return;
      this.items = arrayValues(event.array).slice();
      this.hasInitial = this.hasInitial || this.items.length > 0;
      this.render();
      return;
    }
    if (event.type === "STACK_SYNC") {
      if (this.primary && event.name !== this.primary) return;
      if (!this.primary) this.primary = event.name;
      this.items = arrayValues(event.stack).slice();
      this.render();
      return;
    }
    if (event.type === "STACK_PUSH" && this.owns(event.name)) {
      this.items = arrayValues(event.stack).slice();
      this.lastAction = { kind: "push", value: event.value };
      this.setStatus("push", "ok");
      this.setCaption(`Pushed ${valueLabel(event.value)} onto the stack.`);
      this.render();
      return;
    }
    if (event.type === "STACK_POP" && this.owns(event.name)) {
      this.items = arrayValues(event.stack).slice();
      this.lastAction = { kind: "pop", value: event.value };
      this.setStatus("pop", "warn");
      this.setCaption(`Popped ${valueLabel(event.value)} — the most recently pushed item.`);
      this.render();
    }
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "stack-stage");
    const meta = el("div", "array-topline");
    meta.append(
      el("span", "viz-chip", this.primary || "stack"),
      el("span", "viz-muted", `${this.items.length} items`),
      this.legend([{ label: "top = next out", tone: "orange" }])
    );
    stage.append(meta);

    const canvas = el("div", "stack-canvas");
    if (!this.items.length) {
      const placeholder = el("div", "stack-empty");
      placeholder.innerHTML = "<span>▓ ▓ ▓</span><p>Stack is empty. Push something to begin.</p>";
      canvas.append(placeholder);
      stage.append(canvas);
      this.content.append(stage);
      return;
    }

    const topIndex = this.items.length - 1;
    const topLabel = el("div", "stack-top-label", "TOP →");
    canvas.append(topLabel);

    for (let index = this.items.length - 1; index >= 0; index -= 1) {
      const row = el("div", "stack-item");
      row.dataset.cellIndex = String(index);
      if (index === topIndex) row.classList.add("is-top");
      if (this.lastAction && index === topIndex) row.classList.add(this.lastAction.kind === "push" ? "just-pushed" : "just-exposed");
      const pos = el("span", "stack-pos", String(index));
      const value = el("span", "stack-value", valueLabel(this.items[index]));
      row.append(pos, value);
      canvas.append(row);
    }

    const baseLabel = el("div", "stack-base", "BOTTOM");
    canvas.append(baseLabel);

    if (this.lastAction) {
      const action = el("div", `stack-action ${this.lastAction.kind}`);
      const arrow = this.lastAction.kind === "push" ? "↑ push" : "↓ pop";
      action.textContent = `${arrow} · ${valueLabel(this.lastAction.value)}`;
      stage.append(action);
    }
    stage.append(canvas);
    this.content.append(stage);
  }
}
