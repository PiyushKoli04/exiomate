export const EVENTS = Object.freeze({
  LINE: "LINE",
  VARIABLE_UPDATE: "VARIABLE_UPDATE",
  ARRAY_WRITE: "ARRAY_WRITE",
  ARRAY_COMPARE: "ARRAY_COMPARE",
  ARRAY_SWAP: "ARRAY_SWAP",
  POINTER_UPDATE: "POINTER_UPDATE",
  STACK_PUSH: "STACK_PUSH",
  STACK_POP: "STACK_POP",
  STACK_SYNC: "STACK_SYNC",
  QUEUE_ENQUEUE: "QUEUE_ENQUEUE",
  QUEUE_DEQUEUE: "QUEUE_DEQUEUE",
  NODE_INSERT: "NODE_INSERT",
  NODE_DELETE: "NODE_DELETE",
  FUNCTION_CALL: "FUNCTION_CALL",
  FUNCTION_RETURN: "FUNCTION_RETURN",
  GRAPH_VISIT: "GRAPH_VISIT",
  TREE_VISIT: "TREE_VISIT",
  TREE_STRUCTURE: "TREE_STRUCTURE",
  DP_SET: "DP_SET",
  MAP_SET: "MAP_SET",
  SET_UPDATE: "SET_UPDATE",
  HEAP_PUSH: "HEAP_PUSH",
  HEAP_POP: "HEAP_POP",
  OUTPUT: "OUTPUT",
});

export const EVENT_LABELS = Object.freeze({
  LINE: "Executing line",
  VARIABLE_UPDATE: "Variable update",
  ARRAY_WRITE: "Array write",
  ARRAY_COMPARE: "Array compare",
  ARRAY_SWAP: "Array swap",
  POINTER_UPDATE: "Pointer move",
  STACK_PUSH: "Stack push",
  STACK_POP: "Stack pop",
  STACK_SYNC: "Stack update",
  QUEUE_ENQUEUE: "Queue enqueue",
  QUEUE_DEQUEUE: "Queue dequeue",
  NODE_INSERT: "Node insert",
  NODE_DELETE: "Node delete",
  FUNCTION_CALL: "Function call",
  FUNCTION_RETURN: "Function return",
  GRAPH_VISIT: "Graph visit",
  TREE_VISIT: "Tree visit",
  TREE_STRUCTURE: "Tree layout",
  DP_SET: "DP cell write",
  MAP_SET: "Map update",
  SET_UPDATE: "Set update",
  HEAP_PUSH: "Heap push",
  HEAP_POP: "Heap pop",
  OUTPUT: "Output",
});

export function eventLabel(event) {
  return EVENT_LABELS[event && event.type] || (event ? event.type : "");
}

export function isVisualEvent(event) {
  if (!event) return false;
  return !["LINE", "VARIABLE_UPDATE"].includes(event.type);
}

export function eventDescription(event) {
  if (!event) return "";
  switch (event.type) {
    case "ARRAY_COMPARE":
      return event.j === null || event.j === undefined
        ? `${event.name}[${event.i}]`
        : `${event.name}[${event.i}] ↔ ${event.name}[${event.j}]`;
    case "ARRAY_SWAP":
      return `${event.name}[${event.i}] ⇄ ${event.name}[${event.j}]`;
    case "POINTER_UPDATE":
      return `${event.name} → ${event.index}`;
    case "STACK_PUSH":
      return `push(${formatValue(event.value)})`;
    case "STACK_POP":
      return `pop() → ${formatValue(event.value)}`;
    case "QUEUE_ENQUEUE":
      return `enqueue(${formatValue(event.value)})`;
    case "QUEUE_DEQUEUE":
      return `dequeue() → ${formatValue(event.value)}`;
    case "FUNCTION_CALL":
      return `${event.name}(${(event.args || []).map(formatValue).join(", ")})`;
    case "FUNCTION_RETURN":
      return `${event.name} returns ${formatValue(event.value)}`;
    case "TREE_VISIT":
      return `visit node ${formatValue(event.value)}`;
    case "GRAPH_VISIT":
      return `visit node ${formatValue(event.node)}`;
    case "MAP_SET":
      return event.key !== undefined ? `${event.name}[${formatValue(event.key)}] = ${formatValue(event.value)}` : `${event.name} updated`;
    case "SET_UPDATE":
      return `${event.name}.add(...)`;
    case "DP_SET":
      return `${event.name}[${event.row}][${event.col}] = ${formatValue(event.value)}`;
    case "OUTPUT":
      return String(event.text || "").trim();
    case "VARIABLE_UPDATE":
      return `${event.name} = ${formatValue(event.value)}`;
    default:
      return eventLabel(event);
  }
}

export function formatValue(value) {
  if (value === null || value === undefined) return "None";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export class TraceRecorder {
  constructor(limit = 1600) {
    this.limit = limit;
    this.events = [];
    this.truncated = false;
  }

  push(event) {
    if (this.events.length >= this.limit) {
      this.truncated = true;
      return;
    }
    this.events.push(event);
  }

  all() {
    return this.events;
  }
}
