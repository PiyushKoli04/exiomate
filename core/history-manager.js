export class HistoryManager {
  constructor(limit = 100) {
    this.limit = limit;
    this.stack = [];
    this.index = -1;
    this.onChange = null;
  }

  reset(value) {
    this.stack = [value];
    this.index = 0;
    this.changed();
  }

  push(value) {
    if (this.stack[this.index] === value) return;
    this.stack = this.stack.slice(0, this.index + 1);
    this.stack.push(value);
    if (this.stack.length > this.limit) this.stack.shift();
    this.index = this.stack.length - 1;
    this.changed();
  }

  canUndo() {
    return this.index > 0;
  }

  canRedo() {
    return this.index >= 0 && this.index < this.stack.length - 1;
  }

  undo() {
    if (!this.canUndo()) return null;
    this.index -= 1;
    this.changed();
    return this.stack[this.index];
  }

  redo() {
    if (!this.canRedo()) return null;
    this.index += 1;
    this.changed();
    return this.stack[this.index];
  }

  current() {
    return this.stack[this.index] ?? null;
  }

  changed() {
    if (typeof this.onChange === "function") this.onChange(this.current());
  }
}
