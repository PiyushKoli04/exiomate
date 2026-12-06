const FALLBACK_HINTS = [
  {
    level: 1,
    kind: "nudge",
    title: "A gentle nudge",
    body: "Slow down and restate the goal in one sentence. What is the smallest example you can trace by hand?",
  },
  {
    level: 2,
    kind: "technique",
    title: "The technique",
    body: "Name the pattern before writing code: two pointers, hash map, stack, BFS, recursion, or DP? The right pattern usually names the state you need to track.",
  },
  {
    level: 3,
    kind: "pseudocode",
    title: "Pseudocode",
    body: "Write the loop order, the update inside it, and the invariant that stays true after every iteration.",
  },
  {
    level: 4,
    kind: "snippet",
    title: "A concrete step",
    body: "Implement the update rule first. Then add the base case or edge-case guard and trace one tiny input.",
  },
];

export class HintEngine {
  constructor({ problem = null, onUpdate = null, maxHints = 4 } = {}) {
    this.problem = problem;
    this.onUpdate = onUpdate;
    this.maxHints = maxHints;
    this.index = -1;
    this.revealed = [];
    this.listeners = new Set();
  }

  get hints() {
    const hints = Array.isArray(this.problem?.hints) && this.problem.hints.length ? this.problem.hints : FALLBACK_HINTS;
    return hints.slice(0, this.maxHints);
  }

  get used() {
    return this.revealed.length;
  }

  get hasMore() {
    return this.revealed.length < this.hints.length;
  }

  get current() {
    return this.index >= 0 ? this.revealed[this.index] || this.revealed[this.revealed.length - 1] : null;
  }

  setProblem(problem) {
    this.problem = problem;
    this.reset();
  }

  reset() {
    this.index = -1;
    this.revealed = [];
    this.notify();
  }

  next() {
    if (!this.hasMore) return null;
    const hint = this.hints[this.used];
    this.revealed.push(hint);
    this.index = this.revealed.length - 1;
    this.notify();
    return hint;
  }

  stepBack() {
    if (!this.revealed.length) return null;
    this.revealed.pop();
    this.index = this.revealed.length - 1;
    this.notify();
    return this.current;
  }

  revealTo(level) {
    const target = Math.max(0, Math.min(Number(level) || 1, this.hints.length));
    while (this.revealed.length < target) {
      this.revealed.push(this.hints[this.revealed.length]);
    }
    this.index = this.revealed.length - 1;
    this.notify();
    return this.current;
  }

  preview() {
    if (this.hasMore) return this.hints[this.used];
    return this.hints[this.hints.length - 1] || null;
  }

  ghostSpec(hint = this.current) {
    if (!this.problem) return null;
    const visual = this.problem.visual || {};
    const label = hint?.ghostLabel || visual.ghostLabel || "Preview the next move";
    const indices = hint?.indices || visual.ghostIndices || [];
    return { label: `${label} · hint ${hint?.level || 1}`, indices };
  }

  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    const state = {
      problemId: this.problem?.id || null,
      used: this.used,
      total: this.hints.length,
      current: this.current,
      hasMore: this.hasMore,
    };
    if (typeof this.onUpdate === "function") this.onUpdate(state);
    for (const listener of this.listeners) listener(state);
  }
}

export function createHintEngine(options) {
  return new HintEngine(options);
}

export function hintKindLabel(kind) {
  return {
    nudge: "Nudge",
    technique: "Technique",
    pseudocode: "Pseudocode",
    snippet: "Snippet",
  }[kind] || "Hint";
}
