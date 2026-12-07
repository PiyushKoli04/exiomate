import { el, icon } from "./utils.js";

export function mountVizControls({ container, session, speeds = [0.5, 1, 1.5, 2, 4], labels = true } = {}) {
  if (!container || !session) return null;
  container.innerHTML = "";
  container.classList.add("viz-controls");

  const buttons = el("div", "viz-control-group");
  const back = el("button", "icon-btn");
  back.type = "button";
  back.title = "Previous step";
  back.setAttribute("aria-label", "Previous step");
  back.innerHTML = icon("step-back", 16);

  const play = el("button", "icon-btn primary");
  play.type = "button";
  play.title = "Play trace";
  play.setAttribute("aria-label", "Play trace");
  play.innerHTML = icon("play", 16);

  const next = el("button", "icon-btn");
  next.type = "button";
  next.title = "Next step";
  next.setAttribute("aria-label", "Next step");
  next.innerHTML = icon("step-forward", 16);

  buttons.append(back, play, next);

  const progress = el("div", "viz-progress");
  const range = el("input");
  range.type = "range";
  range.min = "-1";
  range.max = "0";
  range.value = "-1";
  range.setAttribute("aria-label", "Trace position");
  progress.append(range);

  const counter = el("span", "viz-counter", "0 / 0");
  const metrics = el("div", "viz-metrics");
  const metric = (label) => {
    const chip = el("span", "viz-metric");
    const value = el("b", "", "0");
    chip.append(value, document.createTextNode(label));
    return { chip, value };
  };
  const visits = metric("visits");
  const writes = metric("writes");
  const swaps = metric("swaps");
  metrics.append(visits.chip, writes.chip, swaps.chip);
  const speedWrap = el("label", "viz-speed");
  if (labels) speedWrap.append(el("span", "", "Speed"));
  const select = el("select");
  select.setAttribute("aria-label", "Playback speed");
  speeds.forEach((speed) => {
    const option = el("option", "", `${speed}A-`);
    option.value = String(speed);
    if (speed === 1) option.selected = true;
    select.append(option);
  });
  speedWrap.append(select);

  container.append(buttons, progress, counter, metrics, speedWrap);

  const VISIT_TYPES = new Set(["ARRAY_COMPARE", "GRAPH_VISIT", "TREE_VISIT", "FUNCTION_CALL"]);
  const WRITE_TYPES = new Set([
    "ARRAY_WRITE",
    "STACK_PUSH",
    "STACK_POP",
    "QUEUE_ENQUEUE",
    "QUEUE_DEQUEUE",
    "NODE_INSERT",
    "NODE_DELETE",
    "MAP_SET",
    "SET_UPDATE",
    "DP_SET",
    "HEAP_PUSH",
    "HEAP_POP",
    "TREE_STRUCTURE",
  ]);

  function paintMetrics(index) {
    const events = session.events || [];
    let visitCount = 0;
    let writeCount = 0;
    let swapCount = 0;
    for (let i = 0; i <= index && i < events.length; i += 1) {
      const type = events[i]?.type;
      if (VISIT_TYPES.has(type)) visitCount += 1;
      else if (WRITE_TYPES.has(type)) writeCount += 1;
      else if (type === "ARRAY_SWAP") swapCount += 1;
    }
    visits.value.textContent = String(visitCount);
    writes.value.textContent = String(writeCount);
    swaps.value.textContent = String(swapCount);
  }

  let destroyed = false;
  const previousState = session.onStateChange;
  const previousStep = session.onStep;

  function paint(summary) {
    if (destroyed || !summary) return;
    const total = summary.total || 0;
    const index = Number(summary.index);
    const atStart = index < 0;
    const atEnd = total === 0 || index >= total - 1;
    back.disabled = atStart;
    next.disabled = atEnd;
    play.disabled = total === 0;
    play.innerHTML = icon(summary.playing ? "pause" : atEnd && total > 0 ? "reset" : "play", 16);
    play.title = summary.playing ? "Pause trace" : atEnd && total > 0 ? "Replay trace" : "Play trace";
    play.setAttribute("aria-label", play.title);
    range.min = "-1";
    range.max = String(Math.max(-1, total - 1));
    range.value = String(Math.min(index, Math.max(-1, total - 1)));
    range.disabled = total === 0;
    counter.textContent = `${Math.max(0, Math.min(total, index + 1))} / ${total}`;
    paintMetrics(index);
    container.classList.toggle("is-playing", Boolean(summary.playing));
    container.classList.toggle("is-empty", total === 0);
  }

  back.addEventListener("click", () => session.prev());
  next.addEventListener("click", () => session.next());
  play.addEventListener("click", () => {
    const summary = session.summary || {};
    if (summary.playing) session.pause();
    else if (summary.total > 0 && summary.index >= summary.total - 1) {
      session.seek(-1);
      session.play();
    } else session.play();
  });
  range.addEventListener("input", () => session.seek(Number(range.value)));
  select.addEventListener("change", () => session.setSpeed(Number(select.value)));

  session.onStateChange = (summary, source) => {
    paint(summary);
    if (typeof previousState === "function") previousState(summary, source);
  };
  session.onStep = (payload, source) => {
    paint({
      index: payload.index,
      total: payload.total,
      playing: payload.playing,
    });
    if (typeof previousStep === "function") previousStep(payload, source);
  };

  paint(session.summary || { index: -1, total: session.events?.length || 0, playing: false });

  return {
    paint,
    destroy() {
      destroyed = true;
      container.innerHTML = "";
    },
  };
}
