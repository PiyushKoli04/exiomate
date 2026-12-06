import { BaseEngine, el, valueLabel } from "./base-engine.js";

function entryPair(entry) {
  if (Array.isArray(entry)) return { key: entry[0], value: entry[1] };
  if (entry && typeof entry === "object") {
    return { key: entry.key ?? entry[0], value: entry.value ?? entry[1] };
  }
  return { key: entry, value: undefined };
}

export class HashEngine extends BaseEngine {
  constructor(container, options = {}) {
    super(container, { ...options, engineLabel: options.engineLabel || "Hash map visualizer", icon: "#" });
    this.entries = [];
    this.kind = options.primary ? "map" : "map";
    this.activeKey = null;
    this.updates = 0;
    this.reset();
  }

  reset() {
    super.reset();
    this.entries = [];
    this.kind = "map";
    this.activeKey = null;
    this.updates = 0;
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
    if (event.type === "MAP_SET" && this.owns(event.name)) {
      this.kind = "map";
      this.entries = Array.isArray(event.entries) ? event.entries.slice() : this.entries;
      this.activeKey = event.key ?? null;
      this.updates += 1;
      this.setStatus("map write", "info");
      this.setCaption(
        event.key !== undefined
          ? `${event.name}[${valueLabel(event.key)}] = ${valueLabel(event.value)}`
          : `${event.name} initialized as a map.`
      );
      this.render();
      return;
    }
    if (event.type === "SET_UPDATE" && this.owns(event.name)) {
      this.kind = "set";
      const next = Array.isArray(event.entries) ? event.entries.slice() : [];
      if (next.length > this.entries.length) {
        const keys = new Set(this.entries.map((entry) => String(entryPair(entry).key)));
        const added = next.map(entryPair).find((pair) => !keys.has(String(pair.key)));
        this.activeKey = added ? added.key : null;
      }
      this.entries = next;
      this.updates += 1;
      this.setStatus("set update", "info");
      this.setCaption(
        this.activeKey !== null && this.activeKey !== undefined
          ? `${event.name}.add(${valueLabel(this.activeKey)}) — membership is now O(1).`
          : `${event.name} holds ${this.entries.length} unique values.`
      );
      this.render();
    }
  }

  render() {
    this.content.innerHTML = "";
    const stage = el("div", "hash-stage");
    const top = el("div", "array-topline");
    top.append(
      el("span", "viz-chip", this.primary || "hash"),
      el("span", "viz-muted", `${this.entries.length} ${this.kind === "set" ? "members" : "keys"}`),
      this.legend([{ label: "latest write", tone: "orange" }])
    );
    stage.append(top);

    if (!this.entries.length) {
      const empty = el("div", "hash-empty");
      empty.append(el("span", "hash-empty-icon", "#"));
      empty.append(el("p", "", "Buckets are empty. Inserts will populate the table."));
      stage.append(empty);
      this.content.append(stage);
      return;
    }

    const grid = el("div", "hash-grid");
    this.entries.slice(0, 40).forEach((entry) => {
      const { key, value } = entryPair(entry);
      const card = el("div", "hash-entry");
      if (String(key) === String(this.activeKey)) card.classList.add("is-active");
      const keyEl = el("code", "hash-key", valueLabel(key));
      if (this.kind === "map" && value !== undefined) {
        card.append(keyEl, el("span", "hash-arrow", "→"), el("span", "hash-value", valueLabel(value)));
      } else {
        card.append(keyEl);
      }
      grid.append(card);
    });
    stage.append(grid);
    if (this.entries.length > 40) {
      stage.append(el("div", "hash-more", `+${this.entries.length - 40} more entries`));
    }
    this.content.append(stage);
  }
}
