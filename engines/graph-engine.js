import { BaseEngine, el, valueLabel } from "./base-engine.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function normalizeGraph(spec) {
  if (!spec) return { nodes: [], edges: [] };
  if (Array.isArray(spec)) {
    const nodes = spec.map((_, index) => index);
    const edges = [];
    spec.forEach((neighbours, index) => {
      if (Array.isArray(neighbours)) {
        neighbours.forEach((neighbour) => {
          if (!edges.some(([a, b]) => (a === index && b === neighbour) || (a === neighbour && b === index))) {
            edges.push([index, neighbour]);
          }
        });
      }
    });
    return { nodes, edges };
  }
  const edges = Array.isArray(spec.edges) ? spec.edges.filter((edge) => Array.isArray(edge) && edge.length >= 2) : [];
  let nodes = Array.isArray(spec.nodes) ? spec.nodes.slice() : [];
  if (!nodes.length) {
    const set = new Set();
    for (const [from, to] of edges) {
      set.add(from);
      set.add(to);
    }
    nodes = Array.from(set);
  }
  return { nodes, edges };
}

function buildAdjacency(nodes, edges) {
  const adjacency = new Map();
  nodes.forEach((node) => adjacency.set(node, []));
  for (const [from, to] of edges) {
    if (!adjacency.has(from)) adjacency.set(from, []);
    if (!adjacency.has(to)) adjacency.set(to, []);
    adjacency.get(from).push(to);
    adjacency.get(to).push(from);
  }
  return adjacency;
}

