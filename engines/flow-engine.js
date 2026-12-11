import { BaseEngine, el, valueLabel } from "./base-engine.js";

function shortValue(value) {
  if (Array.isArray(value)) return `[${value.slice(0, 6).map(valueLabel).join(", ")}${value.length > 6 ? ", …" : ""}]`;
  return valueLabel(value);
}

export class FlowEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Execution flow", icon: "≋" });
    this.primary = options.primary || null;
    this.variables = new Map();
    this.history = new Map();
    this.outputs = [];
    this.returnValue = null;
    this.hasReturned = false;
    this.updates = 0;
    this.currentLine = null;
    this.activeName = null;
    this.timeline = [];
    this.reset();
  }

  reset() {
    super.reset();
    this.variables = new Map();
    this.history = new Map();
    this.outputs = [];
    this.returnValue = null;
    this.hasReturned = false;
    this.updates = 0;
    this.currentLine = null;
    this.activeName = null;
    this.timeline = [];
    this.render();
    this.setStatus("idle");
  }

  apply(event) {
    if (event.type === "LINE") {
      this.currentLine = event.line;
      this.updates += 1;
      this.setStatus(`Line ${event.line}`, "info");
      this.setCaption(`Running line ${event.line}`);
      this.render();
      return;
    }
    if (event.type === "OUTPUT") {
      const text = String(event.text ?? "");
      if (text) {
        const lines = text.split("\n");
        lines.forEach((chunk, idx) => {
          if (idx === lines.length - 1 && chunk === "") return;
          this.outputs.push({ text: chunk, line: event.line || this.currentLine });
        });
      }
      this.updates += 1;
      this.currentLine = event.line || this.currentLine;
      this.setStatus("printed", "mint");
      this.setCaption(`Printed ${shortValue(text.trimEnd())}`);
      this.render();
      return;
    }
    if (event.type === "FUNCTION_RETURN") {
      this.returnValue = event.value;
      this.hasReturned = true;
      this.updates += 1;
      this.currentLine = event.line || this.currentLine;
      this.setStatus("returned", "mint");
      this.setCaption(`Returned ${shortValue(event.value)}`);
      this.render();
      return;
    }
    if (event.type === "FUNCTION_CALL") {
      this.currentLine = event.line || this.currentLine;
      this.updates += 1;
      this.setCaption(`Calling ${event.name || "function"}()`);
      this.render();
      return;
    }
    if (event.type !== "VARIABLE_UPDATE") return;
    if (event.valueType === "function") return;
    this.variables.set(event.name, { value: event.value, type: event.valueType, line: event.line });
    if (typeof event.value === "number" || typeof event.value === "boolean") {
      const list = this.history.get(event.name) || [];
      list.push(event.value);
      if (list.length > 30) list.shift();
      this.history.set(event.name, list);
    }
    this.updates += 1;
    this.activeName = event.name;
    this.currentLine = event.line || this.currentLine;
    this.timeline.unshift({ name: event.name, value: event.value, line: event.line });
    if (this.timeline.length > 8) this.timeline.pop();
    this.setStatus(`${this.variables.size} var${this.variables.size === 1 ? "" : "s"}`, "info");
    this.setCaption(`${event.name} = ${shortValue(event.value)}`);
    this.render();
  }

  sparkline(values) {
    if (values.length < 2) return null;
    const nums = values.filter((value) => typeof value === "number");
    if (nums.length < 2) return null;
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const span = max - min || 1;
    const width = 260;
    const height = 54;
    const points = nums
      .map((value, index) => {
        const x = (index / (nums.length - 1)) * width;
        const y = height - 6 - ((value - min) / span) * (height - 12);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    const wrap = el("div", "flow-spark");
    wrap.innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><polyline points="${points}" /></svg>`;
    return wrap;
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "flow-stage");
    const top = el("div", "array-topline");
    top.append(
      el("span", "viz-chip", this.primary || "execution"),
      el("span", "viz-muted", `${this.updates} steps`),
      this.currentLine ? el("span", "viz-chip line", `line ${this.currentLine}`) : "",
      this.legend([
        ...(this.outputs.length ? [{ label: "screen output", tone: "mint" }] : []),
        { label: "active update", tone: "orange" },
      ])
    );
    stage.append(top);

    const hasAnything = this.variables.size > 0 || this.outputs.length > 0 || this.hasReturned || this.currentLine;
    if (!hasAnything) {
      this.emptyState("Click Trace step to watch Python run line by line.");
      return;
    }

    if (this.outputs.length) {
      const screen = el("div", "flow-screen");
      screen.append(el("span", "graph-tray-label", "screen output"));
      const screenLines = el("div", "flow-screen-lines");
      this.outputs.slice(-8).forEach((row) => {
        const lineEl = el("div", "flow-screen-line");
        lineEl.append(el("span", "flow-screen-prompt", ">"), el("code", "flow-screen-text", row.text));
        if (row.line) lineEl.append(el("span", "flow-log-line", `L${row.line}`));
        screenLines.append(lineEl);
      });
      screen.append(screenLines);
      stage.append(screen);
    }

    if (this.hasReturned) {
      const ret = el("div", "flow-return-banner");
      ret.append(el("span", "flow-return-tag", "Returned"), el("code", "flow-return-val", shortValue(this.returnValue)));
      stage.append(ret);
    }

    const entries = Array.from(this.variables.entries()).filter(([, info]) => info.type !== "function");
    if (entries.length) {
      const featured = this.primary && this.variables.has(this.primary) ? this.primary : null;
      const ordered = featured
        ? [[featured, this.variables.get(featured)], ...entries.filter(([name]) => name !== featured)]
        : entries;

      const grid = el("div", "flow-grid");
      ordered.slice(0, 12).forEach(([name, info]) => {
        const card = el("div", "flow-var");
        if (name === this.activeName) card.classList.add("is-active");
        if (name === featured) card.classList.add("is-featured");
        const label = el("span", "flow-name", name);
        const value = el("span", "flow-value", shortValue(info.value));
        const meta = el("span", "flow-meta", `${info.type || typeof info.value}${info.line ? ` · line ${info.line}` : ""}`);
        card.append(label, value, meta);
        if (name === featured) {
          const spark = this.sparkline(this.history.get(name) || []);
          if (spark) card.append(spark);
        }
        grid.append(card);
      });
      stage.append(grid);
    } else if (!this.outputs.length && !this.hasReturned && this.currentLine) {
      const note = el("div", "flow-line-banner");
      note.textContent = `Running line ${this.currentLine} — variables and screen output appear live here.`;
      stage.append(note);
    }

    if (this.timeline.length) {
      const log = el("div", "flow-log");
      log.append(el("span", "graph-tray-label", "recent updates"));
      this.timeline.slice(0, 6).forEach((item) => {
        const row = el("div", "flow-log-row");
        row.append(el("code", "flow-log-name", item.name), el("span", "flow-log-value", shortValue(item.value)));
        if (item.line) row.append(el("span", "flow-log-line", `L${item.line}`));
        log.append(row);
      });
      stage.append(log);
    }
    this.content.append(stage);
  }
}
