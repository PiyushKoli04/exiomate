import { escapeHTML, icon } from "./utils.js";
import { MODE_META, modeMeta } from "./lesson-state.js";

export function modeBadge(mode, label = "", { compact = false } = {}) {
  const meta = modeMeta(mode);
  return `<span class="mode-badge mode-${meta.accent}${compact ? " is-compact" : ""}">${icon(meta.icon, compact ? 11 : 13)}<span>${escapeHTML(label || meta.label)}</span></span>`;
}

export function modeCountsMarkup(state, { compact = false } = {}) {
  return ["study", "interact", "practice"]
    .map((mode) => {
      const meta = MODE_META[mode];
      const count = state?.counts?.[mode] || { done: 0, total: 0 };
      return `<span class="mode-count mode-${meta.accent}${compact ? " is-compact" : ""}" title="${escapeHTML(meta.label)}: ${count.done} of ${count.total} complete">${icon(meta.icon, 11)}<b>${count.done}/${count.total}</b><span>${escapeHTML(meta.label)}</span></span>`;
    })
    .join("");
}

export function modeLegendMarkup() {
  return ["study", "interact", "practice"]
    .map((mode) => {
      const meta = MODE_META[mode];
      return `<div class="mode-legend-item mode-${meta.accent}">${icon(meta.icon, 15)}<div><strong>${escapeHTML(meta.label)}</strong><span>${escapeHTML(meta.blurb)}</span></div></div>`;
    })
    .join("");
}

export function lessonStepChip(step) {
  const meta = modeMeta(step.mode);
  const stateClass = step.done ? " is-done" : step.current ? " is-current" : step.unlocked ? " is-open" : " is-locked";
  return `<button class="lesson-step-chip mode-${meta.accent}${stateClass}" type="button" data-step-id="${escapeHTML(step.id)}" ${step.unlocked ? "" : "disabled"} ${step.current ? 'aria-current="step"' : ""} aria-label="${escapeHTML(`${step.label}${step.done ? ", complete" : step.unlocked ? "" : ", locked"}`)}"><span class="lesson-step-chip-icon">${step.done ? icon("check", 12) : icon(meta.icon, 12)}</span><span>${escapeHTML(step.label)}</span></button>`;
}
