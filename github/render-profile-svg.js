const HEATMAP_COLORS = {
  0: "#2b2b2f",
  1: "#4b2c1e",
  2: "#7b3f22",
  3: "#b45122",
  4: "#ef743c",
};

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function heatmapLevel(count) {
  const value = Number(count) || 0;
  if (value <= 0) return 0;
  if (value === 1) return 1;
  if (value === 2) return 2;
  if (value <= 4) return 3;
  return 4;
}

export function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function dateKeyFromUtc(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseUtcDateKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || "").trim());
  if (!match) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

export function shiftUtcDateKey(key, deltaDays) {
  const base = parseUtcDateKey(key);
  base.setUTCDate(base.getUTCDate() + deltaDays);
  return dateKeyFromUtc(base);
}

function formatShortMonthDay(key) {
  const date = parseUtcDateKey(key);
  return `${MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

export function computeHeatmapMetrics(heatmap = {}, todayOverride = "") {
  const clean = {};
  for (const [k, v] of Object.entries(heatmap || {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
      const n = Number(v) || 0;
      if (n > 0) clean[k] = n;
    }
  }
  const today = /^\d{4}-\d{2}-\d{2}$/.test(todayOverride)
    ? todayOverride
    : dateKeyFromUtc(new Date());

  const activeEntries = Object.entries(clean);
  const activeDays = activeEntries.length;
  const totalActions = activeEntries.reduce((sum, [, count]) => sum + count, 0);

  let actionsThisWeek = 0;
  for (let i = -6; i <= 0; i += 1) {
    actionsThisWeek += clean[shiftUtcDateKey(today, i)] || 0;
  }

  const bestEntry = activeEntries
    .slice()
    .sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0] || null;
  const latestActiveKey = activeEntries
    .map(([key]) => key)
    .sort((a, b) => b.localeCompare(a))[0] || "";

  return {
    today,
    clean,
    activeDays,
    totalActions,
    actionsThisWeek,
    bestEntry,
    latestActiveKey,
  };
}

export function renderProfileStatsSvg(summary = {}, { today = "" } = {}) {
  const width = 840;
  const height = 312;
  const metrics = computeHeatmapMetrics(summary.heatmap || {}, today);
  const todayDate = parseUtcDateKey(metrics.today);

  // Align start identically to assets/js/heatmap.js (53 weeks ending with current week).
  const startDate = new Date(todayDate);
  startDate.setUTCDate(todayDate.getUTCDate() - (todayDate.getUTCDay() + 52 * 7));
  const startKey = dateKeyFromUtc(startDate);

  const displayName = String(summary.displayName || summary.login || "Learner").trim();
  const streak = Math.max(0, Number(summary.currentStreak) || 0);
  const solved = Math.max(0, Number(summary.totalSolved) || 0);
  const trackLabel = String(summary.activeTrackTitle || "Python Mastery").trim();

  const weeks = 53;
  const cellSize = 11.2;
  const cellGap = 3.2;
  const stepX = cellSize + cellGap;
  const stepY = cellSize + cellGap;
  const gridX = 50;
  const gridY = 90;

  const monthLabels = [];
  let prevMonth = -1;
  for (let week = 0; week < weeks; week += 1) {
    const key = shiftUtcDateKey(startKey, week * 7);
    const d = parseUtcDateKey(key);
    const monthIdx = d.getUTCMonth();
    if (monthIdx !== prevMonth) {
      prevMonth = monthIdx;
      const x = gridX + week * stepX;
      if (!monthLabels.length || x - monthLabels[monthLabels.length - 1].x >= 34) {
        monthLabels.push({ x, label: MONTHS_SHORT[monthIdx] });
      }
    }
  }

  let yearActions = 0;
  const cells = [];
  let latestCellPos = null;

  for (let week = 0; week < weeks; week += 1) {
    for (let day = 0; day < 7; day += 1) {
      const key = shiftUtcDateKey(startKey, week * 7 + day);
      const cellDate = parseUtcDateKey(key);
      if (cellDate > todayDate) continue;
      const count = metrics.clean[key] || 0;
      yearActions += count;
      const level = heatmapLevel(count);
      const x = Number((gridX + week * stepX).toFixed(1));
      const y = Number((gridY + day * stepY).toFixed(1));
      const delayMs = week * 14 + day * 8;
      const fill = HEATMAP_COLORS[level];
      const isToday = key === metrics.today;
      const isLatestActive = key === metrics.latestActiveKey && count > 0;
      if (isLatestActive) latestCellPos = { x, y };

      const classes = ["hcell"];
      if (isLatestActive) classes.push("hcell-latest");
      if (isToday) classes.push("hcell-today");

      cells.push(
        `<rect class="${classes.join(" ")}" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.6" fill="${fill}" style="animation-delay:${delayMs}ms"><title>${escapeXml(`${key}: ${count} ${count === 1 ? "action" : "actions"}`)}</title></rect>`
      );
    }
  }

  const statItems = [
    {
      value: String(metrics.activeDays),
      label: `active ${metrics.activeDays === 1 ? "day" : "days"}`,
    },
    {
      value: String(metrics.totalActions),
      label: "total actions",
    },
    {
      value: String(metrics.actionsThisWeek),
      label: "actions this week",
    },
    {
      value: metrics.bestEntry ? formatShortMonthDay(metrics.bestEntry[0]) : "—",
      label: metrics.bestEntry
        ? `busiest · ${metrics.bestEntry[1]} ${metrics.bestEntry[1] === 1 ? "action" : "actions"}`
        : "no activity yet",
    },
  ];

  const cardWidth = 178;
  const cardGap = 14;
  const statsY = 232;
  const statMarkup = statItems
    .map((item, idx) => {
      const x = 28 + idx * (cardWidth + cardGap);
      return `<g transform="translate(${x}, ${statsY})">
        <rect width="${cardWidth}" height="52" rx="12" fill="#212125" stroke="#2f2f35" stroke-width="1"/>
        <text x="14" y="24" fill="#f2f2f2" font-size="16" font-weight="700" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">${escapeXml(item.value)}</text>
        <text x="14" y="40" fill="#9a9a9e" font-size="11" font-weight="500" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">${escapeXml(item.label)}</text>
      </g>`;
    })
    .join("");

  const legendSwatches = [0, 1, 2, 3, 4]
    .map(
      (level, idx) =>
        `<rect x="${708 + idx * 14}" y="206" width="10" height="10" rx="2.5" fill="${HEATMAP_COLORS[level]}"/>`
    )
    .join("");

  const subtitle = `${displayName} · ${trackLabel} · ${streak}d streak · ${solved} solved`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(`EXIOMATE activity for ${displayName}: ${metrics.totalActions} actions across ${metrics.activeDays} days`)}">
  <defs>
    <linearGradient id="exioBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1b1b1d"/>
      <stop offset="100%" stop-color="#111113"/>
    </linearGradient>
    <radialGradient id="exioGlow" cx="0.92" cy="0.08" r="0.65">
      <stop offset="0%" stop-color="#ed7d3a" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#ed7d3a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <style>
    .hcell {
      opacity: 0;
      transform: scale(0.75);
      transform-box: fill-box;
      transform-origin: center;
      animation: cellIn 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .hcell-today {
      stroke: #ed7d3a;
      stroke-width: 1.25;
    }
    .hcell-latest {
      opacity: 1;
      transform: scale(1);
      animation: cellIn 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards, activePulse 2.4s ease-in-out 900ms infinite;
    }
    .latest-ring {
      fill: none;
      stroke: #ef743c;
      stroke-width: 1.4;
      transform-box: fill-box;
      transform-origin: center;
      animation: ringPulse 2.4s ease-in-out 900ms infinite;
    }
    @keyframes cellIn {
      from { opacity: 0; transform: scale(0.65); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes activePulse {
      0%, 100% { filter: brightness(1); }
      50% { filter: brightness(1.28); }
    }
    @keyframes ringPulse {
      0%, 100% { opacity: 0.75; transform: scale(1); }
      50% { opacity: 0.12; transform: scale(1.38); }
    }
    @media (prefers-reduced-motion: reduce) {
      .hcell, .hcell-latest, .latest-ring {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
    }
  </style>

  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="22" fill="url(#exioBg)" stroke="#2c2c30" stroke-width="1.5"/>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="22" fill="url(#exioGlow)"/>

  <rect x="28" y="22" width="12" height="12" rx="3.5" fill="#ed7d3a"/>
  <text x="48" y="32" fill="#ed7d3a" font-size="11.5" font-weight="700" letter-spacing="1.4" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">EXIOMATE WORK ACTIVITY</text>
  <text x="28" y="54" fill="#f2f2f2" font-size="15.5" font-weight="700" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">${escapeXml(subtitle)}</text>

  <rect x="646" y="24" width="166" height="28" rx="14" fill="#232326" stroke="#3b3b40" stroke-width="1"/>
  <text x="729" y="42" text-anchor="middle" fill="#d1d1d4" font-size="11.5" font-weight="600" font-family="JetBrains Mono, ui-monospace, monospace">${escapeXml(`${yearActions} actions · 1y`)}</text>

  ${monthLabels
    .map(
      (m) =>
        `<text x="${m.x}" y="79" fill="#8a8a8e" font-size="10" font-weight="600" font-family="JetBrains Mono, ui-monospace, monospace">${escapeXml(m.label)}</text>`
    )
    .join("")}

  <text x="28" y="${gridY + stepY * 1 + 9}" fill="#8a8a8e" font-size="9.5" font-weight="600" font-family="JetBrains Mono, ui-monospace, monospace">M</text>
  <text x="28" y="${gridY + stepY * 3 + 9}" fill="#8a8a8e" font-size="9.5" font-weight="600" font-family="JetBrains Mono, ui-monospace, monospace">W</text>
  <text x="28" y="${gridY + stepY * 5 + 9}" fill="#8a8a8e" font-size="9.5" font-weight="600" font-family="JetBrains Mono, ui-monospace, monospace">F</text>

  ${cells.join("\n  ")}
  ${
    latestCellPos
      ? `<rect class="latest-ring" x="${latestCellPos.x - 1}" y="${latestCellPos.y - 1}" width="${cellSize + 2}" height="${cellSize + 2}" rx="3.2"/>`
      : ""
  }

  <line x1="28" y1="198" x2="812" y2="198" stroke="#2c2c30" stroke-dasharray="3 4" stroke-width="1"/>
  <text x="28" y="214" fill="#8a8a8e" font-size="10.5" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">Snapshot baked at last sync · real problem runs and solves only</text>
  <text x="676" y="214" fill="#8a8a8e" font-size="10" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">Less</text>
  ${legendSwatches}
  <text x="782" y="214" fill="#8a8a8e" font-size="10" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif">More</text>

  ${statMarkup}
</svg>
`;
}

