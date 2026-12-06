import { BaseEngine, arrayValues, el, valueLabel } from "./base-engine.js";

export class ArrayEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Array visualizer", icon: "▦" });
    this.values = arrayValues(options.initial).slice();
    this.initialValues = this.values.slice();
    this.hasInitial = this.values.length > 0;
    this.pointers = {};
    this.active = [];
    this.operation = "Ready";
    this.writes = 0;
    this.reset();
  }

  reset() {
    super.reset();
    this.values = this.initialValues.slice();
    this.pointers = {};
    this.active = [];
    this.writes = 0;
    this.operation = "Ready";
    this.render();
    this.setStatus("idle");
  }

  apply(event) {
    switch (event.type) {
      case "ARRAY_WRITE":
        if (!this.matches(event.name)) return;
        this.values = arrayValues(event.array).slice();
        this.hasInitial = this.hasInitial || this.values.length > 0;
        this.active = [];
        this.writes += 1;
        this.operation = `Wrote ${event.name}`;
        this.setStatus(`${event.name}[ ]`, "info");
        this.setCaption(`${event.name} updated${event.indices ? ` at index ${event.indices.join(", ")}` : ""}.`);
        this.render();
        return;
      case "ARRAY_COMPARE":
        if (!this.matches(event.name)) return;
        if (Array.isArray(event.array)) this.values = event.array.slice();
        this.active = [event.i, event.j].filter((value) => typeof value === "number");
        this.operation = event.j === null || event.j === undefined
          ? `Read ${event.name}[${event.i}]`
          : `Compare ${event.name}[${event.i}] and ${event.name}[${event.j}]`;
        this.setStatus("comparing", "info");
        this.setCaption(this.operation);
        this.render();
        return;
      case "ARRAY_SWAP":
        if (!this.matches(event.name)) return;
        if (Array.isArray(event.array)) this.values = event.array.slice();
        this.active = [event.i, event.j];
        this.operation = `Swap ${event.name}[${event.i}] ⇄ ${event.name}[${event.j}]`;
        this.setStatus("swapping", "warn");
        this.setCaption(this.operation);
        this.render(true);
        return;
      case "POINTER_UPDATE": {
        if (!this.values.length) return;
        if (typeof event.index === "number") {
          this.pointers[event.name] = event.index;
          this.render();
        }
        return;
      }
      case "VARIABLE_UPDATE":
        if (event.valueType === "list" || event.valueType === "str") return;
        return;
      default:
        return;
    }
  }

  render(swap = false) {
    this.content.innerHTML = "";
    const stage = el("div", "array-stage");

    const top = el("div", "array-topline");
    const label = el("span", "viz-chip", this.primary || "array");
    const length = el("span", "viz-muted", `${this.values.length} ${this.values.length === 1 ? "item" : "items"}`);
    top.append(label, this.legend([
      { label: "compare", tone: "info" },
      { label: "write / swap", tone: "orange" },
    ]), length);
    stage.append(top);

    if (!this.values.length) {
      this.emptyState("Run the trace to populate this array.");
      return;
    }

    const rail = el("div", "array-rail");
    const cells = el("div", "array-cells");
    const max = 40;
    const shown = this.values.slice(0, max);
    shown.forEach((value, index) => {
      const cellWrap = el("div", "array-cell-wrap");
      const pointerStrip = el("div", "array-pointer-strip");
      for (const [name, pointerIndex] of Object.entries(this.pointers)) {
        const normalized = pointerIndex < 0 ? this.values.length + pointerIndex : pointerIndex;
        if (normalized === index) {
          const pointer = el("span", "array-pointer", name);
          pointerStrip.append(pointer);
        }
      }
      cellWrap.append(pointerStrip);

      const cell = el("div", "array-cell");
      cell.dataset.cellIndex = String(index);
      if (this.active.includes(index)) {
        cell.classList.add(this.active.length > 1 && this.active[0] === index ? "is-active-a" : "is-active-b");
        if (swap) cell.classList.add("is-swap");
      }
      if (value === null) cell.classList.add("is-null");
      const content = el("span", "array-value", valueLabel(value));
      cell.append(content);
      const indexLabel = el("span", "array-index", String(index));
      cellWrap.append(cell, indexLabel);
      cells.append(cellWrap);
    });
    if (this.values.length > max) {
      const more = el("div", "array-more", `+${this.values.length - max}`);
      cells.append(more);
    }
    rail.append(cells);
    stage.append(rail);

    if (this.active.length) {
      const marker = el("div", "array-formula");
      marker.textContent = this.operation;
      stage.append(marker);
    }
    this.content.append(stage);
  }
}