export class GraphEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Graph visualizer", icon: "⋈" });
    this.initialGraph = normalizeGraph(options.initialGraph || (Array.isArray(options.initial) ? options.initial : null));
    this.nodes = this.initialGraph.nodes.slice();
    this.edges = this.initialGraph.edges.map((edge) => edge.slice());
    this.adjacency = buildAdjacency(this.nodes, this.edges);
    this.visited = new Set();
    this.queue = [];
    this.active = null;
    this.traversal = [];
    this.lastAction = null;
    this.buildFromEvents = !this.nodes.length;
    if (options.primary) this.primary = options.primary;
    this.reset();
  }

  reset() {
    super.reset();
    this.nodes = this.initialGraph.nodes.slice();
    this.edges = this.initialGraph.edges.map((edge) => edge.slice());
    this.adjacency = buildAdjacency(this.nodes, this.edges);
    this.visited = new Set();
    this.queue = [];
    this.active = null;
    this.traversal = [];
    this.lastAction = null;
    this.render();
    this.setStatus("idle");
  }

  setGraph(graph) {
    const normalized = normalizeGraph(graph);
    if (!normalized.nodes.length) return;
    this.nodes = normalized.nodes;
    this.edges = normalized.edges;
    this.adjacency = buildAdjacency(this.nodes, this.edges);
    this.visited = new Set();
    this.queue = [];
    this.active = null;
    this.traversal = [];
    this.render();
  }

  apply(event) {
    if (event.type === "VARIABLE_UPDATE" && event.name === "graph" && Array.isArray(event.value)) {
      this.setGraph(event.value);
      this.setCaption("Loaded the adjacency list straight from your code.");
      return;
    }
    if (event.type === "QUEUE_ENQUEUE") {
      this.queue = (event.queue || []).slice();
      this.lastAction = { kind: "enqueue", value: event.value };
      this.setStatus("enqueue", "ok");
      this.setCaption(`Enqueued node ${valueLabel(event.value)}.`);
      this.render();
      return;
    }
    if (event.type === "QUEUE_DEQUEUE") {
      this.queue = (event.queue || []).slice();
      this.lastAction = { kind: "dequeue", value: event.value };
      this.setStatus("dequeue", "warn");
      this.setCaption(`Dequeued node ${valueLabel(event.value)} — it joins the traversal next.`);
      this.render();
      return;
    }
    if (event.type === "SET_UPDATE" && /visited|seen/i.test(event.name || "")) {
      this.visited = new Set((event.entries || []).map((value) => String(value)));
      this.setCaption(`${event.name} = {${Array.from(this.visited).map(String).join(", ")}}`);
      this.render();
      return;
    }
    if (event.type === "GRAPH_VISIT" && event.node !== undefined) {
      const key = String(event.node);
      if (this.visited.has(key) && this.active === key) return;
      this.visited.add(key);
      this.active = key;
      if (this.traversal[this.traversal.length - 1] !== event.node) this.traversal.push(event.node);
      this.lastAction = { kind: "visit", value: event.node };
      this.setStatus("visit", "info");
      this.setCaption(`Visit node ${valueLabel(event.node)}.`);
      this.render();
    }
  }

  layout() {
    const positions = new Map();
    const count = this.nodes.length;
    const height = count <= 12 ? 330 : Math.max(330, Math.ceil(count / 5) * 96 + 80);
    if (count === 1) {
      positions.set(this.nodes[0], { x: 300, y: 165 });
    } else if (count <= 12) {
      const rx = count <= 7 ? 210 : 232;
      const ry = count <= 7 ? 108 : 118;
      this.nodes.forEach((node, index) => {
        const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
        positions.set(node, { x: 300 + Math.cos(angle) * rx, y: 160 + Math.sin(angle) * ry });
      });
    } else {
      const cols = 6;
      this.nodes.forEach((node, index) => {
        const row = Math.floor(index / cols);
        const col = index % cols;
        positions.set(node, { x: 60 + col * 96, y: 54 + row * 90 });
      });
    }
    return { positions, height };
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "graph-stage");
    const top = el("div", "array-topline");
    top.append(
      el("span", "viz-chip", this.primary || "graph"),
      this.legend([
        { label: "visited", tone: "ok" },
        { label: "in queue", tone: "info" },
        { label: "active", tone: "orange" },
      ]),
      el("span", "viz-muted", `${this.nodes.length} nodes · ${this.edges.length} edges`)
    );
    stage.append(top);

    if (!this.nodes.length) {
      this.emptyState("Bind a graph variable or provide an initial graph to draw it.");
      return;
    }

    const { positions, height } = this.layout();
    const board = el("div", "graph-board");
    board.style.height = `${height}px`;
    const canvas = svg("svg", {
      viewBox: `0 0 600 ${height}`,
      class: "graph-svg",
      role: "img",
      "aria-label": "Graph visualization",
    });

    const seenEdges = new Set();
    for (const [from, to] of this.edges) {
      if (!positions.has(from) || !positions.has(to)) continue;
      const key = [String(from), String(to)].sort().join("::");
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      const a = positions.get(from);
      const b = positions.get(to);
      const activeEdge =
        (this.active === String(from) && this.queue.map(String).includes(String(to))) ||
        (this.active === String(to) && this.queue.map(String).includes(String(from)));
      const line = svg("line", {
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        class: `graph-edge${activeEdge ? " is-active" : ""}`,
      });
      canvas.append(line);
    }

    this.nodes.forEach((node, index) => {
      const { x, y } = positions.get(node);
      const key = String(node);
      const classes = ["graph-node"];
      if (this.visited.has(key)) classes.push("is-visited");
      if (this.queue.map(String).includes(key)) classes.push("is-queued");
      if (this.active === key) classes.push("is-active");
      const group = svg("g", {
        class: classes.join(" "),
        transform: `translate(${x}, ${y})`,
      });
      group.dataset.nodeIndex = String(index);
      const circle = svg("circle", { r: 23 });
      const label = svg("text", { "text-anchor": "middle", "dominant-baseline": "central" });
      label.textContent = valueLabel(node);
      const title = svg("title");
      title.textContent = `Node ${valueLabel(node)}`;
      group.append(title, circle, label);
      canvas.append(group);
    });

    board.append(canvas);
    stage.append(board);

    const tray = el("div", "graph-tray");
    const queueTray = el("div", "graph-queue");
    queueTray.append(el("span", "graph-tray-label", "queue"));
    if (!this.queue.length) {
      queueTray.append(el("span", "viz-muted", "empty"));
    } else {
      this.queue.slice(0, 10).forEach((value) => queueTray.append(el("span", "graph-chip queue", valueLabel(value))));
    }
    const visitedTray = el("div", "graph-visited");
    visitedTray.append(el("span", "graph-tray-label", "visited"));
    if (!this.visited.size) {
      visitedTray.append(el("span", "viz-muted", "none yet"));
    } else {
      Array.from(this.visited).slice(0, 10).forEach((value) => visitedTray.append(el("span", "graph-chip visited", value)));
    }
    const orderTray = el("div", "graph-order");
    orderTray.append(el("span", "graph-tray-label", "order"));
    if (!this.traversal.length) {
      orderTray.append(el("span", "viz-muted", "—"));
    } else {
      this.traversal.slice(-12).forEach((value) => orderTray.append(el("span", "graph-chip order", valueLabel(value))));
    }
    tray.append(queueTray, visitedTray, orderTray);
    stage.append(tray);
    this.content.append(stage);
  }
}
