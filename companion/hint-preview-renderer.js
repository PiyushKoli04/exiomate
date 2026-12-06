import { el, escapeHTML, icon } from "../assets/js/utils.js";

function valueLabel(value) {
  if (Array.isArray(value) || (value && typeof value === "object")) {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export class HintPreviewRenderer {
  constructor({ container = document.body, session = null, onDismiss = null } = {}) {
    this.container = container;
    this.session = session;
    this.onDismiss = onDismiss;
    this.card = null;
    this.destroyed = false;
    if (this.container) {
      if (getComputedStyle(this.container).position === "static") this.container.style.position = "relative";
    }
  }

  setSession(session) {
    this.session = session;
  }

  show({ problem = null, hint = null, ghost = null, indices = [] } = {}) {
    if (this.destroyed) return null;
    this.clear({ keepGhost: true });
    const spec = ghost || {
      label: hint?.ghostLabel || problem?.visual?.ghostLabel || "Preview the next move",
      indices,
      values: hint?.previewValues || [],
    };
    this.card = el("div", "hint-preview-card");
    const head = el("div", "hint-preview-head");
    const badge = el("span", "hint-preview-badge");
    badge.innerHTML = `${icon("eye", 14)}<span>Ghost preview</span>`;
    const level = el("span", "hint-preview-level", hint ? `hint ${hint.level} · ${hint.kind || "hint"}` : "preview");
    const close = el("button", "icon-btn hint-preview-close");
    close.type = "button";
    close.setAttribute("aria-label", "Dismiss preview");
    close.innerHTML = icon("close", 15);
    close.addEventListener("click", () => {
      this.clear();
      if (typeof this.onDismiss === "function") this.onDismiss();
    });
    head.append(badge, level, close);

    const body = el("div", "hint-preview-body");
    if (hint) {
      const title = el("strong", "hint-preview-title", hint.title || "Hint");
      const text = el("p", "hint-preview-text", hint.body || "");
      body.append(title, text);
      if (hint.code) {
        const pre = el("pre", "hint-preview-code");
        const code = document.createElement("code");
        code.innerHTML = escapeHTML(hint.code);
        pre.append(code);
        body.append(pre);
      }
    } else {
      body.append(el("p", "hint-preview-text", spec.label || "This is where the next operation will happen."));
    }

    const foot = el("div", "hint-preview-foot");
    const note = el("span", "hint-preview-note");
    note.innerHTML = `${icon("sparkles", 13)} dashed outlines show the next move`;
    foot.append(note);
    if (spec.values?.length) {
      foot.append(el("span", "hint-preview-values", spec.values.map(valueLabel).join(" · ")));
    }
    this.card.append(head, body, foot);
    this.container.append(this.card);
    requestAnimationFrame(() => this.card?.classList.add("is-visible"));

    if (this.session && typeof this.session.showGhost === "function") {
      this.session.showGhost({ label: spec.label, indices: spec.indices || [], values: spec.values || [] });
    }
    return this.card;
  }

  hide() {
    if (!this.card) return;
    this.card.classList.remove("is-visible");
    const node = this.card;
    this.card = null;
    setTimeout(() => node.remove(), 180);
  }

  clear({ keepGhost = false } = {}) {
    this.hide();
    if (!keepGhost && this.session && typeof this.session.clearGhost === "function") {
      this.session.clearGhost();
    }
  }

  destroy() {
    this.destroyed = true;
    this.clear();
    this.session = null;
  }
}

export function createHintPreview(options) {
  return new HintPreviewRenderer(options);
}

