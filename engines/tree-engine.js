import { BaseEngine, arrayValues, el, valueLabel } from "./base-engine.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

export class TreeEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Tree visualizer", icon: "⩙" });
    this.values = arrayValues(options.initialTree || options.initial).slice();
    this.initialValues = this.values.slice();
    this.hasInitial = this.values.length > 0;
    this.visited = new Set();
    this.active = null;
    this.action = null;
    this.reset();
  }

  reset() {
    super.reset();
    this.values = this.initialValues.slice();
    this.visited = new Set();
    this.active = null;
    this.action = null;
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
    if (event.type === "HEAP_PUSH" || event.type === "HEAP_POP") {
      if (this.primary && event.name !== this.primary) return;
      if (!this.primary) this.setPrimary(event.name);
      this.values = arrayValues(event.heap).slice();
      this.hasInitial = this.hasInitial || this.values.length > 0;
      this.action = {
        type: event.type === "HEAP_PUSH" ? "push" : "pop",
        value: event.value,
      };
      this.setStatus(this.action.type, this.action.type === "push" ? "info" : "warn");
      this.setCaption(
        this.action.type === "push"
          ? `Pushed ${valueLabel(event.value)} — it bubbles up to restore heap order.`
          : `Popped ${valueLabel(event.value)} from the root — the last leaf moves up, then sifts down.`
      );
      this.render();
      return;
    }
    if (event.type === "TREE_STRUCTURE" || event.type === "ARRAY_WRITE") {
      if (!this.owns(event.name)) return;
      if (!/tree|heap/i.test(event.name)) return;
      this.values = arrayValues(event.array).slice();
      this.hasInitial = this.hasInitial || this.values.length > 0;
      this.render();
      return;
    }
    if (event.type === "TREE_VISIT") {
      if (event.name && this.primary && !this.owns(event.name)) return;
      if (typeof event.index === "number" && event.index >= 0) {
        this.visited.add(event.index);
        this.active = event.index;
        this.action = { type: "visit", value: event.value };
        this.setStatus(`visit ${event.index}`, "info");
        this.setCaption(`Visited ${this.primary || "tree"}[${event.index}] = ${valueLabel(event.value)}.`);
        this.render();
      }
      return;
    }
  }

  layout() {
    const nodes = [];
    const positions = new Map();
    const limit = Math.min(this.values.length, 63);
    let maxDepth = 0;
    for (let index = 0; index < limit; index += 1) {
      const value = this.values[index];
      if (value === null || value === undefined) continue;
      const depth = Math.floor(Math.log2(index + 1));
      const slots = 2 ** depth;
      const position = index - (slots - 1);
      maxDepth = Math.max(maxDepth, depth);
      const x = slots <= 1 ? 300 : 40 + ((position + 0.5) / slots) * 520;
      positions.set(index, { x, y: 34 + depth * 78 });
      nodes.push({ index, value, depth });
    }
    const height = Math.max(190, 34 + maxDepth * 78 + 46);
    const edges = [];
    for (const node of nodes) {
      if (node.index === 0) continue;
      const parentIndex = Math.floor((node.index - 1) / 2);
      if (positions.has(parentIndex)) {
        edges.push([positions.get(parentIndex), positions.get(node.index)]);
      }
    }
    return { nodes, edges, positions, height };
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "tree-stage");
    const top = el("div", "array-topline");
    const kind = this.options.layout === "heap" || this.primary === "heap" ? "heap" : "tree";
    top.append(
      el("span", "viz-chip", this.primary || kind),
      this.legend([
        { label: "visited", tone: "ok" },
        { label: "active", tone: "orange" },
      ]),
      el("span", "viz-muted", kind === "heap" ? "complete binary tree" : "level-order storage")
    );
    stage.append(top);

    if (!this.values.length) {
      this.emptyState("The tree will appear here once the trace binds its level-order array.");
      return;
    }

    const { nodes, edges, positions, height } = this.layout();
    const board = el("div", "tree-board");
    board.style.height = `${height}px`;
    const canvas = svg("svg", {
      viewBox: `0 0 600 ${height}`,
      class: "tree-svg",
      role: "img",
      "aria-label": "Binary tree visualization",
    });

    for (const [from, to] of edges) {
      const line = svg("line", {
        x1: from.x,
        y1: from.y + 22,
        x2: to.x,
        y2: to.y - 22,
        class: "tree-edge",
      });
      canvas.append(line);
    }

    for (const node of nodes) {
      const { x, y } = positions.get(node.index);
      const group = svg("g", {
        class: `tree-node${this.visited.has(node.index) ? " is-visited" : ""}${this.active === node.index ? " is-active" : ""}`,
        transform: `translate(${x}, ${y})`,
      });
      group.dataset.nodeIndex = String(node.index);
      const circle = svg("circle", { r: 23 });
      const label = svg("text", { "text-anchor": "middle", "dominant-baseline": "central" });
      label.textContent = valueLabel(node.value);
      const indexTag = svg("text", { class: "tree-node-index", x: 0, y: 32, "text-anchor": "middle" });
      indexTag.textContent = `[${node.index}]`;
      const title = svg("title");
      title.textContent = `Index ${node.index} · value ${valueLabel(node.value)}`;
      group.append(title, circle, label, indexTag);
      canvas.append(group);
    }
    board.append(canvas);
    stage.append(board);

    if (this.action && (this.action.type === "push" || this.action.type === "pop")) {
      const toast = el("div", `heap-action ${this.action.type}`);
      toast.textContent = `${this.action.type === "push" ? "↑ push" : "↓ pop"} ${valueLabel(this.action.value)}`;
      stage.append(toast);
    }
    this.content.append(stage);
  }
}
