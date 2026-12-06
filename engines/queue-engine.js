import { BaseEngine, arrayValues, el, valueLabel } from "./base-engine.js";

function isQueueName(name) {
  return /^(queue|q)$/i.test(name || "");
}

export class QueueEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Queue visualizer", icon: "⇥" });
    this.hasInitial = Array.isArray(options.initial) && options.initial.length > 0;
    this.initialItems = this.hasInitial ? options.initial.slice() : [];
    this.items = this.initialItems.slice();
    this.lastAction = null;
    if (options.primary) this.primary = options.primary;
    this.reset();
  }

  reset() {
    super.reset();
    this.items = this.initialItems.slice();
    this.lastAction = null;
    this.render();
    this.setStatus("idle");
  }

  owns(name) {
    if (this.primary) return name === this.primary;
    if (isQueueName(name)) {
      this.primary = name;
      this.updateHeader();
      return true;
    }
    return false;
  }

  apply(event) {
    if (event.type === "ARRAY_WRITE" && this.owns(event.name)) {
      this.items = arrayValues(event.array).slice();
      this.render();
      return;
    }
    if (event.type === "QUEUE_ENQUEUE" && this.owns(event.name)) {
      this.items = arrayValues(event.queue).slice();
      this.lastAction = { kind: "enqueue", value: event.value };
      this.setStatus("enqueue", "ok");
      this.setCaption(`Enqueued ${valueLabel(event.value)} at the back.`);
      this.render();
      return;
    }
    if (event.type === "QUEUE_DEQUEUE" && this.owns(event.name)) {
      this.items = arrayValues(event.queue).slice();
      this.lastAction = { kind: "dequeue", value: event.value };
      this.setStatus("dequeue", "warn");
      this.setCaption(`Dequeued ${valueLabel(event.value)} from the front.`);
      this.render();
    }
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "queue-stage");
    const top = el("div", "array-topline");
    top.append(
      el("span", "viz-chip", this.primary || "queue"),
      el("span", "viz-muted", `${this.items.length} in line`),
      this.legend([{ label: "front leaves first", tone: "orange" }])
    );
    stage.append(top);

    if (!this.items.length) {
      const empty = el("div", "queue-empty");
      empty.innerHTML = "<div class='queue-lane'><span class='queue-slot'>front</span><span class='queue-slot'>back</span></div><p>The queue is empty. Enqueue a value to start the line.</p>";
      stage.append(empty);
      this.content.append(stage);
      return;
    }

    const lane = el("div", "queue-lane");
    const front = el("div", "queue-end front");
    front.append(el("span", "queue-end-label", "FRONT"), el("span", "queue-end-arrow", "→"));
    lane.append(front);
    this.items.slice(0, 24).forEach((value, index) => {
      const item = el("div", "queue-item");
      item.dataset.cellIndex = String(index);
      if (index === 0) item.classList.add("is-front");
      if (index === this.items.length - 1) item.classList.add("is-back");
      if (this.lastAction && index === 0 && this.lastAction.kind === "dequeue") item.classList.add("just-left");
      if (this.lastAction && index === this.items.length - 1 && this.lastAction.kind === "enqueue") item.classList.add("just-joined");
      item.append(el("span", "queue-pos", String(index)), el("span", "queue-value", valueLabel(value)));
      lane.append(item);
    });
    const back = el("div", "queue-end back");
    back.append(el("span", "queue-end-arrow", "→"), el("span", "queue-end-label", "BACK"));
    lane.append(back);
    stage.append(lane);

    if (this.items.length > 24) {
      stage.append(el("div", "queue-more", `+${this.items.length - 24} more`));
    }

    if (this.lastAction) {
      const toast = el("div", `queue-action ${this.lastAction.kind}`);
      toast.textContent = `${this.lastAction.kind === "enqueue" ? "↑ enqueue" : "↓ dequeue"} · ${valueLabel(this.lastAction.value)}`;
      stage.append(toast);
    }
    this.content.append(stage);
  }
}
