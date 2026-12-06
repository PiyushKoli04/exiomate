export class StateManager {
  constructor(initial = {}) {
    this.state = { ...initial };
    this.listeners = new Map();
  }

  get(key) {
    return this.state[key];
  }

  set(key, value) {
    const previous = this.state[key];
    if (previous === value) return;
    this.state[key] = value;
    this.notify(key, value, previous);
  }

  patch(patch) {
    for (const [key, value] of Object.entries(patch)) this.set(key, value);
  }

  subscribe(key, listener) {
    if (!this.listeners.has(key)) this.listeners.set(key, new Set());
    this.listeners.get(key).add(listener);
    return () => this.listeners.get(key).delete(listener);
  }

  notify(key, value, previous) {
    const listeners = this.listeners.get(key);
    if (listeners) for (const listener of listeners) listener(value, previous, this.state);
    const all = this.listeners.get("*");
    if (all) for (const listener of all) listener(value, previous, this.state, key);
  }
}

export function createStore(initial) {
  return new StateManager(initial);
}
