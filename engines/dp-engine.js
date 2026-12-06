import { BaseEngine, arrayValues, el, valueLabel } from "./base-engine.js";

function cloneData(value) {
  if (Array.isArray(value)) return value.map(cloneData);
  return value;
}

export class DPEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "DP table visualizer", icon: "▦" });
    this.initialData = cloneData(options.initial || null);
    this.data = cloneData(this.initialData);
    this.matrix = null;
    this.entries = [];
    this.active = null;
    this.writes = 0;
    this.reset();
  }

  reset() {
    super.reset();
    this.data = cloneData(this.initialData);
    this.matrix = null;
    this.entries = [];
    this.active = null;
    this.writes = 0;
    if (Array.isArray(this.data) && this.data.length && this.data.every((row) => Array.isArray(row))) {
      this.matrix = cloneData(this.data);
    }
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
      const values = arrayValues(event.array);
      this.data = cloneData(values);
      if (values.length && values.every((row) => Array.isArray(row))) {
        this.matrix = cloneData(values);
      } else {
        this.matrix = null;
      }
      if (Array.isArray(event.indices) && event.indices.length) {
        this.active = event.indices.length >= 2 ? [event.indices[0], event.indices[1]] : [null, event.indices[0]];
      }
      this.render();
      return;
    }
    if (event.type === "DP_SET") {
      if (this.primary && event.name !== this.primary) return;
      if (!this.primary) this.setPrimary(event.name);
      const row = Number(event.row);
      const col = Number(event.col);
      this.active = Number.isFinite(row) ? [row, col] : null;
      this.writes += 1;
      if (!this.matrix) {
        const rows = Number.isFinite(row) ? row + 1 : 1;
        this.matrix = Array.from({ length: Math.max(1, rows) }, () => []);
      }
      while (this.matrix.length <= row && Number.isFinite(row)) this.matrix.push([]);
      if (Number.isFinite(row)) {
        if (!Array.isArray(this.matrix[row])) this.matrix[row] = [];
        this.matrix[row][col] = event.value;
      }
      this.setStatus("cell write", "info");
      this.setCaption(
        Number.isFinite(row)
          ? `${event.name}[${row}][${col}] = ${valueLabel(event.value)}`
          : `${event.name}[${col}] = ${valueLabel(event.value)}`
      );
      this.render();
      return;
    }
    if (event.type === "MAP_SET" && this.owns(event.name)) {
      this.entries = (event.entries || []).slice();
      this.matrix = null;
      if (event.key !== undefined) {
        this.active = [event.key, event.value];
        this.setStatus("memo write", "info");
        this.setCaption(`${event.name}[${valueLabel(event.key)}] = ${valueLabel(event.value)}`);
      }
      this.render();
      return;
    }
    if (event.type === "VARIABLE_UPDATE" && event.name === this.primary && event.valueType === "list" && !this.data) {
      this.data = cloneData(event.value);
      this.render();
    }
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "dp-stage");
    const top = el("div", "array-topline");
    const kind = this.matrix ? "2D table" : this.entries.length ? "memo map" : "table";
    top.append(
      el("span", "viz-chip", this.primary || "dp"),
      el("span", "viz-muted", `${kind} · ${this.writes} writes`),
      this.legend([{ label: "current cell", tone: "orange" }])
    );
    stage.append(top);

    const matrix = this.matrix || (Array.isArray(this.data) && this.data.every((row) => Array.isArray(row)) ? this.data : null);

    if (matrix && matrix.length) {
      const rows = matrix.length;
      const cols = Math.max(...matrix.map((row) => (Array.isArray(row) ? row.length : 0)), 1);
      const board = el("div", "dp-grid-wrap");
      const grid = el("div", "dp-grid");
      grid.style.gridTemplateColumns = `44px repeat(${cols}, minmax(38px, 1fr))`;
      const corner = el("div", "dp-header corner");
      grid.append(corner);
      for (let col = 0; col < cols; col += 1) grid.append(el("div", "dp-header", String(col)));
      for (let row = 0; row < rows; row += 1) {
        grid.append(el("div", "dp-header row", String(row)));
        for (let col = 0; col < cols; col += 1) {
          const value = Array.isArray(matrix[row]) ? matrix[row][col] : undefined;
          const cell = el("div", "dp-cell");
          cell.dataset.cellIndex = `${row},${col}`;
          if (this.active && this.active[0] === row && this.active[1] === col) cell.classList.add("is-active");
          if (value === undefined || value === null) cell.classList.add("is-empty");
          cell.textContent = value === undefined || value === null ? "·" : valueLabel(value);
          grid.append(cell);
        }
      }
      board.append(grid);
      stage.append(board);
    } else if (this.entries.length) {
      const table = el("div", "dp-memo");
      this.entries.slice(0, 30).forEach((entry) => {
        const item = el("div", "dp-memo-row");
        const key = el("code", "dp-memo-key", valueLabel(entry.key ?? entry[0]));
        const value = el("span", "dp-memo-value", valueLabel(entry.value ?? entry[1]));
        item.append(key, el("span", "dp-memo-arrow", "→"), value);
        table.append(item);
      });
      stage.append(table);
    } else if (Array.isArray(this.data) && this.data.length) {
      const row = el("div", "dp-row");
      this.data.forEach((value, index) => {
        const cell = el("div", "dp-cell wide");
        cell.dataset.cellIndex = String(index);
        if (this.active && String(this.active[1]) === String(index)) cell.classList.add("is-active");
        cell.append(el("span", "dp-index", String(index)), el("span", "dp-value", valueLabel(value)));
        row.append(cell);
      });
      stage.append(row);
    } else {
      this.emptyState("Run a DP solution to fill the table cell by cell.");
      return;
    }
    this.content.append(stage);
  }
}
