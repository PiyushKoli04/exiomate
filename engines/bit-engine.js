import { BaseEngine, el, valueLabel } from "./base-engine.js";

function bitWidth(value) {
  if (!Number.isFinite(value) || value <= 0) return 8;
  const needed = Math.floor(Math.log2(value)) + 1;
  return Math.min(32, Math.max(8, Math.ceil(needed / 8) * 8));
}

export class BitEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Binary visualizer", icon: "01" });
    this.inputValues = Array.isArray(options.initial) ? options.initial.slice() : [];
    this.value = 0;
    this.previous = undefined;
    this.inputActive = null;
    this.hasValue = false;
    this.reset();
  }

  reset() {
    super.reset();
    this.value = 0;
    this.previous = undefined;
    this.inputActive = null;
    this.hasValue = false;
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
    if (event.type === "VARIABLE_UPDATE") {
      if (event.name === "value" || event.name === "num") {
        const index = this.inputValues.findIndex((item) => String(item) === String(event.value));
        if (index >= 0) {
          this.inputActive = index;
          this.render();
        }
      }
      if (!this.owns(event.name)) return;
      if (typeof event.value !== "number") return;
      this.previous = this.hasValue ? this.value : undefined;
      this.value = event.value;
      this.hasValue = true;
      this.setStatus(`0b${(this.value >>> 0).toString(2)}`, "info");
      this.setCaption(
        this.previous === undefined
          ? `${event.name} starts at ${event.value}.`
          : `${event.name}: ${this.previous} → ${event.value}`
      );
      this.render();
    }
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "bit-stage");
    const width = bitWidth(this.value);
    const bits = (this.value >>> 0).toString(2).padStart(width, "0").slice(-width);
    const top = el("div", "array-topline");
    const decimal = el("span", "bit-decimal", String(this.value));
    const hex = el("span", "viz-chip", `0x${(this.value >>> 0).toString(16).toUpperCase()}`);
    top.append(
      el("span", "viz-chip", this.primary || "value"),
      decimal,
      hex,
      el("span", "viz-muted", `${bits.split("").filter((bit) => bit === "1").length} set bits`)
    );
    stage.append(top);

    const board = el("div", "bit-board");
    const labels = el("div", "bit-labels");
    const cells = el("div", "bit-cells");
    const powers = el("div", "bit-powers");
    for (let index = 0; index < width; index += 1) {
      const bit = bits[index];
      const power = width - 1 - index;
      const cellWrap = el("div", "bit-cell-wrap");
      const label = el("span", "bit-label", `b${power}`);
      const cell = el("div", `bit-cell${bit === "1" ? " is-one" : " is-zero"}`);
      cell.dataset.cellIndex = String(index);
      cell.textContent = bit;
      const weight = el("span", "bit-weight", String(2 ** power));
      cellWrap.append(label, cell, weight);
      cells.append(cellWrap);
    }
    labels.remove();
    powers.remove();
    board.append(cells);
    stage.append(board);

    const footer = el("div", "bit-footer");
    if (this.previous !== undefined) {
      const delta = el("span", "bit-delta");
      delta.textContent = `${this.previous} → ${this.value}`;
      footer.append(delta);
    }
    if (this.inputValues.length) {
      const input = el("div", "bit-input");
      input.append(el("span", "graph-tray-label", "input"));
      this.inputValues.slice(0, 16).forEach((value, index) => {
        const chip = el("span", "bit-input-chip", valueLabel(value));
        if (this.inputActive === index) chip.classList.add("is-active");
        input.append(chip);
      });
      footer.append(input);
    }
    if (footer.childNodes.length) stage.append(footer);
    this.content.append(stage);
  }
}
