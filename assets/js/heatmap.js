import { clamp, el, escapeHTML, formatDate, parseDateKey, shiftDateKey, todayKey } from "./utils.js";

const RANGE_LABELS = { weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" };

export function heatmapLevel(count) {
  const value = Number(count) || 0;
  if (value <= 0) return 0;
  if (value === 1) return 1;
  if (value === 2) return 2;
  if (value <= 4) return 3;
  return 4;
}

function dateTitle(dateKey, count) {
  return `${formatDate(parseDateKey(dateKey), { weekday: "short" })} · ${count} ${count === 1 ? "action" : "actions"}`;
}

function makeCell(dateKey, count, extraClass = "", label = null) {
  const cell = el("button", `heat-cell level-${heatmapLevel(count)} ${extraClass}`.trim());
  cell.type = "button";
  cell.dataset.date = dateKey;
  cell.dataset.count = String(count);
  cell.title = dateTitle(dateKey, count);
  cell.setAttribute("aria-label", dateTitle(dateKey, count));
  if (label) {
    cell.append(el("span", "heat-cell-label", label));
  }
  return cell;
}

function rangeTotal(heatmap, start, end) {
  let total = 0;
  let cursor = start;
  while (cursor <= end) {
    total += Number(heatmap[cursor]) || 0;
    cursor = shiftDateKey(cursor, 1);
  }
  return total;
}

function weekDaysFor(startKey, count) {
  return Array.from({ length: count }, (_, index) => shiftDateKey(startKey, index));
}

export function renderHeatmap(
  container,
  { heatmap = {}, defaultRange = "yearly", tabs = true, compact = false, onRangeChange = null, onSelect = null } = {}
) {
  let data = { ...heatmap };
  let range = RANGE_LABELS[defaultRange] ? defaultRange : "yearly";
  let destroyed = false;

  container.innerHTML = "";
  container.classList.add("heatmap");
  if (compact) container.classList.add("is-compact");

  const head = el("div", "heatmap-head");
  const title = el("div", "heatmap-title");
  head.append(title);
  let tabWrap = null;
  if (tabs) {
    tabWrap = el("div", "segmented heatmap-tabs");
    tabWrap.setAttribute("role", "group");
    tabWrap.setAttribute("aria-label", "Heatmap range");
    Object.entries(RANGE_LABELS).forEach(([key, label]) => {
      const button = el("button", `segment${key === range ? " is-active" : ""}`, label);
      button.type = "button";
      button.dataset.range = key;
      button.addEventListener("click", () => {
        if (range === key) return;
        range = key;
        tabWrap.querySelectorAll(".segment").forEach((node) => node.classList.toggle("is-active", node.dataset.range === key));
        render();
        if (typeof onRangeChange === "function") onRangeChange(key);
      });
      tabWrap.append(button);
    });
    head.append(tabWrap);
  }
  container.append(head);

  const body = el("div", "heatmap-body");
  container.append(body);
  const foot = el("div", "heatmap-foot");
  container.append(foot);

  function render() {
    if (destroyed) return;
    body.innerHTML = "";
    foot.innerHTML = "";
    title.innerHTML = `<span class="heatmap-title-main">Work activity</span><span class="heatmap-title-count"></span>`;
    const countLabel = title.querySelector(".heatmap-title-count");

    if (range === "weekly") {
      const today = todayKey();
      const start = shiftDateKey(today, -6);
      const days = weekDaysFor(start, 7);
      const grid = el("div", "heat-week");
      days.forEach((key) => {
        const count = Number(data[key]) || 0;
        const cell = makeCell(key, count, key === today ? "is-today" : "", parseDateKey(key).getDate());
        cell.append(el("span", "heat-week-day", parseDateKey(key).toLocaleDateString("en-US", { weekday: "short" })));
        cell.addEventListener("click", () => typeof onSelect === "function" && onSelect(key, count));
        grid.append(cell);
      });
      body.append(grid);
      countLabel.textContent = `${rangeTotal(data, start, today)} actions this week`;
    } else if (range === "monthly") {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const first = new Date(year, month, 1);
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const monthName = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      const grid = el("div", "heat-month");
      ["S", "M", "T", "W", "T", "F", "S"].forEach((label) => grid.append(el("span", "heat-weekday", label)));
      for (let index = 0; index < first.getDay(); index += 1) grid.append(el("span", "heat-month-blank"));
      const monthKeyPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
      let total = 0;
      for (let day = 1; day <= daysInMonth; day += 1) {
        const key = `${monthKeyPrefix}-${String(day).padStart(2, "0")}`;
        const count = Number(data[key]) || 0;
        total += count;
        const cell = makeCell(key, count, key === todayKey() ? "is-today" : "", String(day));
        cell.addEventListener("click", () => typeof onSelect === "function" && onSelect(key, count));
        grid.append(cell);
      }
      body.append(grid);
      countLabel.textContent = `${total} actions in ${monthName}`;
    } else {
      const today = todayKey();
      const todayDate = parseDateKey(today);
      const start = new Date(todayDate);
      start.setDate(todayDate.getDate() - (todayDate.getDay() + 52 * 7));
      const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`;
      const wrap = el("div", "heat-year-scroll");
      const yearWrap = el("div", "heat-year-wrap");

      const dayLabels = el("div", "heat-day-labels");
      ["", "M", "", "W", "", "F", ""].forEach((label) => dayLabels.append(el("span", "", label)));
      yearWrap.append(dayLabels);

      const gridWrap = el("div", "heat-year-right");
      const months = el("div", "heat-month-labels");
      const weeks = 53;
      months.style.gridTemplateColumns = `repeat(${weeks}, minmax(0, 1fr))`;
      const monthStarts = [];
      for (let week = 0; week < weeks; week += 1) {
        const dateKey = shiftDateKey(startKey, week * 7);
        const month = parseDateKey(dateKey).toLocaleDateString("en-US", { month: "short" });
        if (!monthStarts.length || monthStarts[monthStarts.length - 1].label !== month) {
          monthStarts.push({ label: month, week });
        }
      }
      monthStarts.forEach((item, index) => {
        const next = monthStarts[index + 1]?.week ?? weeks;
        const span = Math.max(1, next - item.week);
        const label = el("span", "heat-month-label", item.label);
        label.style.gridColumn = `${item.week + 1} / span ${span}`;
        months.append(label);
      });
      gridWrap.append(months);

      const grid = el("div", "heat-year-grid");
      grid.style.gridTemplateColumns = `repeat(${weeks}, minmax(0, 1fr))`;
      grid.style.gridTemplateRows = "repeat(7, minmax(0, 1fr))";
      grid.style.gridAutoFlow = "column";
      let total = 0;
      let cellCount = 0;
      for (let week = 0; week < weeks; week += 1) {
        for (let day = 0; day < 7; day += 1) {
          const key = shiftDateKey(startKey, week * 7 + day);
          const date = parseDateKey(key);
          const future = date > todayDate;
          if (future) {
            const blank = el("span", "heat-cell is-future");
            blank.title = "";
            grid.append(blank);
            continue;
          }
          const count = Number(data[key]) || 0;
          total += count;
          const cell = makeCell(key, count, key === today ? "is-today" : "");
          cell.addEventListener("click", () => typeof onSelect === "function" && onSelect(key, count));
          grid.append(cell);
          cellCount += 1;
        }
      }
      gridWrap.append(grid);
      yearWrap.append(gridWrap);
      wrap.append(yearWrap);
      body.append(wrap);
      countLabel.textContent = `${total} actions in the last year`;
      if (!cellCount) countLabel.textContent = "No activity yet — solve something today.";
    }

    const footLeft = el("div", "heatmap-stats");
    const activeDays = Object.values(data).filter((value) => Number(value) > 0).length;
    footLeft.innerHTML = `<span><b>${activeDays}</b> active day${activeDays === 1 ? "" : "s"}</span><span><b>${Object.values(data).reduce((sum, value) => sum + (Number(value) || 0), 0)}</b> total actions</span>`;
    const legend = el("div", "heat-legend");
    legend.append(el("span", "heat-legend-text", "Less"));
    for (let level = 0; level <= 4; level += 1) legend.append(el("i", `heat-swatch level-${level}`));
    legend.append(el("span", "heat-legend-text", "More"));
    foot.append(footLeft, legend);
  }

  render();

  return {
    setData(next) {
      data = { ...(next || {}) };
      render();
    },
    setRange(next) {
      if (!RANGE_LABELS[next]) return;
      range = next;
      tabWrap?.querySelectorAll(".segment").forEach((node) => node.classList.toggle("is-active", node.dataset.range === next));
      render();
    },
    getRange() {
      return range;
    },
    destroy() {
      destroyed = true;
      container.innerHTML = "";
    },
  };
}

export function activitySummary(heatmap = {}) {
  const days = Object.keys(heatmap);
  const active = days.filter((key) => Number(heatmap[key]) > 0).length;
  const total = days.reduce((sum, key) => sum + (Number(heatmap[key]) || 0), 0);
  return { activeDays: active, total };
}

