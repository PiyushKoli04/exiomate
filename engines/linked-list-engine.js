import { BaseEngine, arrayValues, el, valueLabel } from "./base-engine.js";

export class LinkedListEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Linked list visualizer", icon: "⇄" });
    this.hasInitial = Array.isArray(options.initial) && options.initial.length > 0;
    this.initialValues = this.hasInitial ? options.initial.slice() : [];
    this.values = this.initialValues.slice();
    this.pointers = {};
    this.active = [];
    this.lastAction = null;
    this.reset();
  }

  reset() {
    super.reset();
    this.values = this.initialValues.slice();
    this.pointers = {};
    this.active = [];
    this.lastAction = null;
    this.render();
    this.setStatus("idle");
  }

  owns(name) {
    if (!this.primary) {
      this.primary = name;
      this.updateHeader();
      return true;
    }
    return name === this.primary;
  }

  apply(event) {
    if (event.type === "ARRAY_WRITE" && this.owns(event.name)) {
      this.values = arrayValues(event.array).slice();
      this.active = [];
      this.lastAction = { kind: "write" };
      this.setStatus("updated", "info");
      this.setCaption(`${event.name} now points to ${this.values.length} ${this.values.length === 1 ? "node" : "nodes"}.`);
      this.render();
      return;
    }
    if (event.type === "ARRAY_COMPARE" && this.owns(event.name)) {
      if (Array.isArray(event.array)) this.values = event.array.slice();
      this.active = [event.i, event.j].filter((value) => typeof value === "number");
      this.lastAction = { kind: "compare", value: event.j === undefined ? event.i : `a[${event.i}] ↔ b[${event.j}]` };
      this.setStatus("comparing", "info");
      this.setCaption(`Compare node ${event.i} with node ${event.j}.`);
      this.render();
      return;
    }
    if (event.type === "ARRAY_SWAP" && this.owns(event.name)) {
      if (Array.isArray(event.array)) this.values = event.array.slice();
      this.active = [event.i, event.j];
      this.lastAction = { kind: "rewire", value: `${event.i} ↔ ${event.j}` };
      this.setStatus("rewiring", "warn");
      this.setCaption(`Rewire node ${event.i} and node ${event.j}.`);
      this.render();
      return;
    }
    if (event.type === "POINTER_UPDATE" && typeof event.index === "number") {
      if (!this.values.length) return;
      this.pointers[event.name] = event.index;
      this.render();
    }
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "ll-stage");
    const top = el("div", "array-topline");
    top.append(
      el("span", "viz-chip", this.primary || "list"),
      this.legend([
        { label: "pointer", tone: "orange" },
        { label: "active", tone: "info" },
      ]),
      el("span", "viz-muted", `${this.values.length} nodes`)
    );
    stage.append(top);

    if (!this.values.length) {
      const empty = el("div", "ll-empty");
      empty.innerHTML = "<span>head → ⌀</span><p>The list is empty. Append a node to grow the chain.</p>";
      stage.append(empty);
      this.content.append(stage);
      return;
    }

    const chain = el("div", "ll-chain");
    const head = el("div", "ll-head");
    head.append(el("span", "ll-head-label", "HEAD"), el("span", "ll-head-arrow", "→"));
    chain.append(head);

    this.values.slice(0, 12).forEach((value, index) => {
      const group = el("div", "ll-group");
      const pointerRow = el("div", "ll-pointer-row");
      for (const [name, pointerIndex] of Object.entries(this.pointers)) {
        if (pointerIndex === index) pointerRow.append(el("span", "ll-pointer", name));
      }
      const node = el("div", "ll-node");
      node.dataset.cellIndex = String(index);
      if (this.active.includes(index)) node.classList.add("is-active");
      if (this.lastAction?.kind === "rewire" && this.active.includes(index)) node.classList.add("is-rewired");
      const valueEl = el("span", "ll-value", valueLabel(value));
      const pos = el("span", "ll-pos", String(index));
      node.append(valueEl, pos);
      const link = el("div", "ll-link");
      link.innerHTML = index === Math.min(this.values.length, 12) - 1 ? "<span class='ll-null'>⌀</span>" : "<span class='ll-arrow'>→</span>";
      group.append(pointerRow, node, link);
      chain.append(group);
    });

    if (this.values.length > 12) {
      chain.append(el("div", "ll-more", `+${this.values.length - 12} nodes`));
    }
    stage.append(chain);

    if (this.lastAction && this.lastAction.value) {
      const toast = el("div", `ll-action ${this.lastAction.kind || ""}`);
      toast.textContent = `${this.lastAction.kind === "rewire" ? "rewire" : "compare"} · ${this.lastAction.value}`;
      stage.append(toast);
    }
    this.content.append(stage);
  }
}
