import { BaseEngine, arrayValues, el, valueLabel } from "./base-engine.js";

export class SortingEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Sorting visualizer", icon: "▥" });
    this.hasInitial = Array.isArray(options.initial) && options.initial.length > 0;
    this.initialValues = this.hasInitial ? options.initial.slice() : [];
    this.values = this.initialValues.slice();
    this.active = [];
    this.swapped = [];
    this.comparisons = 0;
    this.swaps = 0;
    this.reset();
  }

  reset() {
    super.reset();
    this.values = this.initialValues.slice();
    this.active = [];
    this.swapped = [];
    this.comparisons = 0;
    this.swaps = 0;
    this.render();
    this.setStatus("idle");
  }

  apply(event) {
    if (event.type === "ARRAY_WRITE" && this.matches(event.name) && Array.isArray(event.array)) {
      this.values = event.array.slice();
      this.hasInitial = this.hasInitial || this.values.length > 0;
      this.active = [];
      this.swapped = [];
      this.setCaption(`${event.name} updated.`);
      this.render();
      return;
    }
    if (event.type === "ARRAY_COMPARE" && this.matches(event.name)) {
      if (Array.isArray(event.array)) this.values = event.array.slice();
      this.active = [event.i, event.j].filter((value) => typeof value === "number");
      this.swapped = [];
      this.comparisons += 1;
      this.setStatus("comparing", "info");
      this.setCaption(
        event.j === null || event.j === undefined
          ? `Reading index ${event.i}.`
          : `Compare ${event.name}[${event.i}] = ${valueLabel(this.values[event.i])} with ${event.name}[${event.j}] = ${valueLabel(this.values[event.j])}`
      );
      this.render();
      return;
    }
    if (event.type === "ARRAY_SWAP" && this.matches(event.name)) {
      if (Array.isArray(event.array)) this.values = event.array.slice();
      this.swapped = [event.i, event.j];
      this.active = [];
      this.swaps += 1;
      this.setStatus("swapping", "warn");
      this.setCaption(`Swap the values at indexes ${event.i} and ${event.j}.`);
      this.render(true);
    }
  }

  render(animate = false) {
    this.content.innerHTML = "";
    const stage = el("div", "sort-stage");
    const top = el("div", "array-topline");
    top.append(
      el("span", "viz-chip", this.primary || "values"),
      this.legend([
        { label: "comparing", tone: "info" },
        { label: "swapping", tone: "orange" },
      ]),
      el("span", "viz-muted", `${this.comparisons} comparisons · ${this.swaps} swaps`)
    );
    stage.append(top);

    if (!this.values.length) {
      this.emptyState("Run the trace to populate the sorting canvas.");
      return;
    }

    const numeric = this.values.every((value) => typeof value === "number");
    const max = numeric ? Math.max(...this.values.map((value) => Math.abs(value)), 1) : 1;
    const bars = el("div", "sort-bars");
    const maxItems = 36;
    this.values.slice(0, maxItems).forEach((value, index) => {
      const wrap = el("div", "sort-bar-wrap");
      wrap.dataset.cellIndex = String(index);
      if (this.active.includes(index)) wrap.classList.add("is-active");
      if (this.swapped.includes(index)) wrap.classList.add("is-swapped");
      const bar = el("div", "sort-bar");
      const height = numeric ? 22 + (Math.max(0.5, Math.abs(value)) / max) * 116 : 64;
      bar.style.height = `${height}px`;
      const valueEl = el("span", "sort-bar-value", valueLabel(value));
      bar.append(valueEl);
      const indexEl = el("span", "sort-index", String(index));
      wrap.append(bar, indexEl);
      bars.append(wrap);
    });
    stage.append(bars);

    const trail = el("div", "sort-trail");
    this.values.slice(0, maxItems).forEach((value, index) => {
      const cell = el("span", "sort-trail-cell");
      if (this.active.includes(index)) cell.classList.add("is-active");
      if (this.swapped.includes(index)) cell.classList.add("is-swapped");
      cell.textContent = valueLabel(value);
      trail.append(cell);
    });
    stage.append(trail);
    this.content.append(stage);
    if (animate && this.swapped.length) {
      this.content.querySelectorAll(".is-swapped .sort-bar").forEach((bar) => {
        bar.classList.remove("sort-pop");
        void bar.offsetWidth;
        bar.classList.add("sort-pop");
      });
    }
  }
}
