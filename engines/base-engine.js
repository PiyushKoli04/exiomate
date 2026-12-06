export function el(tag, className = "", text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

export function valueLabel(value) {
  if (value === null || value === undefined) return "None";
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export function arrayValues(value) {
  return Array.isArray(value) ? value : [];
}

export class BaseEngine {
  constructor(container, options = {}) {
    this.container = container;
    this.options = options;
    this.primary = options.primary || null;
    this.engineName = options.engineLabel || options.engine || "Visualizer";
    this.destroyed = false;
    this.container.innerHTML = "";
    this.container.classList.add("viz-stage");

    this.root = el("div", "viz-engine");
    this.header = el("div", "viz-engine-head");
    this.title = el("div", "viz-engine-title");
    this.titleIcon = el("span", "viz-engine-icon", options.icon || "◎");
    this.titleText = el("span", "viz-engine-name", this.engineName);
    this.primaryChip = el("code", "viz-primary", this.primary || "trace");
    this.title.append(this.titleIcon, this.titleText, this.primaryChip);
    this.status = el("div", "viz-engine-status");
    this.header.append(this.title, this.status);

    this.content = el("div", "viz-engine-body");
    this.caption = el("div", "viz-caption", "Press play or step through the trace.");
    this.ghostLayer = el("div", "viz-ghost-layer");
    this.root.append(this.header, this.content, this.caption, this.ghostLayer);
    this.container.append(this.root);
    this.updateHeader();
  }

  updateHeader() {
    if (this.primary) this.primaryChip.textContent = this.primary;
    this.primaryChip.style.display = this.primary ? "" : "none";
  }

  setStatus(text, tone = "") {
    this.status.textContent = text;
    this.status.className = "viz-engine-status" + (tone ? ` ${tone}` : "");
  }

  setCaption(text) {
    this.caption.textContent = text || "";
  }

  setPrimary(name) {
    if (!name) return;
    this.primary = name;
    this.updateHeader();
  }

  matches(name) {
    if (!name) return false;
    if (!this.primary) {
      this.setPrimary(name);
      return true;
    }
    return name === this.primary;
  }

  matchesAny(name) {
    return !this.primary || name === this.primary;
  }

  reset() {
    this.content.innerHTML = "";
    this.caption.textContent = "";
    this.setStatus("");
    this.clearGhost();
    this.updateHeader();
  }

  apply() {}

  ghost({ label = "Preview", indices = [], values = [], tone = "orange" } = {}) {
    this.clearGhost();
    if (!this.ghostLayer) return;
    const banner = el("div", `viz-ghost-banner ${tone}`);
    const spark = el("span", "viz-ghost-spark", "✦");
    const text = el("span", "viz-ghost-text", label);
    banner.append(spark, text);
    if (values.length) {
      const vals = el("span", "viz-ghost-values", values.map(valueLabel).join(" · "));
      banner.append(vals);
    }
    this.ghostLayer.append(banner);
    const targets = new Set(indices.map(String));
    this.content.querySelectorAll("[data-cell-index], [data-node-index], [data-point-index]").forEach((node) => {
      const key = node.dataset.cellIndex ?? node.dataset.nodeIndex ?? node.dataset.pointIndex;
      if (key !== undefined && targets.has(String(key))) node.classList.add("ghost-target");
    });
    if (typeof this.onGhost === "function") this.onGhost({ label, indices, values, tone });
  }

  clearGhost() {
    if (!this.ghostLayer) return;
    this.ghostLayer.innerHTML = "";
    if (this.content) {
      this.content.querySelectorAll(".ghost-target").forEach((node) => node.classList.remove("ghost-target"));
    }
  }

  emptyState(text) {
    const wrap = el("div", "viz-empty");
    const icon = el("div", "viz-empty-icon", "⌁");
    const message = el("p", "", text);
    wrap.append(icon, message);
    this.content.append(wrap);
  }

  legend(items = []) {
    const row = el("div", "viz-legend");
    for (const item of items) {
      const chip = el("span", "viz-legend-item");
      const dot = el("i", `viz-dot ${item.tone || "muted"}`);
      chip.append(dot, document.createTextNode(item.label));
      row.append(chip);
    }
    return row;
  }

  destroy() {
    this.destroyed = true;
    this.container.innerHTML = "";
  }
}
