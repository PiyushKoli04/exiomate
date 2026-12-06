import { ArrayEngine } from "./array-engine.js";
import { SortingEngine } from "./sorting-engine.js";
import { StackEngine } from "./stack-engine.js";
import { QueueEngine } from "./queue-engine.js";
import { LinkedListEngine } from "./linked-list-engine.js";
import { TreeEngine } from "./tree-engine.js";
import { GraphEngine } from "./graph-engine.js";
import { RecursionEngine } from "./recursion-engine.js";
import { DPEngine } from "./dp-engine.js";
import { BitEngine } from "./bit-engine.js";
import { HashEngine } from "./hash-engine.js";
import { FlowEngine } from "./flow-engine.js";

const ALIASES = {
  heap: "tree",
  binary: "bit",
  bits: "bit",
  grid: "dp",
  matrix: "dp",
  memo: "hash",
  map: "hash",
  set: "hash",
  list: "array",
  recursion: "recursion",
};

export const ENGINE_CLASSES = {
  array: ArrayEngine,
  sorting: SortingEngine,
  stack: StackEngine,
  queue: QueueEngine,
  "linked-list": LinkedListEngine,
  tree: TreeEngine,
  graph: GraphEngine,
  recursion: RecursionEngine,
  dp: DPEngine,
  bit: BitEngine,
  hash: HashEngine,
  flow: FlowEngine,
};

export const ENGINE_INFO = {
  array: { label: "Array", icon: "▦" },
  sorting: { label: "Sorting bars", icon: "▥" },
  stack: { label: "Stack", icon: "▤" },
  queue: { label: "Queue", icon: "⇥" },
  "linked-list": { label: "Linked list", icon: "⇄" },
  tree: { label: "Tree / heap", icon: "⩙" },
  graph: { label: "Graph", icon: "⋈" },
  recursion: { label: "Call stack", icon: "↻" },
  dp: { label: "DP table", icon: "▦" },
  bit: { label: "Binary", icon: "01" },
  hash: { label: "Hash map / set", icon: "#" },
  flow: { label: "Execution flow", icon: "≋" },
};

export function resolveEngineName(name) {
  if (!name) return "array";
  if (ENGINE_CLASSES[name]) return name;
  return ALIASES[name] || "array";
}

export function createEngine(name, container, options = {}) {
  const resolved = resolveEngineName(name);
  const EngineClass = ENGINE_CLASSES[resolved];
  const info = ENGINE_INFO[resolved] || ENGINE_INFO.array;
  return new EngineClass(container, {
    engine: resolved,
    engineLabel: options.engineLabel || info.label,
    icon: options.icon || info.icon,
    ...options,
  });
}

export {
  ArrayEngine,
  SortingEngine,
  StackEngine,
  QueueEngine,
  LinkedListEngine,
  TreeEngine,
  GraphEngine,
  RecursionEngine,
  DPEngine,
  BitEngine,
  HashEngine,
  FlowEngine,
};
