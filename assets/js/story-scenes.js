import { escapeHTML } from "./utils.js";

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function lerp(a, b, u) {
  return a + (b - a) * u;
}

function seg(t, start, end) {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp01((t - start) / (end - start));
}

function easeOut(u) {
  const x = clamp01(u);
  return 1 - Math.pow(1 - x, 3);
}

function cubicInOut(u) {
  const x = clamp01(u);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function smoothstep(u) {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
}

function easeBack(u) {
  const x = clamp01(u);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function arc(u, height = 44) {
  return Math.sin(clamp01(u) * Math.PI) * height;
}

function cubicBezierPt(p0, p1, p2, p3, u) {
  const t = clamp01(u);
  const m = 1 - t;
  const m2 = m * m;
  const t2 = t * t;
  return {
    x: m2 * m * p0.x + 3 * m2 * t * p1.x + 3 * m * t2 * p2.x + t2 * t * p3.x,
    y: m2 * m * p0.y + 3 * m2 * t * p1.y + 3 * m * t2 * p2.y + t2 * t * p3.y,
  };
}

function badgeMetrics(text, x = 380) {
  const label = String(text || "");
  const width = Math.min(724, Math.max(260, Math.ceil(label.length * 8.4 + 56)));
  const rectX = Math.max(18, Math.min(742 - width, x - width / 2));
  return { label, width, rectX, cx: rectX + width / 2 };
}

function stageBadgeMarkup(text, x = 380, y = 28, tone = "warm") {
  const { label, width, rectX, cx } = badgeMetrics(text || " ", x);
  return `
    <g>
      <rect data-st="badge-rect" class="st-pill st-pill-${tone}" x="${rectX.toFixed(1)}" y="${y - 16}" width="${width}" height="30" rx="15" />
      <text data-st="badge-text" class="st-pill-text st-pill-text-${tone}" x="${cx.toFixed(1)}" y="${y + 4}" text-anchor="middle">${escapeHTML(label)}</text>
    </g>`;
}

function codePillMarkup(codeLine) {
  const raw = String(codeLine || "");
  if (!raw) return "";
  const text = raw.length > 62 ? `${raw.slice(0, 59)}...` : raw;
  const labelW = 86;
  const charPx = text.length > 48 ? 8.1 : 8.9;
  const fontSize = text.length > 48 ? 13 : 14.5;
  const codeW = Math.ceil(text.length * charPx + 44);
  const width = Math.min(724, Math.max(360, labelW + codeW));
  const pillX = 380 - width / 2;
  const labelX = pillX + 46;
  const textX = pillX + labelW + (width - labelW) / 2;
  return `
    <g data-st="code-g" opacity="0" transform="translate(0 12)">
      <rect class="st-code-pill" x="${pillX.toFixed(1)}" y="264" width="${width}" height="38" rx="19" />
      <text class="st-code-label" x="${labelX.toFixed(1)}" y="287" text-anchor="middle">PYTHON</text>
      <text class="st-code-text" style="font-size:${fontSize}px" x="${textX.toFixed(1)}" y="288" text-anchor="middle">${escapeHTML(text)}</text>
    </g>`;
}

/**
 * Consistent single mascot character reused identically across story builders.
 */
function mascotMarkup({ dataKey = "walker", x = 82, y = 174, badge = "", expression = "happy", radius = 22 } = {}) {
  const sticker = String(badge || "");
  const stickerW = Math.max(52, sticker.length * 9.2 + 22);
  const mouthD =
    expression === "worry"
      ? "M-7 8 Q0 1 7 8"
      : expression === "relieved"
        ? "M-7 4 Q0 11 7 4"
        : "M-7 4 Q0 10 7 4";
  const badgeHtml = sticker
    ? `<rect class="st-sticker" x="${(-stickerW / 2).toFixed(1)}" y="${(-radius - 22).toFixed(1)}" width="${stickerW}" height="24" rx="8" />
       <text class="st-sticker-mini" x="0" y="${(-radius - 6).toFixed(1)}" text-anchor="middle">${escapeHTML(sticker.slice(0, 14))}</text>`
    : "";
  return `
    <g data-st="${dataKey}" transform="translate(${x} ${y})">
      <ellipse data-st="${dataKey}-shadow" class="st-character-shadow" cx="0" cy="${radius + 2}" rx="${Math.round(radius * 0.84)}" ry="6" />
      <circle class="st-character" cx="0" cy="-2" r="${radius}" />
      <circle class="st-mascot-eye" cx="-7" cy="-6" r="2.6" />
      <circle class="st-mascot-eye" cx="7" cy="-6" r="2.6" />
      <path data-st="${dataKey}-mouth" class="st-mascot-mouth" d="${mouthD}" />
      ${badgeHtml}
    </g>`;
}

function padlockMarkup(x = 462, y = 152, dataKey = "lock-g") {
  return `
    <g data-st="${dataKey}" transform="translate(${x} ${y})">
      <path class="st-lock-shackle" d="M-8 -4 V-11 A8 8 0 0 1 8 -11 V-4" />
      <rect class="st-lock-body" x="-13" y="-4" width="26" height="22" rx="6" />
      <circle class="st-lock-keyhole" cx="0" cy="6" r="2.6" />
      <line class="st-lock-keyhole-stem" x1="0" y1="7" x2="0" y2="12" />
    </g>`;
}

function gearCogPath() {
  const pts = [];
  const teeth = 8;
  const rOuter = 16;
  const rInner = 11.5;
  for (let i = 0; i < teeth * 2; i += 1) {
    const a1 = (i * Math.PI) / teeth;
    const a2 = ((i + 0.5) * Math.PI) / teeth;
    const r = i % 2 === 0 ? rOuter : rInner;
    pts.push(`${i === 0 ? "M" : "L"}${(Math.cos(a1) * r).toFixed(1)} ${(Math.sin(a1) * r).toFixed(1)}`);
    pts.push(`L${(Math.cos(a2) * r).toFixed(1)} ${(Math.sin(a2) * r).toFixed(1)}`);
  }
  pts.push("Z");
  return pts.join(" ");
}

/**
 * Diffing driver so 60fps+ ticks update only changed SVG attributes/text.
 */
function createDomDriver(svg) {
  const nodes = {};
  const memo = {};
  svg.querySelectorAll("[data-st]").forEach((el) => {
    nodes[el.getAttribute("data-st")] = el;
  });

  function setAttr(key, attr, value) {
    const el = nodes[key];
    if (!el) return;
    const mk = `${key}:${attr}`;
    if (memo[mk] === value) return;
    memo[mk] = value;
    el.setAttribute(attr, value);
  }

  function setText(key, value) {
    const el = nodes[key];
    if (!el) return;
    const mk = `${key}:text`;
    if (memo[mk] === value) return;
    memo[mk] = value;
    el.textContent = value;
  }

  function setBadge(text, tone = "warm", x = 380) {
    const { label, width, rectX, cx } = badgeMetrics(text, x);
    setAttr("badge-rect", "x", rectX.toFixed(1));
    setAttr("badge-rect", "width", String(width));
    setAttr("badge-rect", "class", `st-pill st-pill-${tone}`);
    setAttr("badge-text", "x", cx.toFixed(1));
    setAttr("badge-text", "class", `st-pill-text st-pill-text-${tone}`);
    setText("badge-text", label);
    setAttr("svg", "aria-label", label);
  }

  function setCode(showU) {
    const op = easeOut(showU);
    if (op <= 0.01) {
      setAttr("code-g", "opacity", "0");
      return;
    }
    const dy = lerp(12, 0, op);
    setAttr("code-g", "opacity", op.toFixed(3));
    setAttr("code-g", "transform", `translate(0 ${dy.toFixed(2)})`);
  }

  nodes.svg = svg;
  return { setAttr, setText, setBadge, setCode };
}

/* =========================================================================
   1. STORY-CARTON (Variables & rebinding)
   ========================================================================= */
function buildCarton(visual) {
  const aliases = Array.isArray(visual.aliases) && visual.aliases.length
    ? visual.aliases.map((a) => String(a)).slice(0, 2)
    : null;
  const label = String(aliases ? aliases[0] : (visual.varName || visual.label || "score"));
  const secondLabel = aliases && aliases[1] ? aliases[1] : "";
  const isLocked = Boolean(visual.locked);
  const rawFrom = visual.firstValue ?? visual.from;
  const trimmedFrom = rawFrom === undefined || rawFrom === null ? "" : String(rawFrom).trim();
  const isCreate =
    !isLocked &&
    !aliases &&
    (Boolean(visual.single) ||
      rawFrom === undefined ||
      ["...", "empty", "unassigned", "missing", "new", ""].includes(trimmedFrom.toLowerCase()));
  const v1 = isCreate ? "empty" : String(rawFrom ?? (isLocked ? "(1, 2)" : "10"));
  const delta = String(visual.deltaLabel ?? (isLocked ? "blocked" : visual.from !== undefined ? "->" : "+ 5"));
  const v2 = String(visual.secondValue ?? visual.to ?? (isLocked ? "99" : "15"));
  const code = String(visual.code || `${label} = ${v2}`);
  const boxX = 285;
  const boxY = 128;
  const boxW = 190;
  const boxH = 114;
  const stickerW = Math.min(210, Math.max(secondLabel ? 84 : 128, label.length * 10.5 + 26));
  const aliasW = secondLabel ? Math.min(210, Math.max(84, secondLabel.length * 10.5 + 26)) : 0;
  const v1W = Math.min(210, Math.max(88, v1.length * 9.5 + 26));
  const v2W = Math.min(210, Math.max(92, v2.length * 9.5 + 26));
  const deltaW = Math.min(130, Math.max(76, delta.length * 10 + 26));
  const insideMaxLen = Math.max(5, Math.min(18, Math.max(v1.length, isLocked ? v1.length : v2.length)));
  const noteW = Math.min(210, Math.max(96, insideMaxLen * 9.5 + 26));
  const noteCx = Math.min(640, Math.round(506 + noteW / 2));
  const initBadge = isLocked
    ? `"${label}" is locked — contents stay fixed`
    : aliases
      ? `One box can wear two name stickers`
      : isCreate
        ? `Make a new empty box for "${label}"`
        : `Think of a variable as a labelled box`;

  const stickerMarkup = secondLabel
    ? `
        <g data-st="tag-g" transform="translate(332 206) scale(0.01)">
          <rect class="st-sticker" x="${(-stickerW / 2).toFixed(1)}" y="-20" width="${stickerW}" height="38" rx="10" />
          <text class="st-sticker-name" x="0" y="5" text-anchor="middle">${escapeHTML(label)}</text>
        </g>
        <g data-st="alias-g" opacity="0" transform="translate(428 206) scale(0.01)">
          <rect class="st-sticker st-sticker-alias" x="${(-aliasW / 2).toFixed(1)}" y="-20" width="${aliasW}" height="38" rx="10" />
          <text class="st-sticker-name" x="0" y="5" text-anchor="middle">${escapeHTML(secondLabel)}</text>
        </g>`
    : `
        <g data-st="tag-g" transform="translate(380 206) scale(0.01)">
          <rect class="st-sticker" x="${(-stickerW / 2).toFixed(1)}" y="-21" width="${stickerW}" height="42" rx="10" />
          <text class="st-sticker-name" x="0" y="6" text-anchor="middle">${escapeHTML(label)}</text>
        </g>`;

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Think of a variable as a labelled box">
      ${stageBadgeMarkup(initBadge, 380, 28, "warm")}
      <line class="st-floor" x1="115" y1="248" x2="645" y2="248" />
      <ellipse class="st-shadow" cx="380" cy="248" rx="135" ry="11" />

      <g data-st="carton-body">
        <rect class="st-carton-back" x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="16" />

        <g data-st="v1-g" opacity="0" transform="translate(380 48)">
          <rect class="st-token st-token-amber" x="${(-v1W / 2).toFixed(1)}" y="-26" width="${v1W}" height="52" rx="14" />
          <text class="st-token-text" x="0" y="7" text-anchor="middle">${escapeHTML(v1.slice(0, 20))}</text>
        </g>

        <g data-st="delta-g" opacity="0" transform="translate(580 102)">
          <rect class="st-delta-pill" x="${(-deltaW / 2).toFixed(1)}" y="-20" width="${deltaW}" height="40" rx="20" />
          <text class="st-delta-text" x="0" y="6" text-anchor="middle">${escapeHTML(delta.slice(0, 12))}</text>
        </g>

        <g data-st="v2-g" opacity="0" transform="translate(380 42)">
          <rect class="st-token ${isLocked ? "st-token-muted" : "st-token-mint"}" x="${(-v2W / 2).toFixed(1)}" y="-27" width="${v2W}" height="54" rx="14" />
          <text class="st-token-text" x="0" y="7" text-anchor="middle">${escapeHTML(v2.slice(0, 20))}</text>
        </g>

        <path class="st-carton-flap" data-st="flap-l" d="M${boxX} ${boxY + 12} L${boxX - 38} ${boxY} L${boxX + 46} ${boxY} L${boxX + 76} ${boxY + 6} Z" />
        <path class="st-carton-flap" data-st="flap-r" d="M${boxX + boxW} ${boxY + 12} L${boxX + boxW + 38} ${boxY} L${boxX + boxW - 46} ${boxY} L${boxX + boxW - 76} ${boxY + 6} Z" />
        <rect class="st-carton-front" x="${boxX}" y="${boxY + 46}" width="${boxW}" height="${boxH - 46}" rx="16" />
        <line class="st-carton-seam" x1="${boxX + 12}" y1="${boxY + 56}" x2="${boxX + boxW - 12}" y2="${boxY + 56}" />

        ${stickerMarkup}
        ${isLocked ? padlockMarkup(458, 152, "lock-g") : ""}
      </g>

      <g transform="translate(${noteCx} 186)">
        <rect class="st-note-card" x="${(-noteW / 2).toFixed(1)}" y="-28" width="${noteW}" height="56" rx="14" />
        <text class="st-note-kicker" x="0" y="-6" text-anchor="middle">${isLocked ? "LOCKED" : "INSIDE"}</text>
        <text class="st-note-val" data-st="inside-val" x="0" y="16" text-anchor="middle">${isLocked ? escapeHTML(v1.slice(0, 18)) : "empty"}</text>
      </g>

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const flapOpen = isLocked ? 0 : easeOut(seg(t, 0.02, 0.16));
    const tagScale = Math.max(0.01, easeBack(seg(t, 0.14, 0.32)));
    const flapY = lerp(0, 38, flapOpen);

    d.setAttr("flap-l", "d", `M${boxX} ${boxY + 12} L${boxX - 38} ${(boxY - flapY).toFixed(2)} L${boxX + 46} ${(boxY - flapY).toFixed(2)} L${boxX + 76} ${boxY + 6} Z`);
    d.setAttr("flap-r", "d", `M${boxX + boxW} ${boxY + 12} L${boxX + boxW + 38} ${(boxY - flapY).toFixed(2)} L${boxX + boxW - 46} ${(boxY - flapY).toFixed(2)} L${boxX + boxW - 76} ${boxY + 6} Z`);

    if (secondLabel) {
      d.setAttr("tag-g", "transform", `translate(332 206) scale(${tagScale.toFixed(3)})`);
      const aliasU = Math.max(0.01, easeBack(seg(t, 0.56, 0.74)));
      const aliasOp = smoothstep(seg(t, 0.54, 0.64));
      d.setAttr("alias-g", "opacity", aliasOp.toFixed(3));
      d.setAttr("alias-g", "transform", `translate(428 206) scale(${aliasU.toFixed(3)})`);

      const drop1 = cubicInOut(seg(t, 0.28, 0.52));
      const v1Y = lerp(48, 178, drop1);
      d.setAttr("v1-g", "opacity", smoothstep(seg(t, 0.26, 0.36)).toFixed(3));
      d.setAttr("v1-g", "transform", `translate(380 ${v1Y.toFixed(2)})`);
      d.setAttr("v2-g", "opacity", "0");
      d.setAttr("delta-g", "opacity", "0");
      d.setText("inside-val", drop1 > 0.5 ? v1.slice(0, 18) : "empty");
      const banner = aliasU > 0.45
        ? `Both "${label}" and "${secondLabel}" point to one box (${v1})`
        : drop1 > 0.45
          ? `Put ${v1} inside the "${label}" box`
          : `One box can wear two name stickers`;
      d.setBadge(banner, aliasU > 0.45 ? "mint" : "warm");
      d.setCode(seg(t, 0.74, 0.94));
      return;
    }

    d.setAttr("tag-g", "transform", `translate(380 206) scale(${tagScale.toFixed(3)})`);

    if (isLocked) {
      d.setAttr("v1-g", "opacity", "1");
      d.setAttr("v1-g", "transform", "translate(380 178)");
      d.setText("inside-val", v1.slice(0, 18));

      const tryDrop = cubicInOut(seg(t, 0.24, 0.50));
      const bounceOut = cubicInOut(seg(t, 0.50, 0.78));
      const v2Y = tryDrop > 0 && bounceOut === 0
        ? lerp(42, 114, tryDrop)
        : lerp(114, 34, bounceOut);
      const v2X = bounceOut > 0 ? lerp(380, 220, bounceOut) : 380;
      const v2Op = t < 0.22 ? 0 : bounceOut > 0.7 ? Math.max(0, 1 - (bounceOut - 0.7) * 3.3) : 1;
      const rattle = t >= 0.48 && t <= 0.64 ? Math.sin(seg(t, 0.48, 0.64) * Math.PI * 5) * 4.5 : 0;

      d.setAttr("carton-body", "transform", rattle ? `translate(${rattle.toFixed(2)} 0)` : "");
      d.setAttr("v2-g", "opacity", v2Op.toFixed(3));
      d.setAttr("v2-g", "transform", `translate(${v2X.toFixed(2)} ${v2Y.toFixed(2)})`);
      d.setAttr("delta-g", "opacity", (t >= 0.48 && t <= 0.84 ? Math.sin(seg(t, 0.48, 0.84) * Math.PI) : 0).toFixed(3));
      d.setAttr("delta-g", "transform", "translate(462 96)");
      const banner = bounceOut > 0.1
        ? `Locked! Tuples reject edits — ${v1} stays untouched`
        : tryDrop > 0.15
          ? `Try swapping ${v2} into "${label}"...`
          : `"${label}" is locked — contents stay fixed`;
      d.setBadge(banner, bounceOut > 0.1 ? "warm" : "blue");
      d.setCode(seg(t, 0.78, 0.95));
      return;
    }

    if (isCreate) {
      const drop = cubicInOut(seg(t, 0.42, 0.78));
      const codeU = seg(t, 0.70, 0.96);
      const v2Y = lerp(42, 178, drop);
      const squash = Math.sin(seg(t, 0.72, 0.85) * Math.PI) * 0.05;

      d.setAttr(
        "carton-body",
        "transform",
        squash > 0.001 ? `translate(380 242) scale(${(1 + squash).toFixed(4)} ${(1 - squash * 0.85).toFixed(4)}) translate(-380 -242)` : ""
      );
      d.setAttr("v1-g", "opacity", "0");
      d.setAttr("delta-g", "opacity", "0");
      d.setAttr("v2-g", "opacity", smoothstep(seg(t, 0.40, 0.50)).toFixed(3));
      d.setAttr("v2-g", "transform", `translate(380 ${v2Y.toFixed(2)})`);

      const rawShown = drop > 0.58 ? v2 : "empty";
      d.setText("inside-val", rawShown.length > 18 ? `${rawShown.slice(0, 17)}…` : rawShown);

      const banner =
        drop >= 0.75
          ? `"${label}" box now holds ${v2}`
          : drop > 0.15
            ? `Put ${v2} inside the "${label}" box`
            : tagScale > 0.45
              ? `Stick the label "${label}" on the new box`
              : `Make a new empty box for "${label}"`;
      d.setBadge(banner, drop >= 0.75 ? "mint" : "warm");
      d.setCode(codeU);
      return;
    }

    const drop1 = cubicInOut(seg(t, 0.38, 0.56));
    const liftOut = cubicInOut(seg(t, 0.58, 0.72));
    const deltaIn = seg(t, 0.63, 0.78);
    const drop2 = cubicInOut(seg(t, 0.73, 0.90));
    const codeU = seg(t, 0.84, 0.97);

    const v1Y = lerp(48, 178, drop1) - liftOut * 95;
    const v1Op = drop1 > 0.02 ? Math.max(0, Math.min(1, drop1 * 3) * (1 - liftOut * 1.4)) : 0;
    const deltaX = lerp(580, 445, easeOut(deltaIn));
    const deltaOp = deltaIn > 0.01 && deltaIn < 0.98 ? Math.sin(deltaIn * Math.PI) : 0;
    const v2Y = lerp(42, 178, drop2);

    const bounce1 = Math.sin(seg(t, 0.52, 0.60) * Math.PI) * 0.04;
    const bounce2 = Math.sin(seg(t, 0.86, 0.94) * Math.PI) * 0.05;
    const squash = bounce1 + bounce2;

    d.setAttr(
      "carton-body",
      "transform",
      squash > 0.001 ? `translate(380 242) scale(${(1 + squash).toFixed(4)} ${(1 - squash * 0.85).toFixed(4)}) translate(-380 -242)` : ""
    );

    d.setAttr("v1-g", "opacity", v1Op.toFixed(3));
    d.setAttr("v1-g", "transform", `translate(380 ${v1Y.toFixed(2)})`);
    d.setAttr("delta-g", "opacity", deltaOp.toFixed(3));
    d.setAttr("delta-g", "transform", `translate(${deltaX.toFixed(2)} 102)`);
    d.setAttr("v2-g", "opacity", smoothstep(seg(t, 0.73, 0.80)).toFixed(3));
    d.setAttr("v2-g", "transform", `translate(380 ${v2Y.toFixed(2)})`);

    const rawShown = drop2 > 0.55 ? v2 : drop1 > 0.65 && liftOut < 0.5 ? v1 : "empty";
    d.setText("inside-val", rawShown.length > 18 ? `${rawShown.slice(0, 17)}…` : rawShown);

    const swapMsg =
      delta === "->"
        ? `Take ${v1} out and put ${v2} in`
        : `Take ${v1} out, apply ${delta}, put ${v2} in`;
    const banner =
      liftOut > 0.1 && drop2 < 0.75
        ? swapMsg
        : drop2 >= 0.75
          ? `Same "${label}" box — now holds ${v2}`
          : drop1 > 0.25
            ? `Put ${v1} into the "${label}" box`
            : `Think of a variable as a labelled box`;
    d.setBadge(banner, drop2 >= 0.75 ? "mint" : "warm");
    d.setCode(codeU);
  }

  return { html, update };
}

/* =========================================================================
   2. STORY-GATE (Conditions & sorting branches — spline road movement)
   ========================================================================= */
function buildGate(visual) {
  const item = String(visual.subject ?? "85");
  const rule = String(visual.rule || "score >= 80?");
  const yesLabel = String(visual.yesLabel || "Pass");
  const noLabel = String(visual.noLabel || "Retry");
  const passBranch = visual.passes !== false;
  const isNested = Boolean(visual.nested);
  const rule2 = String(visual.rule2 || "verified?");
  const passSecond = visual.passes2 !== false;
  const code = String(visual.code || 'if score >= 80: result = "Pass"');

  if (isNested) {
    const midLabel = String(visual.midLabel || "Check");
    const cardW = 152;
    const cardX = 716 - cardW;
    const cardCx = cardX + cardW / 2;
    const hub1X = 248;
    const hub2X = 438;
    const finalY = !passBranch ? 222 : passSecond ? 96 : 158;

    const html = `
      <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Nested sorting gates">
        ${stageBadgeMarkup(`Ticket "${item}" enters outer gate ${rule}`, 380, 28, "blue")}
        <path class="st-road" d="M58 176 L218 176 C266 176 286 122 332 122 L438 122 C486 122 504 96 554 96 L${cardX + 18} 96" />
        <path class="st-road" d="M408 122 C466 122 496 158 554 158 L${cardX + 18} 158" />
        <path class="st-road" d="M218 176 C268 176 296 222 350 222 L${cardX + 18} 222" />

        <g data-st="pass-card-g">
          <rect data-st="pass-card" class="st-branch-card" x="${cardX}" y="68" width="${cardW}" height="54" rx="16" />
          <text class="st-branch-label" x="${cardCx}" y="89" text-anchor="middle">BOTH TRUE</text>
          <text class="st-branch-title" x="${cardCx}" y="110" text-anchor="middle">${escapeHTML(yesLabel)}</text>
        </g>
        <g data-st="mid-card-g">
          <rect data-st="mid-card" class="st-branch-card" x="${cardX}" y="131" width="${cardW}" height="54" rx="16" />
          <text class="st-branch-label" x="${cardCx}" y="152" text-anchor="middle">INNER ELSE</text>
          <text class="st-branch-title" x="${cardCx}" y="173" text-anchor="middle">${escapeHTML(midLabel)}</text>
        </g>
        <g data-st="else-card-g">
          <rect data-st="else-card" class="st-branch-card" x="${cardX}" y="194" width="${cardW}" height="54" rx="16" />
          <text class="st-branch-label" x="${cardCx}" y="215" text-anchor="middle">OUTER ELSE</text>
          <text class="st-branch-title" x="${cardCx}" y="236" text-anchor="middle">${escapeHTML(noLabel)}</text>
        </g>

        <rect class="st-gate-arch" x="176" y="64" width="144" height="52" rx="16" />
        <text class="st-gate-rule" x="${hub1X}" y="87" text-anchor="middle">${escapeHTML(rule)}</text>
        <text data-st="gate1-status" class="st-gate-status" x="${hub1X}" y="106" text-anchor="middle">gate 1...</text>
        <line data-st="arm1" class="st-arm" x1="${hub1X}" y1="176" x2="${hub1X}" y2="128" />
        <circle class="st-arm-hub" cx="${hub1X}" cy="176" r="8" />

        <rect class="st-gate-arch" x="366" y="64" width="144" height="52" rx="16" />
        <text class="st-gate-rule" x="${hub2X}" y="87" text-anchor="middle">${escapeHTML(rule2)}</text>
        <text data-st="gate2-status" class="st-gate-status" x="${hub2X}" y="106" text-anchor="middle">waiting</text>
        <line data-st="arm2" class="st-arm" x1="${hub2X}" y1="122" x2="${hub2X}" y2="82" />
        <circle class="st-arm-hub" cx="${hub2X}" cy="122" r="8" />

        ${mascotMarkup({ dataKey: "walker", x: 78, y: 176, badge: item, radius: 21 })}
        ${codePillMarkup(code)}
      </svg>`;

    function update(d, t) {
      const p1 = cubicInOut(seg(t, 0.02, 0.28));
      const p2 = cubicInOut(seg(t, 0.34, 0.58));
      const p3 = cubicInOut(seg(t, 0.62, 0.88));
      let wx = 78;
      let wy = 176;
      if (t < 0.34) {
        wx = lerp(78, 224, p1);
      } else if (!passBranch) {
        const pt = cubicBezierPt({ x: 224, y: 176 }, { x: 280, y: 176 }, { x: 300, y: 222 }, { x: cardX - 42, y: 222 }, clamp01((t - 0.34) / 0.50));
        wx = pt.x;
        wy = pt.y;
      } else if (t < 0.60) {
        const pt = cubicBezierPt({ x: 224, y: 176 }, { x: 274, y: 176 }, { x: 294, y: 122 }, { x: 408, y: 122 }, p2);
        wx = pt.x;
        wy = pt.y;
      } else {
        const pt = cubicBezierPt({ x: 408, y: 122 }, { x: 470, y: 122 }, { x: 492, y: finalY }, { x: cardX - 42, y: finalY }, p3);
        wx = pt.x;
        wy = pt.y;
      }

      const v1 = t >= 0.30;
      const v2 = passBranch && t >= 0.56;
      d.setAttr("walker", "transform", `translate(${wx.toFixed(2)} ${wy.toFixed(2)})`);
      d.setAttr("arm1", "transform", `rotate(${(v1 ? (passBranch ? -42 : 42) : 0).toFixed(1)} ${hub1X} 176)`);
      d.setAttr("arm2", "transform", `rotate(${(v2 ? (passSecond ? -42 : 42) : 0).toFixed(1)} ${hub2X} 122)`);
      d.setText("gate1-status", v1 ? (passBranch ? "TRUE ✓" : "FALSE ✕") : "gate 1...");
      d.setAttr("gate1-status", "class", `st-gate-status ${v1 ? (passBranch ? "is-yes" : "is-no") : ""}`);
      d.setText("gate2-status", !passBranch ? "skipped" : v2 ? (passSecond ? "TRUE ✓" : "FALSE ✕") : "gate 2...");
      d.setAttr("gate2-status", "class", `st-gate-status ${v2 ? (passSecond ? "is-yes" : "is-no") : ""}`);

      d.setAttr("pass-card", "class", `st-branch-card ${v2 ? (passSecond ? "is-chosen-mint" : "is-muted") : ""}`);
      d.setAttr("mid-card", "class", `st-branch-card ${v2 ? (!passSecond ? "is-chosen-warm" : "is-muted") : ""}`);
      d.setAttr("else-card", "class", `st-branch-card ${v1 ? (!passBranch ? "is-chosen-warm" : "is-muted") : ""}`);

      const banner = !v1
        ? `Check outer condition: ${rule}`
        : !passBranch
          ? `${rule} is FALSE — skips inner check -> ${noLabel}`
          : !v2
            ? `${rule} is TRUE — now check inner ${rule2}`
            : passSecond
              ? `Both gates TRUE -> reaches ${yesLabel}`
              : `${rule} TRUE, ${rule2} FALSE -> ${midLabel}`;
      d.setBadge(banner, v2 && passSecond ? "mint" : v1 && (!passBranch || !passSecond) ? "warm" : "blue");
      d.setCode(seg(t, 0.82, 0.96));
    }

    return { html, update };
  }

  const cardW = Math.min(180, Math.max(148, Math.max(yesLabel.length, noLabel.length) * 10 + 36));
  const cardX = 716 - cardW;
  const cardCx = cardX + cardW / 2;
  const roadEndX = cardX + 20;
  const stopX = cardX - 52;
  const archW = Math.min(184, Math.max(150, rule.length * 9.5 + 40));
  const archX = 338 - archW / 2;
  const hubX = 338;
  const destY = passBranch ? 119 : 217;

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Ticket approaches sorting gate">
      ${stageBadgeMarkup(`Ticket "${item}" approaches the gate`, 380, 28, "blue")}

      <path class="st-road" d="M62 174 L300 174 C376 174 404 119 472 119 L${roadEndX} 119" />
      <path class="st-road" d="M300 174 C376 174 404 217 472 217 L${roadEndX} 217" />

      <g data-st="pass-card-g">
        <rect data-st="pass-card" class="st-branch-card" x="${cardX}" y="88" width="${cardW}" height="62" rx="16" />
        <text class="st-branch-label" x="${cardCx}" y="112" text-anchor="middle">IF TRUE</text>
        <text class="st-branch-title" x="${cardCx}" y="135" text-anchor="middle">${escapeHTML(yesLabel)}</text>
      </g>

      <g data-st="else-card-g">
        <rect data-st="else-card" class="st-branch-card" x="${cardX}" y="186" width="${cardW}" height="62" rx="16" />
        <text class="st-branch-label" x="${cardCx}" y="210" text-anchor="middle">ELSE</text>
        <text class="st-branch-title" x="${cardCx}" y="233" text-anchor="middle">${escapeHTML(noLabel)}</text>
      </g>

      <rect class="st-gate-arch" x="${archX.toFixed(1)}" y="70" width="${archW}" height="58" rx="16" />
      <text class="st-gate-rule" x="${hubX}" y="96" text-anchor="middle">${escapeHTML(rule)}</text>
      <text data-st="gate-status" class="st-gate-status" x="${hubX}" y="117" text-anchor="middle">checking...</text>

      <rect data-st="scan" class="st-scan-beam" x="${(archX + 12).toFixed(1)}" y="128" width="14" height="90" rx="7" opacity="0" />

      <line data-st="arm" class="st-arm" x1="${hubX}" y1="174" x2="${hubX}" y2="128" />
      <circle class="st-arm-hub" cx="${hubX}" cy="174" r="9" />

      ${mascotMarkup({ dataKey: "walker", x: 82, y: 174, badge: item, radius: 22 })}

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const approach = cubicInOut(seg(t, 0.02, 0.44));
    const scanU = seg(t, 0.38, 0.54);
    const branchP = cubicInOut(seg(t, 0.50, 0.84));
    const codeU = seg(t, 0.76, 0.92);

    let wx = 82;
    let wy = 174;
    let bob = 0;

    if (t < 0.50) {
      wx = lerp(82, 276, approach);
      bob = Math.abs(Math.sin(approach * Math.PI * 2.5)) * 4;
      wy = 174 - bob;
    } else if (branchP < 0.22) {
      const u = branchP / 0.22;
      wx = lerp(276, 338, u);
      bob = Math.abs(Math.sin(u * Math.PI)) * 3;
      wy = 174 - bob;
    } else if (branchP < 0.74) {
      const bu = (branchP - 0.22) / 0.52;
      const pt = cubicBezierPt({ x: 338, y: 174 }, { x: 392, y: 174 }, { x: 416, y: destY }, { x: 472, y: destY }, bu);
      wx = pt.x;
      bob = Math.abs(Math.sin(bu * Math.PI * 1.5)) * 3;
      wy = pt.y - bob;
    } else {
      const u = (branchP - 0.74) / 0.26;
      wx = lerp(472, stopX, u);
      bob = Math.sin(u * Math.PI) * 3.5;
      wy = destY - bob;
    }

    const verified = t >= 0.45;
    const gateTilt = verified ? easeBack(seg(t, 0.45, 0.64)) * (passBranch ? -42 : 42) : 0;

    d.setAttr("walker", "transform", `translate(${wx.toFixed(2)} ${wy.toFixed(2)})`);
    d.setAttr("walker-shadow", "rx", (20 - bob * 0.9).toFixed(2));
    d.setAttr("arm", "transform", `rotate(${gateTilt.toFixed(2)} ${hubX} 174)`);

    const scanOp = scanU > 0.01 && scanU < 0.99 ? Math.sin(scanU * Math.PI) * 0.62 : 0;
    d.setAttr("scan", "opacity", scanOp.toFixed(3));
    if (scanOp > 0) {
      d.setAttr("scan", "x", lerp(archX + 12, archX + archW - 26, Math.sin(scanU * Math.PI)).toFixed(2));
    }

    d.setAttr("gate-status", "class", `st-gate-status ${verified ? (passBranch ? "is-yes" : "is-no") : ""}`);
    d.setText("gate-status", verified ? (passBranch ? "TRUE ✓" : "FALSE ✕") : "checking...");

    d.setAttr("pass-card", "class", `st-branch-card ${verified ? (passBranch ? "is-chosen-mint" : "is-muted") : ""}`);
    d.setAttr("else-card", "class", `st-branch-card ${verified ? (!passBranch ? "is-chosen-warm" : "is-muted") : ""}`);

    const arrivePop = arc(seg(t, 0.77, 0.92), 0.045);
    const activeCardG = passBranch ? "pass-card-g" : "else-card-g";
    const idleCardG = passBranch ? "else-card-g" : "pass-card-g";
    d.setAttr(
      activeCardG,
      "transform",
      arrivePop > 0.001 ? `translate(${cardCx} ${destY}) scale(${(1 + arrivePop).toFixed(4)}) translate(${-cardCx} ${-destY})` : ""
    );
    d.setAttr(idleCardG, "transform", "");

    const banner = !verified
      ? `Ticket "${item}" approaches the gate`
      : passBranch
        ? `${rule} YES — takes the ${yesLabel} gate, skips ${noLabel}`
        : `${rule} NO — takes the ${noLabel} path`;
    d.setBadge(banner, verified ? (passBranch ? "mint" : "warm") : "blue");
    d.setCode(codeU);
  }

  return { html, update };
}

/* =========================================================================
   3. STORY-CONVEYOR (For loop & accumulator basket — continuous queue)
   ========================================================================= */
function buildConveyor(visual) {
  const items = Array.isArray(visual.items) ? visual.items.slice(0, 5) : [2, -1, 5];
  const rule = String(visual.rule || "> 0?");
  const basketLabel = String(visual.basketLabel || "total");
  const code = String(visual.code || "for x in nums: total += x");
  const startTotal = Number(visual.startTotal || 0);
  const breakAt = Number.isInteger(visual.breakAt) && visual.breakAt >= 0 && visual.breakAt < items.length ? visual.breakAt : -1;
  const pauseBetween = Boolean(visual.pauseBetween);
  const acceptedFlags = items.map((val, idx) =>
    idx === breakAt ? false : visual.keepAll ? true : typeof visual.keepRule === "function" ? visual.keepRule(val) : Number(val) > 0
  );

  const hoopW = Math.max(120, rule.length * 9.5 + 32);
  const bStickerW = Math.max(96, basketLabel.length * 9 + 24);
  const perItemWindow = 0.72 / Math.max(1, items.length);
  const breakMid = breakAt >= 0 ? 0.06 + breakAt * perItemWindow + perItemWindow * 0.50 : 99;

  const crateMarkup = items
    .map(
      (val, idx) => `
      <g data-st="crate-${idx}" transform="translate(${(245 - idx * 68).toFixed(1)} 148)">
        <rect data-st="crate-rect-${idx}" class="st-token st-token-amber" x="-26" y="-22" width="52" height="44" rx="12" />
        <text class="st-token-text" x="0" y="6" text-anchor="middle">${escapeHTML(String(val))}</text>
      </g>`
    )
    .join("");

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Loop conveyor">
      ${stageBadgeMarkup(`${basketLabel} basket starts at ${startTotal}`, 380, 28, "warm")}

      <rect class="st-belt-body" x="70" y="172" width="320" height="28" rx="14" />
      <line data-st="belt-tread" class="st-belt-tread" x1="84" y1="186" x2="376" y2="186" stroke-dashoffset="0" />
      <circle class="st-roller" cx="92" cy="186" r="8" />
      <circle class="st-roller" cx="230" cy="186" r="8" />
      <circle class="st-roller" cx="368" cy="186" r="8" />

      <rect class="st-gate-arch" x="${(340 - hoopW / 2).toFixed(1)}" y="64" width="${hoopW}" height="44" rx="14" />
      <text class="st-gate-rule" x="340" y="91" text-anchor="middle">${escapeHTML(rule)}</text>

      <rect data-st="tray-rect" class="st-skip-tray" x="308" y="218" width="104" height="32" rx="10" />
      <text data-st="tray-txt" class="st-skip-label" x="360" y="238" text-anchor="middle">${breakAt >= 0 ? "BREAK" : pauseBetween ? "PAUSED" : "SKIPPED"}</text>

      ${crateMarkup}

      <g data-st="basket-g" transform="translate(565 180)">
        <ellipse class="st-shadow" cx="0" cy="64" rx="82" ry="10" />
        <path class="st-basket" d="M-76 -12 L76 -12 L62 56 Q60 64 50 64 L-50 64 Q-60 64 -62 56 Z" />
        <rect class="st-basket-rim" x="-84" y="-22" width="168" height="18" rx="9" />
        <rect class="st-sticker" x="${(-bStickerW / 2).toFixed(1)}" y="4" width="${bStickerW}" height="24" rx="8" />
        <text class="st-sticker-mini" x="0" y="20" text-anchor="middle">${escapeHTML(basketLabel)}</text>
        <text data-st="basket-count" class="st-basket-count" x="0" y="52" text-anchor="middle">${startTotal}</text>
      </g>

      ${codePillMarkup(code.split("\n")[0])}
    </svg>`;

  function update(d, t) {
    const frozen = breakAt >= 0 && t >= breakMid;
    const tRun = frozen ? breakMid : t;
    const beltShift = (tRun * 420) % 28;
    d.setAttr("belt-tread", "stroke-dashoffset", (-beltShift).toFixed(2));

    let total = startTotal;
    let activeDesc = `${basketLabel} basket starts at ${startTotal}`;
    let basketBounce = 0;

    let advancedSlots = 0;
    for (let j = 0; j < items.length; j += 1) {
      const jMid = 0.06 + j * perItemWindow + perItemWindow * 0.50;
      const jEnd = 0.06 + (j + 1) * perItemWindow;
      advancedSlots += cubicInOut(seg(tRun, jMid, jEnd));
    }

    let isPaused = false;
    items.forEach((val, idx) => {
      const iStart = 0.06 + idx * perItemWindow;
      const iMid = iStart + perItemWindow * (pauseBetween ? 0.42 : 0.50);
      const iEnd = iStart + perItemWindow;
      const keep = acceptedFlags[idx];
      if (!(breakAt >= 0 && idx >= breakAt) && tRun >= iEnd - 0.02 && keep) {
        total += Number(val);
      }

      let x = 245;
      let y = 148;
      let op = breakAt >= 0 && idx > breakAt && frozen ? 0.42 : 1;
      let scale = 1;

      if (tRun < iStart) {
        const queueOffset = Math.max(0, idx - advancedSlots);
        x = 245 - queueOffset * 68;
        y = 148;
      } else if (tRun < iMid) {
        const u = cubicInOut(seg(tRun, iStart, iMid));
        x = lerp(245, 340, u);
        y = 148;
        activeDesc = pauseBetween
          ? `next() pulls ${val} -> yield one value cleanly`
          : `Checking ${val} against ${rule}`;
      } else if (idx === breakAt && t >= breakMid) {
        x = 340;
        y = 148;
        scale = 1.06;
        op = 1;
        activeDesc = `Match at ${val}! break stops loop immediately`;
      } else if (tRun < iEnd) {
        const rawU = seg(tRun, iMid, iEnd);
        if (pauseBetween && rawU < 0.35) {
          isPaused = true;
          x = 340;
          y = 148;
          activeDesc = `Yielded ${val} — generator pauses until next()`;
        } else {
          const u = pauseBetween ? seg(rawU, 0.35, 1) : rawU;
          if (keep) {
            const eu = easeOut(u);
            x = lerp(340, 565, eu);
            y = lerp(148, 178, u) - arc(u, 62);
            scale = lerp(1, 0.72, seg(u, 0.7, 1));
            op = lerp(1, 0, seg(u, 0.75, 1));
            activeDesc = `${val} passes! Drop it into ${basketLabel}`;
            if (u > 0.72) basketBounce = Math.sin(seg(u, 0.72, 1) * Math.PI) * 0.075;
          } else {
            const eu = cubicInOut(u);
            x = lerp(340, 360, eu);
            y = lerp(148, 232, eu);
            scale = lerp(1, 0.85, eu);
            op = lerp(1, 0.34, eu);
            activeDesc = `${val} skipped — basket stays unchanged`;
          }
        }
      } else {
        op = keep ? 0 : 0.32;
        x = 360;
        y = 232;
        scale = keep ? 0.7 : 0.85;
      }

      const toneClass = idx === breakAt && t >= breakMid
        ? "st-token-muted"
        : tRun >= iMid
          ? (keep ? "st-token-mint" : "st-token-muted")
          : "st-token-amber";
      d.setAttr(`crate-rect-${idx}`, "class", `st-token ${toneClass}`);
      d.setAttr(`crate-${idx}`, "opacity", op.toFixed(3));
      d.setAttr(`crate-${idx}`, "transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(3)})`);
    });

    if (frozen) {
      d.setAttr("tray-rect", "class", "st-skip-tray is-break");
    } else if (pauseBetween) {
      d.setAttr("tray-rect", "class", `st-skip-tray${isPaused ? " is-break" : ""}`);
      d.setText("tray-txt", isPaused ? "PAUSED" : "YIELD");
    }

    if (!frozen && t >= 0.80) activeDesc = `Finished loop — ${basketLabel} holds ${total}`;
    d.setText("basket-count", String(total));
    d.setAttr(
      "basket-g",
      "transform",
      basketBounce > 0.001
        ? `translate(565 180) scale(${(1 + basketBounce).toFixed(4)} ${(1 - basketBounce * 0.7).toFixed(4)})`
        : "translate(565 180)"
    );
    d.setBadge(activeDesc, frozen ? "warm" : t >= 0.80 ? "mint" : "warm");
    d.setCode(seg(t, 0.80, 0.95));
  }

  return { html, update };
}

/* =========================================================================
   4. STORY-LOCKERS (Strings, indexing, two pointers, stripping)
   ========================================================================= */
function buildLockers(visual) {
  const mode = visual.mode || "index";
  const raw = String(visual.raw ?? (mode === "clean" ? "  Ada  " : mode === "palindrome" ? "racecar" : "cat"));
  const clean = visual.cleaned !== undefined ? String(visual.cleaned) : raw.trim().toLowerCase();
  const cleanAction = String(visual.action || "strip");
  const midTrim = visual.midText !== undefined ? String(visual.midText) : raw.trim();
  const code = String(visual.code || (mode === "clean" ? 'clean = raw.strip().lower()' : mode === "palindrome" ? "while left < right:" : "first = word[0]"));

  if (mode === "clean") {
    const stickW = Math.max(58, cleanAction.length * 9.5 + 24);
    const html = `
      <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Clean text input">
        ${stageBadgeMarkup(`Raw text arrives: "${raw}"`, 380, 28, "blue")}
        <g data-st="paper-g" transform="translate(380 155)">
          <rect data-st="paper-card" class="st-paper-card" x="-210" y="-53" width="420" height="106" rx="18" />
          <text data-st="word" class="st-big-word" style="font-size:${raw.length > 14 ? 22 : 28}px" x="0" y="10" text-anchor="middle">${escapeHTML(`"${raw}"`)}</text>
        </g>
        <g data-st="broom" opacity="0" transform="translate(120 92)">
          <rect class="st-token st-token-amber" x="${(-stickW / 2).toFixed(1)}" y="-14" width="${stickW}" height="28" rx="9" />
          <text class="st-sticker-mini" x="0" y="5" text-anchor="middle">${escapeHTML(cleanAction)}</text>
        </g>
        ${codePillMarkup(code)}
      </svg>`;

    function update(d, t) {
      const sweepU = cubicInOut(seg(t, 0.14, 0.54));
      const doneU = smoothstep(seg(t, 0.56, 0.80));
      const display = doneU > 0.45 ? clean : sweepU > 0.65 ? midTrim : raw;
      const doneMsg = visual.doneLabel || `Clean text -> "${clean}"`;
      const banner = doneU > 0.45 ? doneMsg : sweepU > 0.18 ? `Applying .${cleanAction}() pass` : `Raw text arrives: "${raw}"`;
      const broomX = lerp(150, 610, sweepU);
      const broomOp = sweepU > 0.02 && sweepU < 0.96 ? Math.sin(sweepU * Math.PI) : 0;

      d.setAttr("broom", "opacity", broomOp.toFixed(3));
      d.setAttr("broom", "transform", `translate(${broomX.toFixed(2)} 92)`);
      d.setAttr("paper-card", "class", `st-paper-card${doneU > 0.45 ? " is-lit" : ""}`);
      d.setText("word", `"${display}"`);
      d.setBadge(banner, doneU > 0.45 ? "mint" : "blue");
      d.setCode(seg(t, 0.78, 0.94));
    }

    return { html, update };
  }

  const chars = Array.from(mode === "palindrome" ? clean : raw).slice(0, 7);
  const count = Math.max(1, chars.length);
  const tileW = 62;
  const gap = 12;
  const startX = (760 - (count * tileW + (count - 1) * gap)) / 2;
  const slotX = (idx) => startX + idx * (tileW + gap) + tileW / 2;

  const tilesMarkup = chars
    .map((ch, idx) => {
      const x = startX + idx * (tileW + gap);
      return `
        <g transform="translate(${x.toFixed(1)} 114)">
          <rect data-st="tile-${idx}" class="st-tile" x="0" y="0" width="${tileW}" height="78" rx="16" />
          <text class="st-tile-char" x="${tileW / 2}" y="48" text-anchor="middle">${escapeHTML(ch)}</text>
          <text class="st-tile-idx" x="${tileW / 2}" y="96" text-anchor="middle">${idx}</text>
        </g>`;
    })
    .join("");

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Character positions">
      ${stageBadgeMarkup("Each character sits in its own numbered slot", 380, 28, "blue")}
      <line class="st-floor" x1="90" y1="218" x2="670" y2="218" />
      ${tilesMarkup}
      <g data-st="ptr-a" transform="translate(${slotX(0).toFixed(1)} 80)">
        <rect data-st="ptr-a-rect" class="st-pointer-pill" x="-30" y="0" width="60" height="22" rx="11" />
        <text data-st="ptr-a-txt" class="st-pointer-text" x="0" y="15" text-anchor="middle">${mode === "palindrome" ? "left" : "word[0]"}</text>
      </g>
      <g data-st="ptr-b" opacity="${mode === "palindrome" ? "1" : "0"}" transform="translate(${slotX(count - 1).toFixed(1)} 80)">
        <rect data-st="ptr-b-rect" class="st-pointer-pill" x="-30" y="0" width="60" height="22" rx="11" />
        <text data-st="ptr-b-txt" class="st-pointer-text" x="0" y="15" text-anchor="middle">right</text>
      </g>
      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    if (mode === "palindrome") {
      const pairs = Math.max(1, Math.floor(count / 2));
      const u = seg(t, 0.14, 0.78) * pairs;
      const idx = Math.min(pairs, Math.floor(u));
      const frac = cubicInOut(u - Math.floor(u));
      const lPos = idx >= pairs ? pairs : idx + frac * 0.999;
      const rPos = Math.max(pairs, count - 1 - lPos);
      const lX = lerp(slotX(0), slotX(pairs), pairs ? lPos / pairs : 0);
      const rX = lerp(slotX(count - 1), slotX(pairs), pairs ? (count - 1 - rPos) / pairs : 0);
      const lRound = Math.round(lPos);
      const rRound = Math.round(rPos);
      const met = lRound === rRound;

      d.setAttr("ptr-a", "transform", `translate(${lX.toFixed(2)} 80)`);
      d.setAttr("ptr-b", "transform", `translate(${rX.toFixed(2)} 80)`);
      d.setAttr("ptr-b", "opacity", met ? "0" : "1");
      d.setText("ptr-a-txt", met ? "meet" : "left");

      chars.forEach((_, idx2) => {
        d.setAttr(`tile-${idx2}`, "class", `st-tile ${idx2 === lRound || idx2 === rRound ? "is-hot" : ""}`);
      });
      d.setBadge(`Compare ends: '${chars[lRound]}' at ${lRound} == '${chars[rRound]}' at ${rRound}`, met ? "mint" : "blue");
    } else {
      const glideU = cubicInOut(seg(t, 0.40, 0.60));
      const ptrX = lerp(slotX(0), slotX(count - 1), glideU);
      const isBack = glideU > 0.5;
      const txt = isBack ? "word[-1]" : "word[0]";
      const pw = Math.max(tileW - 6, txt.length * 8.2 + 16);
      d.setAttr("ptr-a", "transform", `translate(${ptrX.toFixed(2)} 80)`);
      d.setAttr("ptr-a-rect", "x", (-pw / 2).toFixed(1));
      d.setAttr("ptr-a-rect", "width", pw.toFixed(1));
      d.setText("ptr-a-txt", txt);
      const hotIdx = isBack ? count - 1 : 0;
      chars.forEach((_, idx2) => {
        d.setAttr(`tile-${idx2}`, "class", `st-tile ${idx2 === hotIdx ? "is-hot" : ""}`);
      });
      d.setBadge(isBack ? `Index -1 grabs '${chars[count - 1]}' from the back` : `Index 0 grabs '${chars[0]}' at the front`, isBack ? "mint" : "blue");
    }
    d.setCode(seg(t, 0.78, 0.94));
  }

  return { html, update };
}

/* =========================================================================
   5. STORY-DRAWERS (Lists & Dict frequency drawers)
   ========================================================================= */
function buildDrawers(visual) {
  const mode = visual.mode || "dict";
  const code = String(visual.code || (mode === "list" ? "items.append(9)" : 'counts[word] = counts.get(word, 0) + 1'));

  if (mode === "list") {
    const baseItems = Array.isArray(visual.items) && visual.items.length ? visual.items.slice(0, 2) : [4, 7];
    const added = visual.appendVal !== undefined ? visual.appendVal : 9;
    const initBadge = String(visual.title || "Calling append attaches a new car cleanly at the back");
    const doneBadge = String(visual.resultLabel || `Order kept: [${[...baseItems, added].join(", ")}]`);
    const countBase = baseItems.length;
    const startX = countBase === 1 ? 260 : 196;
    const stepX = 124;
    const targetCarX = startX + countBase * stepX;
    const hitchStart = startX + (countBase - 1) * stepX + 96;

    const html = `
      <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Ordered list append">
        ${stageBadgeMarkup(initBadge, 380, 28, "blue")}
        <line class="st-floor" x1="80" y1="214" x2="680" y2="214" />
        ${baseItems
          .map((val, idx) => {
            const x = startX + idx * stepX;
            const label = String(val).slice(0, 8);
            const fz = label.length > 5 ? 16 : 22;
            return `<g transform="translate(${x} 130)">
              <rect class="st-tile" x="0" y="0" width="96" height="68" rx="16" />
              <text class="st-tile-char" style="font-size:${fz}px" x="48" y="42" text-anchor="middle">${escapeHTML(label)}</text>
              <circle class="st-roller" cx="24" cy="76" r="8" />
              <circle class="st-roller" cx="72" cy="76" r="8" />
            </g>`;
          })
          .join("")}
        ${countBase > 1 ? `<line class="st-arm" x1="${startX + 96}" y1="164" x2="${startX + stepX}" y2="164" />` : ""}
        <line data-st="hitch" class="st-arm" x1="${hitchStart}" y1="164" x2="${hitchStart}" y2="164" />
        <g data-st="new-car" transform="translate(610 130)">
          <rect class="st-tile is-hot" x="0" y="0" width="96" height="68" rx="16" />
          <text class="st-tile-char" style="font-size:${String(added).length > 5 ? 16 : 22}px" x="48" y="42" text-anchor="middle">${escapeHTML(String(added).slice(0, 8))}</text>
          <circle class="st-roller" cx="24" cy="76" r="8" />
          <circle class="st-roller" cx="72" cy="76" r="8" />
        </g>
        ${codePillMarkup(code)}
      </svg>`;

    function update(d, t) {
      const rollU = cubicInOut(seg(t, 0.22, 0.70));
      const carX = lerp(610, targetCarX, rollU);
      const hitchEnd = lerp(hitchStart, targetCarX, smoothstep(seg(t, 0.56, 0.72)));
      const hitched = rollU > 0.92;
      d.setAttr("new-car", "transform", `translate(${carX.toFixed(2)} 130)`);
      d.setAttr("hitch", "x2", hitchEnd.toFixed(2));
      d.setBadge(hitched ? doneBadge : initBadge, hitched ? "mint" : "blue");
      d.setCode(seg(t, 0.78, 0.94));
    }

    return { html, update };
  }

  if (Array.isArray(visual.entries) && visual.entries.length) {
    const entries = visual.entries.slice(0, 4);
    const title = String(visual.title || "Dictionaries map named keys directly to values");
    const hotIndex = Number.isInteger(visual.hotIndex) ? visual.hotIndex : entries.length - 1;
    const actionLabel = String(visual.actionLabel || "");
    const drawerStart = (760 - (entries.length * 136 + (entries.length - 1) * 24)) / 2;

    const html = `
      <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Dictionary key-value drawers">
        ${stageBadgeMarkup(title, 380, 28, "blue")}
        ${entries
          .map((e, idx) => {
            const x = drawerStart + idx * 160;
            const initVal = String(e.from ?? e.val ?? "").slice(0, 11);
            const fz = initVal.length > 7 ? 17 : 22;
            const kicker = String(e.kicker || "VALUE");
            return `
              <g data-st="dcard-${idx}" opacity="0" transform="translate(${x.toFixed(1)} 106)">
                <rect data-st="drect-${idx}" class="st-carton-front" x="0" y="0" width="136" height="114" rx="16" />
                <rect class="st-sticker" x="14" y="-14" width="108" height="28" rx="9" />
                <text class="st-sticker-mini" x="68" y="4" text-anchor="middle">${escapeHTML(String(e.key).slice(0, 13))}</text>
                <text data-st="dval-${idx}" class="st-basket-count" style="font-size:${fz}px" x="68" y="72" text-anchor="middle">${escapeHTML(initVal)}</text>
                <text data-st="dkick-${idx}" class="st-note-kicker" x="68" y="96" text-anchor="middle">${escapeHTML(kicker)}</text>
              </g>`;
          })
          .join("")}
        ${codePillMarkup(code)}
      </svg>`;

    function update(d, t) {
      const enterU = seg(t, 0.04, 0.42);
      const actU = seg(t, 0.48, 0.80);
      entries.forEach((e, idx) => {
        const op = smoothstep(seg(enterU, idx * 0.18, idx * 0.18 + 0.5));
        const isHot = idx === hotIndex && actU > 0.1;
        const val = isHot && e.to !== undefined && actU > 0.45 ? String(e.to) : String(e.from ?? e.val ?? "");
        const x = drawerStart + idx * 160;
        const dy = isHot ? -arc(seg(actU, 0.2, 0.8), 6) : 0;
        d.setAttr(`dcard-${idx}`, "opacity", op.toFixed(3));
        d.setAttr(`dcard-${idx}`, "transform", `translate(${x.toFixed(1)} ${(106 + dy).toFixed(1)})`);
        d.setAttr(`drect-${idx}`, "class", `st-carton-front${isHot ? " is-hot-drawer" : ""}`);
        d.setText(`dval-${idx}`, val.slice(0, 11));
        if (e.toKicker && actU > 0.45 && idx === hotIndex) {
          d.setText(`dkick-${idx}`, String(e.toKicker));
        }
      });
      const doneMsg = actionLabel || `Drawer "${entries[hotIndex]?.key}" -> ${entries[hotIndex]?.to ?? entries[hotIndex]?.val}`;
      d.setBadge(actU > 0.48 ? doneMsg : title, actU > 0.48 ? "mint" : "blue");
      d.setCode(seg(t, 0.74, 0.94));
    }

    return { html, update };
  }

  const words = Array.isArray(visual.words) ? visual.words : ["a", "b", "a"];
  const uniqueKeys = [...new Set(words)].slice(0, 4);
  const drawerStart = (760 - (uniqueKeys.length * 124 + (uniqueKeys.length - 1) * 26)) / 2;
  const perWord = 0.68 / Math.max(1, words.length);
  const titleText = String(visual.title || "Dictionaries store named drawers for instant lookup");
  const kickerText = String(visual.kicker || "COUNT");

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Dictionary drawers">
      ${stageBadgeMarkup(titleText, 380, 28, "warm")}
      ${uniqueKeys
        .map((key, idx) => {
          const x = drawerStart + idx * 150;
          return `
            <g data-st="drawer-${idx}" transform="translate(${x.toFixed(1)} 106)">
              <rect data-st="drawer-rect-${idx}" class="st-carton-front" x="0" y="0" width="124" height="114" rx="16" />
              <rect class="st-sticker" x="22" y="-14" width="80" height="28" rx="9" />
              <text class="st-sticker-name" x="62" y="5" text-anchor="middle">${escapeHTML(`"${key}"`)}</text>
              <text data-st="drawer-cnt-${idx}" class="st-basket-count" x="62" y="72" text-anchor="middle">0</text>
              <text class="st-note-kicker" x="62" y="96" text-anchor="middle">${escapeHTML(kickerText)}</text>
            </g>`;
        })
        .join("")}
      ${words
        .map(
          (w, idx) => `
          <g data-st="fly-${idx}" opacity="0" transform="translate(95 150)">
            <rect class="st-token st-token-amber" x="-34" y="-18" width="68" height="36" rx="12" />
            <text class="st-token-text" x="0" y="6" text-anchor="middle">${escapeHTML(`"${w}"`)}</text>
          </g>`
        )
        .join("")}
      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const counts = {};
    let activeKey = "";

    words.forEach((word, idx) => {
      const start = 0.08 + idx * perWord;
      const end = start + perWord;
      const targetIdx = Math.max(0, uniqueKeys.indexOf(word));
      const targetX = drawerStart + targetIdx * 150 + 62;

      if (t >= end) {
        counts[word] = (counts[word] || 0) + 1;
        d.setAttr(`fly-${idx}`, "opacity", "0");
      } else if (t >= start) {
        const u = seg(t, start, end);
        const eu = cubicInOut(u);
        const x = lerp(95, targetX, eu);
        const y = lerp(150, 126, u) - arc(u, 38);
        const scale = lerp(1, 0.72, seg(u, 0.7, 1));
        const op = Math.min(smoothstep(seg(u, 0, 0.14)), 1 - smoothstep(seg(u, 0.82, 1)));
        d.setAttr(`fly-${idx}`, "opacity", op.toFixed(3));
        d.setAttr(`fly-${idx}`, "transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(3)})`);
        activeKey = word;
      } else {
        d.setAttr(`fly-${idx}`, "opacity", "0");
      }
    });

    uniqueKeys.forEach((key, idx) => {
      const x = drawerStart + idx * 150;
      const hot = key === activeKey;
      d.setAttr(`drawer-rect-${idx}`, "class", `st-carton-front ${hot ? "is-hot-drawer" : ""}`);
      d.setText(`drawer-cnt-${idx}`, String(counts[key] || 0));
      d.setAttr(`drawer-${idx}`, "transform", `translate(${x.toFixed(1)} 106)`);
    });

    d.setBadge(activeKey ? `Drop "${activeKey}" straight into its named drawer` : titleText, activeKey ? "warm" : "mint");
    d.setCode(seg(t, 0.78, 0.94));
  }

  return { html, update };
}

/* =========================================================================
   6. STORY-MACHINE (Functions — smooth 60fps gear & parcel return)
   ========================================================================= */
function buildMachine(visual) {
  const inputsList = Array.isArray(visual.inputs) && visual.inputs.length
    ? visual.inputs.slice(0, 3).map((v) => String(v))
    : [String(visual.inputVal ?? "20")];
  const ruleText = String(visual.ruleText ?? "+ 5");
  const outputVal = String(visual.outputVal ?? "25");
  const fnName = String(visual.fnName || "add_tax");
  const code = String(visual.code || "def add_tax(price): return price + 5");
  const showGear = fnName !== "print" && !visual.noGear;

  const inSummary = inputsList.map((s) => (s.length > 10 ? `${s.slice(0, 9)}…` : s)).join(", ");
  const outDisplay = outputVal.length > 22 ? `${outputVal.slice(0, 20)}…` : outputVal;
  const ruleDisplay = ruleText.length > 14 ? `${ruleText.slice(0, 13)}…` : ruleText;

  const outCharW = outDisplay.length > 12 ? 8.6 : 10.2;
  const outW = Math.min(264, Math.max(96, outDisplay.length * outCharW + 36));
  const outFontSize = outDisplay.length > 15 ? 13.5 : outDisplay.length > 11 ? 15.5 : 19;
  const formulaSize = ruleDisplay.length > 10 ? 15 : ruleDisplay.length > 6 ? 18 : 21;
  const fnStickW = Math.min(220, Math.max(152, (fnName.length + 2) * 10.2 + 30));

  const finalOutX = Math.min(626, 744 - outW / 2);
  const startBadge = fnName === "print" ? `Pass ${inSummary} into print()` : `Pass ${inSummary} into ${fnName}()`;
  const coinBaseY = inputsList.length === 1 ? [118] : inputsList.length === 2 ? [94, 154] : [82, 132, 182];

  const coinsMarkup = inputsList
    .map((raw, idx) => {
      const disp = raw.length > 14 ? `${raw.slice(0, 12)}…` : raw;
      const cw = Math.min(180, Math.max(68, disp.length * 9.4 + 28));
      const fz = disp.length > 11 ? 13 : disp.length > 8 ? 15 : 17.5;
      const sx = Math.max(cw / 2 + 16, 108);
      return `
        <g data-st="coin-${idx}" opacity="1" transform="translate(${sx} ${coinBaseY[idx]})">
          <rect class="st-token st-token-amber" x="${(-cw / 2).toFixed(1)}" y="-22" width="${cw}" height="44" rx="22" />
          <text class="st-token-text" style="font-size:${fz}px" x="0" y="6" text-anchor="middle">${escapeHTML(disp)}</text>
        </g>`;
    })
    .join("");

  const gearMarkup = showGear
    ? `<g data-st="gear" transform="translate(304 154) rotate(0)">
         <path class="st-gear-body" d="${gearCogPath()}" />
         <circle class="st-gear-core" cx="0" cy="0" r="5" />
       </g>`
    : "";

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Function machine">
      ${stageBadgeMarkup(startBadge, 380, 28, "blue")}
      <line class="st-floor" x1="80" y1="240" x2="680" y2="240" />

      ${coinsMarkup}

      <rect class="st-machine-body" x="248" y="66" width="244" height="172" rx="22" />
      <rect class="st-sticker" x="${(370 - fnStickW / 2).toFixed(1)}" y="78" width="${fnStickW}" height="28" rx="9" />
      <text class="st-sticker-name" x="370" y="97" text-anchor="middle">${escapeHTML(fnName)}()</text>

      <rect class="st-machine-glass" x="272" y="118" width="196" height="72" rx="14" />
      ${gearMarkup}
      <text class="st-machine-formula" style="font-size:${formulaSize}px" x="${showGear ? 394 : 370}" y="160" text-anchor="middle">${escapeHTML(ruleDisplay)}</text>
      <rect class="st-machine-chute" x="312" y="202" width="116" height="22" rx="8" />

      <g data-st="out-parcel" opacity="0" transform="translate(464 176) scale(0.4)">
        <rect class="st-token st-token-mint" x="${(-outW / 2).toFixed(1)}" y="-26" width="${outW}" height="52" rx="14" />
        <text class="st-token-text" style="font-size:${outFontSize}px" x="0" y="6" text-anchor="middle">${escapeHTML(outDisplay)}</text>
        <text class="st-note-kicker" x="0" y="-34" text-anchor="middle">${fnName === "print" ? "SCREEN OUTPUT" : "RETURN"}</text>
      </g>

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const spin = seg(t, 0.32, 0.64);
    const outU = seg(t, 0.58, 0.84);
    const outEase = easeBack(outU);

    inputsList.forEach((raw, idx) => {
      const disp = raw.length > 14 ? `${raw.slice(0, 12)}…` : raw;
      const cw = Math.min(180, Math.max(68, disp.length * 9.4 + 28));
      const sx = Math.max(cw / 2 + 16, 108);
      const offset = idx * 0.05;
      const coinIn = cubicInOut(seg(t, 0.04 + offset, 0.30 + offset));
      const cx = lerp(sx, 248, coinIn);
      const cy = lerp(coinBaseY[idx], 132, coinIn) - arc(coinIn, 20);
      const op = coinIn < 0.95 ? 1 - smoothstep(seg(t, 0.25 + offset, 0.32 + offset)) : 0;
      const sc = lerp(1, 0.65, smoothstep(seg(t, 0.23 + offset, 0.32 + offset)));
      d.setAttr(`coin-${idx}`, "opacity", op.toFixed(3));
      d.setAttr(`coin-${idx}`, "transform", `translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${sc.toFixed(3)})`);
    });

    if (showGear) {
      const gearRot = easeOut(spin) * 540;
      d.setAttr("gear", "transform", `translate(304 154) rotate(${gearRot.toFixed(1)})`);
    }

    const outX = lerp(464, finalOutX, outEase);
    const outY = lerp(176, 152, outEase);
    const outScale = outU > 0.02 ? Math.max(0.3, outEase) : 0.3;
    const outOp = outU > 0.02 ? Math.min(1, outU * 3) : 0;
    d.setAttr("out-parcel", "opacity", outOp.toFixed(3));
    d.setAttr("out-parcel", "transform", `translate(${outX.toFixed(2)} ${outY.toFixed(2)}) scale(${outScale.toFixed(3)})`);

    const outMsg = fnName === "print" ? `Screen prints ${outDisplay}` : `Answer returned: ${outDisplay}`;
    const banner = outU > 0.45 ? outMsg : spin > 0.08 ? `Runs ${ruleDisplay} on ${inSummary}` : startBadge;
    d.setBadge(banner, outU > 0.45 ? "mint" : "blue");
    d.setCode(seg(t, 0.80, 0.95));
  }

  return { html, update };
}

/* =========================================================================
   7. STORY-FILTER (Parsing & comprehensions — smooth slip glide)
   ========================================================================= */
function buildFilter(visual) {
  const mode = visual.mode || "comp";
  const code = String(visual.code || (mode === "parse" ? 'key, sep, val = line.partition("=")' : "[x * 2 for x in nums if x % 2 == 0]"));

  if (mode === "parse") {
    if (visual.inputLine !== undefined) {
      const lineStr = String(visual.inputLine);
      const sep = String(visual.sep || ",");
      const parts = Array.isArray(visual.tokens) ? visual.tokens : lineStr.split(sep).slice(0, 3);
      const html = `
        <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Split string parser">
          ${stageBadgeMarkup(`Split text wherever "${sep}" appears`, 380, 28, "blue")}
          <g data-st="whole-g" transform="translate(88 112)">
            <rect class="st-paper-card" x="0" y="0" width="218" height="84" rx="16" />
            <text class="st-note-kicker" x="109" y="24" text-anchor="middle">WHOLE TEXT</text>
            <text class="st-card-text" style="font-size:15px" x="109" y="56" text-anchor="middle">${escapeHTML(`"${lineStr.slice(0, 18)}"`)}</text>
          </g>
          <rect data-st="knife" class="st-token st-token-amber" x="334" y="132" width="76" height="44" rx="14" />
          <text class="st-sticker-mini" x="372" y="159" text-anchor="middle">split("${escapeHTML(sep)}")</text>
          <g data-st="parts-g" opacity="0" transform="translate(438 112)">
            <rect class="st-carton-front is-hot-drawer" x="0" y="0" width="234" height="84" rx="16" />
            <text class="st-note-kicker" x="117" y="24" text-anchor="middle">LIST OF PIECES</text>
            <text class="st-token-text" style="font-size:14px" x="117" y="56" text-anchor="middle">${escapeHTML(JSON.stringify(parts).slice(0, 24))}</text>
          </g>
          ${codePillMarkup(code)}
        </svg>`;
      function update(d, t) {
        const cutU = smoothstep(seg(t, 0.25, 0.55));
        const showOut = smoothstep(seg(t, 0.45, 0.78));
        d.setAttr("parts-g", "opacity", showOut.toFixed(3));
        d.setAttr("parts-g", "transform", `translate(${lerp(418, 438, showOut).toFixed(1)} 112)`);
        d.setBadge(showOut > 0.5 ? `Produces ${parts.length} strings cleanly in a list` : `Split text wherever "${sep}" appears`, showOut > 0.5 ? "mint" : "blue");
        d.setCode(seg(t, 0.76, 0.94));
      }
      return { html, update };
    }

    const slips = ["# comment", "mode=fast", "broken"];
    const html = `
      <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Line parser">
        ${stageBadgeMarkup("Incoming config slips", 380, 28, "warm")}
        <g data-st="slip-g" transform="translate(0 0)">
          <rect class="st-paper-card" x="115" y="106" width="215" height="92" rx="18" />
          <text class="st-note-kicker" x="222" y="128" text-anchor="middle">INCOMING LINE</text>
          <text data-st="slip-txt" class="st-card-text" x="222" y="164" text-anchor="middle"># comment</text>
        </g>

        <path class="st-arm" d="M342 152 L428 152" />
        <rect data-st="drawer-box" class="st-carton-front" x="442" y="102" width="208" height="100" rx="18" />
        <text data-st="drawer-kind" class="st-note-kicker" x="546" y="126" text-anchor="middle">TRASH TRAY</text>
        <text data-st="drawer-out" class="st-token-text" x="546" y="164" text-anchor="middle">skipped</text>
        ${codePillMarkup(code)}
      </svg>`;

    function update(d, t) {
      const progress = seg(t, 0.06, 0.82) * 3;
      const step = Math.min(2, Math.floor(progress));
      const localU = progress >= 3 ? 1 : progress - step;
      const slipX = lerp(-18, 0, easeOut(Math.min(1, localU * 3)));
      const currentSlip = slips[step];
      const hasEq = currentSlip.includes("=") && !currentSlip.startsWith("#");
      const eqIdx = currentSlip.indexOf("=");
      const k = eqIdx >= 0 ? currentSlip.slice(0, eqIdx) : "";
      const v = eqIdx >= 0 ? currentSlip.slice(eqIdx + 1) : "";

      d.setAttr("slip-g", "transform", `translate(${slipX.toFixed(2)} 0)`);
      d.setText("slip-txt", currentSlip);
      d.setAttr("drawer-box", "class", `st-carton-front ${hasEq ? "is-hot-drawer" : ""}`);
      d.setText("drawer-kind", hasEq ? "CONFIG DRAWER" : "TRASH TRAY");
      d.setText("drawer-out", hasEq ? `${k} -> "${v}"` : "skipped");
      const banner = currentSlip.startsWith("#") ? "Starts with # -> skip comment slip" : hasEq ? 'Split cleanly on "=" into drawer' : 'No "=" found -> discard safely';
      d.setBadge(banner, hasEq ? "mint" : "warm");
      d.setCode(seg(t, 0.80, 0.94));
    }

    return { html, update };
  }

  const inputs = Array.isArray(visual.items) ? visual.items : [1, 2, 3, 4];
  const ruleText = String(visual.ruleText || "even?");
  const mapText = String(visual.mapText || "-> x * x");
  const outOverride = Array.isArray(visual.outputs) ? visual.outputs : null;
  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Filter and transform list">
      ${stageBadgeMarkup(String(visual.title || "Sieve checks each item and builds a fresh collection"), 380, 28, "blue")}
      <rect class="st-paper-card" x="78" y="98" width="210" height="114" rx="18" />
      <text class="st-note-kicker" x="183" y="120" text-anchor="middle">INPUT</text>
      <text class="st-card-text" style="font-size:15px" x="183" y="164" text-anchor="middle">${escapeHTML(JSON.stringify(inputs).slice(0, 20))}</text>

      <g data-st="sieve-g">
        <rect class="st-gate-arch" x="315" y="114" width="130" height="82" rx="18" />
        <text class="st-gate-rule" x="380" y="148" text-anchor="middle">${escapeHTML(ruleText.slice(0, 12))}</text>
        <text class="st-gate-status is-yes" x="380" y="172" text-anchor="middle">${escapeHTML(mapText.slice(0, 14))}</text>
      </g>

      <rect class="st-carton-front is-hot-drawer" x="472" y="98" width="210" height="114" rx="18" />
      <text class="st-note-kicker" x="577" y="120" text-anchor="middle">${escapeHTML(String(visual.outLabel || "NEW TRAY"))}</text>
      <text data-st="tray-txt" class="st-token-text" style="font-size:15px" x="577" y="164" text-anchor="middle">[]</text>
      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const progress = seg(t, 0.10, 0.78);
    const shownCount = Math.min(inputs.length, Math.floor(progress * inputs.length) + 1);
    const produced = outOverride
      ? outOverride.slice(0, Math.min(outOverride.length, Math.max(1, Math.ceil(progress * outOverride.length))))
      : inputs.slice(0, shownCount).filter((n) => typeof n === "number" ? n % 2 === 0 : true).map((n) => typeof n === "number" ? n * n : n);
    const pulse = Math.sin(progress * inputs.length * Math.PI * 2) * 0.025;
    d.setAttr("sieve-g", "transform", `translate(380 155) scale(${(1 + pulse).toFixed(4)}) translate(-380 -155)`);
    d.setText("tray-txt", JSON.stringify(produced).slice(0, 22));
    d.setBadge(progress >= 0.8 ? `Built ${JSON.stringify(produced)}` : String(visual.title || "Sieve checks each item and builds a fresh collection"), progress >= 0.8 ? "mint" : "blue");
    d.setCode(seg(t, 0.80, 0.94));
  }

  return { html, update };
}

/* =========================================================================
   8. STORY-DOLLS (Recursion nested parcels — smooth emerge & unwind)
   ========================================================================= */
function buildDolls(visual) {
  const code = String(visual.code || "if n < 10: return n\nreturn n % 10 + sum_digits(n // 10)");
  const boxes = [
    { label: "123", digit: "3" },
    { label: "12", digit: "2" },
    { label: "1", digit: "1 (base)" },
  ];

  const boxesMarkup = boxes
    .map((box, idx) => {
      const x = 140 + idx * 175;
      const size = 128 - idx * 20;
      const y = 216 - size;
      const dw = Math.max(size - 20, box.digit.length * 8.4 + 18);
      return `
        <g data-st="doll-${idx}" opacity="${idx === 0 ? "1" : "0"}" transform="translate(${x} ${y})">
          <rect data-st="doll-rect-${idx}" class="st-carton-front ${idx === 2 ? "is-hot-drawer" : ""}" x="0" y="0" width="${size}" height="${size}" rx="18" />
          <text class="st-token-text" x="${size / 2}" y="${size / 2 - 4}" text-anchor="middle">${escapeHTML(box.label)}</text>
          <rect class="st-sticker" x="${(size / 2 - dw / 2).toFixed(1)}" y="${size - 32}" width="${dw.toFixed(1)}" height="24" rx="8" />
          <text class="st-sticker-mini" x="${size / 2}" y="${size - 15}" text-anchor="middle">${escapeHTML(box.digit)}</text>
        </g>`;
    })
    .join("");

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Nested recursion boxes">
      ${stageBadgeMarkup("Open each nested box to peel off the last digit", 380, 28, "warm")}
      <line class="st-floor" x1="90" y1="226" x2="670" y2="226" />
      ${boxesMarkup}
      ${codePillMarkup(code.split("\n")[0])}
    </svg>`;

  function update(d, t) {
    const openU = seg(t, 0.10, 0.58);
    const unwindU = seg(t, 0.60, 0.86);
    const activeIdx = unwindU > 0.12 ? 2 - Math.min(2, Math.floor(unwindU * 3)) : -1;

    boxes.forEach((_, idx) => {
      const x = 140 + idx * 175;
      const size = 128 - idx * 20;
      const y = 216 - size;
      const emerge = idx === 0 ? 1 : easeBack(seg(t, idx === 1 ? 0.24 : 0.42, idx === 1 ? 0.42 : 0.60));
      const op = idx === 0 ? 1 : smoothstep(seg(t, idx === 1 ? 0.24 : 0.42, idx === 1 ? 0.34 : 0.52));
      const lift = idx === activeIdx ? -5 : 0;
      const sc = Math.max(0.2, emerge);
      d.setAttr(`doll-${idx}`, "opacity", op.toFixed(3));
      d.setAttr(`doll-${idx}`, "transform", `translate(${x} ${(y + lift).toFixed(2)}) scale(${sc.toFixed(3)})`);
      d.setAttr(`doll-rect-${idx}`, "class", `st-carton-front ${idx === activeIdx || idx === 2 ? "is-hot-drawer" : ""}`);
    });

    const banner = unwindU > 0.2 ? "Close back up adding digits: 1 + 2 + 3 = 6" : openU > 0.68 ? "Smallest box 1! Stop opening here" : "Open each nested box to peel off the last digit";
    d.setBadge(banner, unwindU > 0.2 ? "mint" : "warm");
    d.setCode(seg(t, 0.80, 0.94));
  }

  return { html, update };
}

function buildLockerBoard(visual) {
  const title = String(visual.title || "Structured Slots");
  const code = String(visual.code || "");
  const rows = Array.isArray(visual.rows) && visual.rows.length ? visual.rows.slice(0, 3) : null;

  if (rows) {
    const colCount = Math.min(4, Math.max(1, ...rows.map((r) => (Array.isArray(r) ? r.length : 1))));
    const rowCount = rows.length;
    const cellW = colCount >= 4 ? 124 : colCount === 3 ? 148 : 178;
    const cellH = rowCount >= 3 ? 52 : 68;
    const gapX = 14;
    const gapY = 12;
    const totalW = colCount * cellW + (colCount - 1) * gapX;
    const totalH = rowCount * cellH + (rowCount - 1) * gapY;
    const startX = (760 - totalW) / 2;
    const startY = 82 + Math.max(0, (156 - totalH) / 2);
    const hotRow = Number.isInteger(visual.hotRow) ? visual.hotRow : rowCount > 1 ? 1 : 0;
    const hotCol = Number.isInteger(visual.hotCol) ? visual.hotCol : colCount > 1 ? 1 : 0;

    const gridMarkup = rows
      .map((rowArr, r) => {
        const list = Array.isArray(rowArr) ? rowArr.slice(0, colCount) : [rowArr];
        const y = startY + r * (cellH + gapY);
        return list
          .map((item, c) => {
            const cell = typeof item === "object" && item !== null ? item : { key: `[${r}][${c}]`, val: item };
            const x = startX + c * (cellW + gapX);
            const cx = cellW / 2;
            const kText = String(cell.key ?? `[${r}][${c}]`).slice(0, 12);
            const vText = String(cell.val ?? "").slice(0, 14);
            return `
              <g data-st="grid-${r}-${c}" opacity="0" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
                <rect data-st="gbox-${r}-${c}" class="st-paper-card" x="0" y="0" width="${cellW}" height="${cellH}" rx="14" />
                <text class="st-note-kicker" x="${cx}" y="${rowCount >= 3 ? 16 : 20}" text-anchor="middle">${escapeHTML(kText)}</text>
                <text class="st-token-text" style="font-size:${rowCount >= 3 ? 16 : 19}px" x="${cx}" y="${rowCount >= 3 ? 38 : 48}" text-anchor="middle">${escapeHTML(vText)}</text>
              </g>`;
          })
          .join("");
      })
      .join("");

    const html = `
      <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="${escapeHTML(title)}">
        ${stageBadgeMarkup(title, 380, 28, "blue")}
        <line class="st-floor" x1="80" y1="246" x2="680" y2="246" />
        ${gridMarkup}
        ${codePillMarkup(code)}
      </svg>`;

    function update(d, t) {
      let pickedVal = "";
      rows.forEach((rowArr, r) => {
        const list = Array.isArray(rowArr) ? rowArr.slice(0, colCount) : [rowArr];
        const rowU = smoothstep(seg(t, 0.05 + r * 0.16, 0.25 + r * 0.16));
        list.forEach((item, c) => {
          const isHot = r === hotRow && c === hotCol && t >= 0.56;
          if (r === hotRow && c === hotCol) {
            pickedVal = String(typeof item === "object" && item !== null ? item.val : item);
          }
          d.setAttr(`grid-${r}-${c}`, "opacity", rowU.toFixed(3));
          d.setAttr(`gbox-${r}-${c}`, "class", `st-paper-card${isHot ? " is-lit" : ""}`);
        });
      });
      if (t >= 0.56) {
        d.setBadge(`Row ${hotRow}, Col ${hotCol} -> grid[${hotRow}][${hotCol}] is ${pickedVal}`, "mint");
      } else {
        d.setBadge(title, "blue");
      }
      d.setCode(seg(t, 0.68, 0.90));
    }

    return { html, update };
  }

  const cells = Array.isArray(visual.cells) && visual.cells.length
    ? visual.cells.slice(0, 4)
    : [{ key: "0", val: "A" }, { key: "1", val: "B" }];
  const count = cells.length;
  const cardW = count >= 4 ? 146 : count === 3 ? 186 : 230;
  const gap = 16;
  const totalW = count * cardW + (count - 1) * gap;
  const startX = (760 - totalW) / 2;

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="${escapeHTML(title)}">
      ${stageBadgeMarkup(title, 380, 28, "blue")}
      <line class="st-floor" x1="80" y1="226" x2="680" y2="226" />
      ${cells
        .map((cell, idx) => {
          const x = startX + idx * (cardW + gap);
          const cx = cardW / 2;
          return `<g data-st="slot-${idx}" transform="translate(${x} 102)" opacity="0">
            <rect class="st-paper-card" data-st="box-${idx}" x="0" y="0" width="${cardW}" height="106" rx="16" />
            <text class="st-note-kicker" x="${cx}" y="30" text-anchor="middle">${escapeHTML(String(cell.key).slice(0, 14))}</text>
            <text class="st-token-text" x="${cx}" y="70" text-anchor="middle">${escapeHTML(String(cell.val).slice(0, 16))}</text>
          </g>`;
        })
        .join("")}
      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    for (let i = 0; i < count; i += 1) {
      const enter = smoothstep(seg(t, 0.04 + i * 0.13, 0.24 + i * 0.13));
      const lit = t >= 0.18 + i * 0.16 && t <= 0.48 + i * 0.16;
      const sx = startX + i * (cardW + gap);
      const sy = lerp(118, 102, enter);
      d.setAttr(`slot-${i}`, "opacity", enter.toFixed(3));
      d.setAttr(`slot-${i}`, "transform", `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
      d.setAttr(`box-${i}`, "class", `st-paper-card${lit ? " is-lit" : ""}`);
    }
    d.setCode(seg(t, 0.52, 0.84));
  }

  return { html, update };
}

function buildComparePanel(visual) {
  const left = String(visual.leftLabel || "Before");
  const right = String(visual.rightLabel || "After");
  const code = String(visual.code || "");

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Side-by-side comparison">
      ${stageBadgeMarkup("Compare side by side", 380, 28, "warm")}
      <line class="st-floor" x1="80" y1="226" x2="680" y2="226" />
      <g data-st="left-card" opacity="0" transform="translate(95 102)">
        <rect class="st-paper-card" x="0" y="0" width="242" height="106" rx="20" />
        <text class="st-note-kicker" x="121" y="30" text-anchor="middle">OPTION A</text>
        <text class="st-token-text" x="121" y="68" text-anchor="middle">${escapeHTML(left.slice(0, 24))}</text>
      </g>
      <path data-st="mid-arrow" class="st-arm" d="M352 155 L408 155" opacity="0" />
      <g data-st="right-card" opacity="0" transform="translate(423 102)">
        <rect class="st-paper-card is-lit" x="0" y="0" width="242" height="106" rx="20" />
        <text class="st-note-kicker" x="121" y="30" text-anchor="middle">OPTION B</text>
        <text class="st-token-text" x="121" y="68" text-anchor="middle">${escapeHTML(right.slice(0, 24))}</text>
      </g>
      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const uL = smoothstep(seg(t, 0.04, 0.34));
    const uA = smoothstep(seg(t, 0.28, 0.54));
    const uR = smoothstep(seg(t, 0.40, 0.74));
    d.setAttr("left-card", "opacity", uL.toFixed(3));
    d.setAttr("left-card", "transform", `translate(${lerp(60, 95, uL).toFixed(1)} 102)`);
    d.setAttr("mid-arrow", "opacity", uA.toFixed(3));
    d.setAttr("right-card", "opacity", uR.toFixed(3));
    d.setAttr("right-card", "transform", `translate(${lerp(460, 423, uR).toFixed(1)} 102)`);
    d.setCode(seg(t, 0.56, 0.86));
  }

  return { html, update };
}

/* =========================================================================
   11. STORY-SCREEN (Script lines running top-to-bottom onto a Terminal screen)
   ========================================================================= */
function buildScreenRunner(visual) {
  const rawLines = Array.isArray(visual.lines) && visual.lines.length
    ? visual.lines.slice(0, 3)
    : [{ code: 'print("Hello, World!")', out: "Hello, World!" }];
  const lines = rawLines.map((entry, idx) => ({
    code: String(entry.code || "").slice(0, 28),
    out: entry.out === undefined ? "" : String(entry.out).slice(0, 24),
    skipped: Boolean(entry.skipped) || String(entry.code || "").trim().startsWith("#"),
    label: entry.label || `Line ${idx + 1}`,
  }));
  const outputLines = lines
    .map((line, lineIdx) => ({ ...line, lineIdx }))
    .filter((line) => !line.skipped && line.out !== "");
  const codeSummary = String(visual.code || lines.map((l) => l.code).join("  |  "));

  const startAt = typeof visual.startAt === "number" ? Math.max(0, Math.min(0.6, visual.startAt)) : 0.04;
  const endAt = typeof visual.endAt === "number" ? Math.max(startAt + 0.15, Math.min(0.98, visual.endAt)) : 0.84;
  const idleBadge = String(visual.idleBadge || "Get ready — watch how Python runs top to bottom");

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Python script execution to screen">
      ${stageBadgeMarkup(idleBadge, 380, 28, "blue")}

      <g>
        <rect class="st-paper-card" x="30" y="68" width="346" height="184" rx="18" />
        <text class="st-note-kicker" x="52" y="92">PYTHON FILE · TOP TO BOTTOM</text>
        <g data-st="caret" opacity="0.45" transform="translate(46 119)">
          <polygon points="0,-6 10,0 0,6" fill="#e8591c" />
        </g>
        ${lines
          .map((line, idx) => {
            const ry = 104 + idx * 46;
            return `
            <g data-st="row-${idx}">
              <rect data-st="rowbox-${idx}" class="st-scr-row" x="62" y="${ry}" width="298" height="36" rx="10" />
              <text class="st-tile-idx" x="76" y="${ry + 22}">${idx + 1}</text>
              <text class="st-scr-code" x="94" y="${ry + 23}">${escapeHTML(line.code)}</text>
              ${line.skipped ? `<text data-st="skip-${idx}" class="st-scr-skip" x="348" y="${ry + 22}" text-anchor="end" opacity="0.55">SKIP #</text>` : ""}
            </g>`;
          })
          .join("")}
      </g>

      <g data-st="beam" opacity="0.25">
        <path class="st-arm" d="M386 156 L422 156" />
        <polygon points="418,149 432,156 418,163" fill="#e8591c" />
      </g>

      <g>
        <rect class="st-term-box" x="438" y="68" width="292" height="184" rx="18" />
        <circle cx="460" cy="88" r="4.5" fill="#f87171" />
        <circle cx="475" cy="88" r="4.5" fill="#fbbf24" />
        <circle cx="490" cy="88" r="4.5" fill="#34d399" />
        <text class="st-term-title" x="510" y="92">SCREEN OUTPUT</text>
        <line x1="450" y1="104" x2="718" y2="104" stroke="#312f38" stroke-width="1" />
        ${outputLines
          .map((item, outIdx) => {
            const oy = 136 + outIdx * 34;
            return `
            <g data-st="out-${item.lineIdx}" opacity="0" transform="translate(460 ${oy})">
              <text class="st-term-prompt" x="0" y="0">&gt;</text>
              <text class="st-term-out" x="18" y="0">${escapeHTML(item.out)}</text>
            </g>`;
          })
          .join("")}
        <rect data-st="cursor" x="460" y="124" width="9" height="16" rx="2" fill="#e8591c" opacity="0.85" />
      </g>

      ${codePillMarkup(codeSummary)}
    </svg>`;

  function update(d, t) {
    const count = lines.length;
    const started = t >= startAt;
    const stepPos = started ? seg(t, startAt, endAt) * count : 0;
    const activeIdx = Math.min(count - 1, Math.floor(stepPos));
    const localU = stepPos - activeIdx;

    const targetCaretY = 122 + activeIdx * 46;
    d.setAttr("caret", "transform", `translate(46 ${targetCaretY.toFixed(1)})`);
    d.setAttr("caret", "opacity", started ? "1" : "0.45");

    let latestPrintedOrder = -1;
    let currentBanner = idleBadge;
    let tone = "blue";
    let printingNow = false;

    for (let i = 0; i < count; i += 1) {
      const isActive = started && i === activeIdx && stepPos < count;
      const isDone = started && (i < activeIdx || stepPos >= count - 0.02);
      d.setAttr(
        `rowbox-${i}`,
        "class",
        isActive ? "st-scr-row is-hot" : isDone ? "st-scr-row is-done" : "st-scr-row"
      );

      const line = lines[i];
      if (!line.skipped && line.out !== "") {
        const outIndex = outputLines.findIndex((o) => o.lineIdx === i);
        const appeared = !started
          ? 0
          : i < activeIdx
            ? 1
            : i === activeIdx
              ? smoothstep(seg(localU, 0.16, 0.65))
              : 0;
        const slideY = 136 + outIndex * 34 + (1 - appeared) * 8;
        d.setAttr(`out-${i}`, "opacity", appeared.toFixed(3));
        d.setAttr(`out-${i}`, "transform", `translate(460 ${slideY.toFixed(1)})`);
        if (appeared > 0.25) latestPrintedOrder = outIndex;
      }

      if (isActive) {
        if (line.skipped) {
          currentBanner = `Line ${i + 1} starts with # -> skipped!`;
          tone = "warm";
        } else if (line.out === "") {
          currentBanner = `Line ${i + 1} sets up before printing`;
          tone = "blue";
        } else {
          printingNow = localU > 0.15 && localU < 0.88;
          currentBanner = outIndexLabel(i, outputLines, line.out);
          tone = "mint";
        }
      }
    }

    if (started && stepPos >= count - 0.05 && outputLines.length > 0) {
      currentBanner = outputLines.length > 1
        ? `Done: ${outputLines.length} lines printed in order`
        : `Screen shows: ${outputLines[0].out}`;
      tone = "mint";
    }

    const cursorY = latestPrintedOrder >= 0 ? 124 + (latestPrintedOrder + 1) * 34 : 124;
    d.setAttr("cursor", "y", Math.min(226, cursorY).toFixed(1));
    d.setAttr("beam", "opacity", printingNow ? "1" : "0.3");
    d.setBadge(currentBanner, tone);
    d.setCode(seg(t, Math.max(0.72, endAt - 0.06), 0.95));
  }

  return { html, update };
}

function outIndexLabel(lineIdx, outputLines, outText) {
  const pos = outputLines.findIndex((o) => o.lineIdx === lineIdx);
  if (pos > 0) return `Line ${lineIdx + 1} prints below -> "${outText}"`;
  return `Line ${lineIdx + 1} prints -> "${outText}"`;
}

/* =========================================================================
   12. STORY-VENN (Set algebra: union, intersection, difference, symdiff)
   ========================================================================= */
let vennUidCounter = 0;

function normalizeSetOp(rawOp) {
  const s = String(rawOp || "intersection").toLowerCase();
  if (s === "|" || s.includes("union")) return "union";
  if (s === "-" || s.includes("diff") && !s.includes("sym")) return "difference";
  if (s === "^" || s.includes("sym")) return "symdiff";
  return "intersection";
}

function buildVenn(visual) {
  vennUidCounter += 1;
  const uid = vennUidCounter;
  const op = normalizeSetOp(visual.operation || visual.op);
  const labelA = String(visual.labelA || "Set A");
  const labelB = String(visual.labelB || "Set B");
  const arrA = Array.isArray(visual.setA) ? visual.setA.slice(0, 4) : [1, 2, 3];
  const arrB = Array.isArray(visual.setB) ? visual.setB.slice(0, 4) : [3, 4, 5];
  const strA = arrA.map(String);
  const strB = arrB.map(String);
  const aOnly = strA.filter((v) => !strB.includes(v));
  const both = strA.filter((v) => strB.includes(v));
  const bOnly = strB.filter((v) => !strA.includes(v));
  const result =
    op === "union"
      ? [...new Set([...strA, ...strB])]
      : op === "intersection"
        ? both
        : op === "difference"
          ? aOnly
          : [...aOnly, ...bOnly];
  const code = String(
    visual.code ||
      (op === "union" ? "a | b" : op === "intersection" ? "a & b" : op === "difference" ? "a - b" : "a ^ b")
  );
  const resultText = `{${result.join(", ") || " "}}`;
  const opWord =
    op === "union"
      ? "Union (|): everything in A or B"
      : op === "intersection"
        ? "Intersection (&): only items in BOTH sets"
        : op === "difference"
          ? "Difference (-): items in A, minus B"
          : "Symmetric difference (^): items in ONE set only";

  const cxA = 238;
  const cxB = 362;
  const cy = 152;
  const r = 74;

  const shadeSvg =
    op === "union"
      ? `<circle cx="${cxA}" cy="${cy}" r="${r}" /><circle cx="${cxB}" cy="${cy}" r="${r}" />`
      : op === "intersection"
        ? `<g clip-path="url(#va-${uid})"><circle cx="${cxB}" cy="${cy}" r="${r}" /></g>`
        : op === "difference"
          ? `<circle cx="${cxA}" cy="${cy}" r="${r}" mask="url(#mdiff-${uid})" />`
          : `<g mask="url(#mxor-${uid})"><circle cx="${cxA}" cy="${cy}" r="${r}" /><circle cx="${cxB}" cy="${cy}" r="${r}" /></g>`;

  const regionPills = [
    ...aOnly.slice(0, 2).map((txt, idx) => ({
      txt,
      inRes: op === "union" || op === "difference" || op === "symdiff",
      x: 198,
      y: 138 + idx * 30,
    })),
    ...both.slice(0, 2).map((txt, idx) => ({
      txt,
      inRes: op === "union" || op === "intersection",
      x: 300,
      y: 138 + idx * 30,
    })),
    ...bOnly.slice(0, 2).map((txt, idx) => ({
      txt,
      inRes: op === "union" || op === "symdiff",
      x: 402,
      y: 138 + idx * 30,
    })),
  ];

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Set Venn operation">
      <defs>
        <clipPath id="va-${uid}"><circle cx="${cxA}" cy="${cy}" r="${r}" /></clipPath>
        <mask id="mdiff-${uid}">
          <rect x="0" y="0" width="760" height="315" fill="#fff" />
          <circle cx="${cxB}" cy="${cy}" r="${r}" fill="#000" />
        </mask>
        <mask id="mxor-${uid}">
          <rect x="0" y="0" width="760" height="315" fill="#fff" />
          <g clip-path="url(#va-${uid})"><circle cx="${cxB}" cy="${cy}" r="${r}" fill="#000" /></g>
        </mask>
      </defs>
      ${stageBadgeMarkup(opWord, 380, 28, "blue")}

      <g data-st="shade" class="st-venn-shade" opacity="0">${shadeSvg}</g>
      <circle class="st-venn-circle" cx="${cxA}" cy="${cy}" r="${r}" />
      <circle class="st-venn-circle st-venn-circle-b" cx="${cxB}" cy="${cy}" r="${r}" />
      <text class="st-venn-ring-label" x="176" y="70" text-anchor="middle">${escapeHTML(labelA)}</text>
      <text class="st-venn-ring-label" x="424" y="70" text-anchor="middle">${escapeHTML(labelB)}</text>

      ${regionPills
        .map(
          (p, i) => `
          <g transform="translate(${p.x} ${p.y})">
            <rect data-st="vp-${i}" class="st-token st-token-amber" x="-21" y="-13" width="42" height="26" rx="10" />
            <text class="st-sticker-mini" x="0" y="5" text-anchor="middle">${escapeHTML(p.txt.slice(0, 6))}</text>
          </g>`
        )
        .join("")}

      <path data-st="arrow" class="st-arm" d="M452 152 L494 152" opacity="0" />
      <g data-st="res-box" opacity="0" transform="translate(508 104)">
        <rect class="st-paper-card is-lit" x="0" y="0" width="194" height="96" rx="18" />
        <text class="st-note-kicker" x="97" y="28" text-anchor="middle">RESULT SET</text>
        <text class="st-card-text" x="97" y="64" text-anchor="middle">${escapeHTML(resultText.slice(0, 18))}</text>
      </g>

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const shadeOp = smoothstep(seg(t, 0.24, 0.56));
    const resOp = smoothstep(seg(t, 0.56, 0.84));
    d.setAttr("shade", "opacity", shadeOp.toFixed(3));
    d.setAttr("arrow", "opacity", resOp.toFixed(3));
    d.setAttr("res-box", "opacity", resOp.toFixed(3));
    d.setAttr("res-box", "transform", `translate(${lerp(496, 508, resOp).toFixed(1)} 104)`);
    regionPills.forEach((p, i) => {
      const cls = t >= 0.36 ? (p.inRes ? "st-token st-token-mint" : "st-token st-token-muted") : "st-token st-token-amber";
      d.setAttr(`vp-${i}`, "class", cls);
    });
    d.setBadge(t >= 0.58 ? `${opWord} -> ${resultText}` : opWord, t >= 0.58 ? "mint" : "blue");
    d.setCode(seg(t, 0.72, 0.92));
  }

  return { html, update };
}

/* =========================================================================
   13. STORY-NET (try / except / finally safety net)
   ========================================================================= */
function buildNet(visual) {
  const raises = visual.raises !== false;
  const action = String(visual.action || "int('abc')");
  const errorName = String(visual.errorName || "ValueError");
  const recovery = String(visual.recovery || "Use fallback");
  const hasFinally = visual.hasFinally !== false;
  const finallyText = String(visual.finallyText || "Done");
  const code = String(visual.code || (raises ? `try: x = ${action}  except ${errorName}: ...` : "try: run()  finally: cleanup()"));

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Try except safety net">
      ${stageBadgeMarkup(`Running "${action}" inside try block`, 380, 28, "blue")}

      <rect class="st-net-platform" x="54" y="130" width="114" height="50" rx="14" />
      <text class="st-note-kicker" x="111" y="152" text-anchor="middle">TRY</text>
      <text class="st-chip-text" x="111" y="170" text-anchor="middle">start</text>

      <path data-st="rope" class="st-rope" d="M168 134 Q340 136 512 134" />

      <rect data-st="ok-pad" class="st-net-platform" x="512" y="130" width="102" height="50" rx="14" />
      <text class="st-note-kicker" x="563" y="152" text-anchor="middle">TRY OK</text>
      <text class="st-chip-text" x="563" y="170" text-anchor="middle">no error</text>

      ${
        hasFinally
          ? `<rect data-st="fin-pad" class="st-net-platform" x="626" y="130" width="90" height="50" rx="14" />
             <text class="st-note-kicker" x="671" y="152" text-anchor="middle">FINALLY</text>
             <text class="st-chip-text" x="671" y="170" text-anchor="middle">${escapeHTML(finallyText.slice(0, 10))}</text>`
          : ""
      }

      <path data-st="net-mesh" class="st-safety-net" d="M214 196 Q340 218 466 196" />
      <rect class="st-sticker" x="268" y="218" width="144" height="26" rx="9" />
      <text class="st-sticker-mini" x="340" y="236" text-anchor="middle">except ${escapeHTML(errorName.slice(0, 12))}</text>

      <g data-st="caught-pill" opacity="0" transform="translate(340 174)">
        <rect class="st-token st-token-mint" x="-52" y="-14" width="104" height="28" rx="12" />
        <text class="st-sticker-mini" x="0" y="5" text-anchor="middle">Caught! ${escapeHTML(recovery.slice(0, 8))}</text>
      </g>

      ${mascotMarkup({ dataKey: "walker", x: 111, y: 120, badge: action, radius: 19 })}
      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const walkU = seg(t, 0.04, 0.36);
    let wx = lerp(111, 340, cubicInOut(walkU));
    let wy = 120;
    let caughtOp = 0;
    let netSag = 218;
    let finHot = false;
    let banner = `Running "${action}" carefully across try`;
    let tone = "blue";

    if (raises) {
      if (t >= 0.36 && t < 0.64) {
        const dropU = cubicInOut(seg(t, 0.36, 0.60));
        wx = 340;
        wy = lerp(120, 192, dropU);
        netSag = lerp(218, 240, Math.sin(dropU * Math.PI));
        caughtOp = smoothstep(seg(t, 0.48, 0.64));
        banner = `${errorName}! Safety net catches it safely`;
        tone = "warm";
      } else if (t >= 0.64) {
        const toFin = cubicInOut(seg(t, 0.66, 0.88));
        caughtOp = 1;
        wx = hasFinally ? lerp(340, 671, toFin) : 340;
        wy = hasFinally ? lerp(192, 120, toFin) - arc(toFin, 32) : 192;
        finHot = hasFinally && toFin > 0.72;
        banner = finHot ? `Handled safely -> finally always runs` : `${errorName}! Caught in except: ${recovery}`;
        tone = "mint";
      }
    } else if (t >= 0.36) {
      const crossU = cubicInOut(seg(t, 0.36, 0.76));
      wx = lerp(340, hasFinally ? 671 : 563, crossU);
      wy = 120 - Math.abs(Math.sin(crossU * Math.PI * 2)) * 3;
      finHot = hasFinally && crossU > 0.78;
      banner = finHot ? `Success! finally cleans up at the end` : `No error raised — try crosses cleanly`;
      tone = "mint";
    }

    d.setAttr("walker", "transform", `translate(${wx.toFixed(2)} ${wy.toFixed(2)})`);
    d.setAttr("net-mesh", "d", `M214 196 Q340 ${netSag.toFixed(1)} 466 196`);
    d.setAttr("net-mesh", "class", `st-safety-net${caughtOp > 0.4 ? " is-caught" : ""}`);
    d.setAttr("caught-pill", "opacity", caughtOp.toFixed(3));
    if (hasFinally) {
      d.setAttr("fin-pad", "class", `st-net-platform${finHot ? " is-finally" : ""}`);
    }
    d.setBadge(banner, tone);
    d.setCode(seg(t, 0.74, 0.94));
  }

  return { html, update };
}

/* =========================================================================
   14. STORY-BLUEPRINT (Class blueprint stamping out distinct instances)
   ========================================================================= */
function buildBlueprint(visual) {
  const className = String(visual.className || "Player");
  const fields = Array.isArray(visual.fields) && visual.fields.length ? visual.fields.slice(0, 2) : ["name", "xp"];
  const instances = Array.isArray(visual.instances) && visual.instances.length ? visual.instances.slice(0, 2) : ["ada", "sam"];
  const code = String(visual.code || `class ${className}: def __init__(self, ...):`);

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Class blueprint stamping objects">
      ${stageBadgeMarkup(`One ${className} class stamps many distinct objects`, 380, 28, "blue")}

      <rect class="st-blueprint-box" x="52" y="84" width="184" height="148" rx="18" />
      <text class="st-note-kicker" x="144" y="108" text-anchor="middle">CLASS BLUEPRINT</text>
      <text class="st-card-text" x="144" y="138" text-anchor="middle">${escapeHTML(className)}</text>
      ${fields
        .map(
          (f, i) => `
          <rect class="st-inherit-chip" x="78" y="${154 + i * 32}" width="132" height="24" rx="8" />
          <text class="st-chip-text" x="144" y="${171 + i * 32}" text-anchor="middle">self.${escapeHTML(String(f).slice(0, 12))}</text>`
        )
        .join("")}

      ${instances
        .map((inst, idx) => {
          const ix = 286 + idx * 214;
          return `
            <g data-st="inst-${idx}" opacity="0.25" transform="translate(${ix} 102)">
              <rect data-st="inst-card-${idx}" class="st-paper-card" x="0" y="0" width="176" height="130" rx="18" />
              <rect class="st-sticker" x="34" y="-14" width="108" height="28" rx="9" />
              <text class="st-sticker-mini" x="88" y="5" text-anchor="middle">${escapeHTML(String(inst))}</text>
              ${fields
                .map(
                  (f, fi) => `<text class="st-note-kicker" x="88" y="${46 + fi * 32}" text-anchor="middle">${escapeHTML(String(f))}: ready</text>`
                )
                .join("")}
            </g>`;
        })
        .join("")}

      <g data-st="stamp" opacity="0" transform="translate(144 64)">
        <rect class="st-stamp-head" x="-64" y="-14" width="128" height="28" rx="10" />
        <text class="st-pointer-text" x="0" y="5" text-anchor="middle">${escapeHTML(className)}()</text>
      </g>

      ${codePillMarkup(code.split("\n")[0])}
    </svg>`;

  function update(d, t) {
    const s1 = seg(t, 0.12, 0.46);
    const s2 = seg(t, 0.48, 0.82);
    const activeTwo = t >= 0.48;
    const stepU = activeTwo ? s2 : s1;
    const stampX = activeTwo ? lerp(374, 588, easeOut(seg(s2, 0, 0.35))) : lerp(144, 374, easeOut(seg(s1, 0, 0.35)));
    const press = arc(seg(stepU, 0.35, 0.78), 32);
    const stampOp = t >= 0.08 && t <= 0.88 ? 1 : 0;

    d.setAttr("stamp", "opacity", stampOp.toFixed(2));
    d.setAttr("stamp", "transform", `translate(${stampX.toFixed(1)} ${(64 + press).toFixed(1)})`);

    const d1 = t >= 0.32;
    const d2 = instances.length > 1 && t >= 0.68;
    d.setAttr("inst-0", "opacity", d1 ? "1" : "0.28");
    d.setAttr("inst-card-0", "class", `st-paper-card${d1 ? " is-lit" : ""}`);
    if (instances.length > 1) {
      d.setAttr("inst-1", "opacity", d2 ? "1" : "0.28");
      d.setAttr("inst-card-1", "class", `st-paper-card${d2 ? " is-lit" : ""}`);
    }

    const banner = d2
      ? `Stamped ${instances.join(" & ")} — separate objects, shared schema`
      : d1
        ? `Stamped "${instances[0]}" object from ${className} blueprint`
        : `One ${className} class stamps many distinct objects`;
    d.setBadge(banner, d2 ? "mint" : "blue");
    d.setCode(seg(t, 0.74, 0.94));
  }

  return { html, update };
}

/* =========================================================================
   15. STORY-INHERIT (Parent class attributes inherited + extended by Child)
   ========================================================================= */
function buildInheritance(visual) {
  const parentName = String(visual.parentName || "Animal");
  const childName = String(visual.childName || "Dog");
  const parentAttrs = Array.isArray(visual.parentAttrs) && visual.parentAttrs.length ? visual.parentAttrs.slice(0, 2) : ["eat()", "sleep()"];
  const ownAttrs = Array.isArray(visual.ownAttrs) && visual.ownAttrs.length ? visual.ownAttrs.slice(0, 2) : ["bark()"];
  const code = String(visual.code || `class ${childName}(${parentName}):`);

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Class inheritance diagram">
      ${stageBadgeMarkup(`${childName} inherits traits from ${parentName}`, 380, 28, "blue")}

      <rect class="st-paper-card" x="175" y="60" width="410" height="72" rx="16" />
      <text class="st-note-kicker" x="380" y="80" text-anchor="middle">PARENT · ${escapeHTML(parentName)}</text>
      ${parentAttrs
        .map((attr, idx) => {
          const x = 235 + idx * 160;
          return `
            <rect class="st-inherit-chip" x="${x}" y="92" width="130" height="28" rx="9" />
            <text class="st-chip-text" x="${x + 65}" y="110" text-anchor="middle">${escapeHTML(String(attr))}</text>`;
        })
        .join("")}

      <path data-st="link" class="st-arm" d="M380 134 L380 162" opacity="0" />

      <g data-st="child-g" opacity="0" transform="translate(115 166)">
        <rect class="st-paper-card is-lit" x="0" y="0" width="530" height="80" rx="18" />
        <text class="st-note-kicker" x="265" y="22" text-anchor="middle">CHILD · ${escapeHTML(childName)}(${escapeHTML(parentName)})</text>
        ${parentAttrs
          .map((attr, idx) => {
            const x = 24 + idx * 145;
            return `
              <g data-st="inh-${idx}" opacity="0">
                <rect class="st-inherit-chip" x="${x}" y="34" width="130" height="32" rx="10" />
                <text class="st-chip-text" x="${x + 65}" y="54" text-anchor="middle">${escapeHTML(String(attr))}</text>
              </g>`;
          })
          .join("")}
        ${ownAttrs
          .map((attr, idx) => {
            const x = 330 + idx * 100;
            return `
              <g data-st="own-${idx}" opacity="0">
                <rect class="st-inherit-chip is-own" x="${x}" y="34" width="90" height="32" rx="10" />
                <text class="st-chip-text" x="${x + 45}" y="54" text-anchor="middle">+ ${escapeHTML(String(attr).slice(0, 9))}</text>
              </g>`;
          })
          .join("")}
      </g>

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    d.setAttr("link", "opacity", smoothstep(seg(t, 0.10, 0.30)).toFixed(3));
    d.setAttr("child-g", "opacity", smoothstep(seg(t, 0.14, 0.34)).toFixed(3));
    parentAttrs.forEach((_, idx) => {
      d.setAttr(`inh-${idx}`, "opacity", smoothstep(seg(t, 0.30 + idx * 0.12, 0.50 + idx * 0.12)).toFixed(3));
    });
    ownAttrs.forEach((_, idx) => {
      d.setAttr(`own-${idx}`, "opacity", smoothstep(seg(t, 0.58 + idx * 0.12, 0.78 + idx * 0.12)).toFixed(3));
    });
    const done = t >= 0.72;
    d.setBadge(
      done ? `${childName} keeps parent methods and adds ${ownAttrs.join(", ")}` : `${childName} inherits traits from ${parentName}`,
      done ? "mint" : "blue"
    );
    d.setCode(seg(t, 0.72, 0.92));
  }

  return { html, update };
}

/* =========================================================================
   16. STORY-SCALE (Balance seesaw comparing values: <, >, ==, min, max)
   ========================================================================= */
function buildScale(visual) {
  const leftVal = String(visual.left ?? "8");
  const rightVal = String(visual.right ?? "3");
  const opLabel = String(visual.op || ">");
  const resText = String(visual.result ?? "True");
  const numL = Number(leftVal);
  const numR = Number(rightVal);
  const targetDeg = visual.tilt === "left" || numL > numR ? -12 : visual.tilt === "right" || numR > numL ? 12 : 0;
  const code = String(visual.code || `${leftVal} ${opLabel} ${rightVal}`);

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Comparison balance scale">
      ${stageBadgeMarkup(`Compare ${leftVal} ${opLabel} ${rightVal} on the balance`, 380, 28, "blue")}
      <line class="st-floor" x1="120" y1="242" x2="640" y2="242" />
      <polygon class="st-scale-fulcrum" points="354,242 380,178 406,242" />

      <g data-st="beam-g" transform="translate(380 176) rotate(0)">
        <line class="st-scale-beam" x1="-170" y1="0" x2="170" y2="0" />
        <circle class="st-arm-hub" cx="0" cy="0" r="8" />
      </g>

      <g data-st="pan-l" transform="translate(210 154)">
        <rect class="st-token st-token-amber" x="-48" y="-24" width="96" height="44" rx="14" />
        <text class="st-token-text" x="0" y="4" text-anchor="middle">${escapeHTML(leftVal.slice(0, 10))}</text>
      </g>
      <g data-st="pan-r" transform="translate(550 154)">
        <rect class="st-token st-token-mint" x="-48" y="-24" width="96" height="44" rx="14" />
        <text class="st-token-text" x="0" y="4" text-anchor="middle">${escapeHTML(rightVal.slice(0, 10))}</text>
      </g>

      <g data-st="res-badge" opacity="0" transform="translate(380 104)">
        <rect class="st-paper-card is-lit" x="-72" y="-24" width="144" height="48" rx="14" />
        <text class="st-note-kicker" x="0" y="-4" text-anchor="middle">RESULT</text>
        <text class="st-card-text" x="0" y="16" text-anchor="middle">${escapeHTML(resText.slice(0, 12))}</text>
      </g>

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const tiltU = cubicInOut(seg(t, 0.22, 0.64));
    const deg = targetDeg * tiltU;
    const rad = (deg * Math.PI) / 180;
    const dy = Math.sin(rad) * 170;
    const dropL = lerp(120, 152 - dy, easeOut(seg(t, 0.06, 0.24)));
    const dropR = lerp(120, 152 + dy, easeOut(seg(t, 0.06, 0.24)));

    d.setAttr("beam-g", "transform", `translate(380 176) rotate(${deg.toFixed(2)})`);
    d.setAttr("pan-l", "transform", `translate(210 ${dropL.toFixed(2)})`);
    d.setAttr("pan-r", "transform", `translate(550 ${dropR.toFixed(2)})`);
    d.setAttr("res-badge", "opacity", smoothstep(seg(t, 0.58, 0.80)).toFixed(3));
    d.setBadge(t >= 0.58 ? `${leftVal} ${opLabel} ${rightVal} -> ${resText}` : `Compare ${leftVal} ${opLabel} ${rightVal}`, t >= 0.58 ? "mint" : "blue");
    d.setCode(seg(t, 0.72, 0.92));
  }

  return { html, update };
}

/* =========================================================================
   17. STORY-FUNNEL (Many items pour in, one aggregate value drips out)
   ========================================================================= */
function buildFunnel(visual) {
  const items = Array.isArray(visual.items) && visual.items.length ? visual.items.slice(0, 4) : [4, 7, 2, 5];
  const fnName = String(visual.fnName || "sum");
  const outVal = String(visual.outputVal ?? "18");
  const code = String(visual.code || `${fnName}(${JSON.stringify(items)})`);
  const spacing = 74;
  const startX = 380 - ((items.length - 1) * spacing) / 2;

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Aggregation funnel">
      ${stageBadgeMarkup(`Pour ${items.length} values into ${fnName}()`, 380, 28, "blue")}

      ${items
        .map(
          (val, idx) => `
          <g data-st="drop-${idx}" transform="translate(${(startX + idx * spacing).toFixed(1)} 78)">
            <rect class="st-token st-token-amber" x="-26" y="-17" width="52" height="34" rx="12" />
            <text class="st-sticker-mini" x="0" y="5" text-anchor="middle">${escapeHTML(String(val))}</text>
          </g>`
        )
        .join("")}

      <path class="st-funnel-body" d="M220 104 L540 104 L424 166 L424 192 L336 192 L336 166 Z" />
      <text class="st-card-text" x="380" y="142" text-anchor="middle">${escapeHTML(fnName)}()</text>

      <g data-st="out-drop" opacity="0" transform="translate(380 202)">
        <rect class="st-token st-token-mint" x="-52" y="-18" width="104" height="36" rx="14" />
        <text class="st-token-text" x="0" y="6" text-anchor="middle">${escapeHTML(outVal.slice(0, 12))}</text>
      </g>

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    items.forEach((_, idx) => {
      const start = 0.08 + idx * 0.09;
      const u = cubicInOut(seg(t, start, start + 0.34));
      const x = lerp(startX + idx * spacing, 380, u);
      const y = lerp(78, 126, u);
      const op = 1 - smoothstep(seg(u, 0.72, 1));
      d.setAttr(`drop-${idx}`, "transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      d.setAttr(`drop-${idx}`, "opacity", op.toFixed(3));
    });

    const outU = cubicInOut(seg(t, 0.56, 0.84));
    d.setAttr("out-drop", "opacity", smoothstep(seg(t, 0.54, 0.66)).toFixed(3));
    d.setAttr("out-drop", "transform", `translate(380 ${lerp(186, 224, outU).toFixed(1)})`);
    d.setBadge(outU > 0.6 ? `${fnName}() combines all inputs -> ${outVal}` : `Pour ${items.length} values into ${fnName}()`, outU > 0.6 ? "mint" : "blue");
    d.setCode(seg(t, 0.74, 0.94));
  }

  return { html, update };
}

/* =========================================================================
   18. STORY-SCANNER (Beam sweeps items until match or end)
   ========================================================================= */
function buildScanner(visual) {
  const items = Array.isArray(visual.items) && visual.items.length ? visual.items.slice(0, 5) : ["a", "b", "c", "d"];
  const target = String(visual.target ?? items[Math.min(1, items.length - 1)]);
  const rawMatch = visual.matchIndex !== undefined ? Number(visual.matchIndex) : items.map(String).indexOf(target);
  const matchIndex = Number.isInteger(rawMatch) ? rawMatch : -1;
  const stopIdx = matchIndex >= 0 ? matchIndex : items.length - 1;
  const code = String(visual.code || `"${target}" in items`);

  const tileW = 76;
  const gap = 14;
  const totalW = items.length * tileW + (items.length - 1) * gap;
  const startX = (760 - totalW) / 2;
  const slotX = (i) => startX + i * (tileW + gap);

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Sequential scanner">
      ${stageBadgeMarkup(`Scan left-to-right for "${target}"`, 380, 28, "blue")}
      <line class="st-floor" x1="80" y1="226" x2="680" y2="226" />

      <g transform="translate(380 80)">
        <rect class="st-sticker" x="-72" y="-13" width="144" height="26" rx="9" />
        <text class="st-sticker-mini" x="0" y="5" text-anchor="middle">TARGET: ${escapeHTML(target.slice(0, 10))}</text>
      </g>

      ${items
        .map((val, idx) => {
          const x = slotX(idx);
          return `
            <g transform="translate(${x.toFixed(1)} 114)">
              <rect data-st="stile-${idx}" class="st-tile" x="0" y="0" width="${tileW}" height="78" rx="16" />
              <text class="st-tile-char" style="font-size:${String(val).length > 4 ? 17 : 22}px" x="${tileW / 2}" y="47" text-anchor="middle">${escapeHTML(String(val).slice(0, 6))}</text>
              <text class="st-tile-idx" x="${tileW / 2}" y="96" text-anchor="middle">${idx}</text>
            </g>`;
        })
        .join("")}

      <rect data-st="reticle" class="st-scan-reticle" x="${(startX - 5).toFixed(1)}" y="109" width="${tileW + 10}" height="88" rx="18" />
      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const scanU = seg(t, 0.10, 0.78);
    const floatIdx = scanU * stopIdx;
    const curIdx = Math.min(stopIdx, Math.round(floatIdx));
    const rx = slotX(0) - 5 + floatIdx * (tileW + gap);
    const matched = matchIndex >= 0 && curIdx === matchIndex && t >= 0.10 + (matchIndex / Math.max(1, stopIdx)) * 0.65;

    d.setAttr("reticle", "x", rx.toFixed(1));
    d.setAttr("reticle", "class", `st-scan-reticle${matched ? " is-hit" : ""}`);

    items.forEach((_, idx) => {
      const lit = idx === curIdx && t >= 0.08;
      d.setAttr(`stile-${idx}`, "class", `st-tile${lit ? " is-hot" : ""}`);
    });

    const banner = matched
      ? `Match at index ${matchIndex}! Stops scanning right away`
      : t >= 0.80 && matchIndex < 0
        ? `Checked all ${items.length} slots — "${target}" not found`
        : `Checking index ${curIdx}: ${items[curIdx]} == ${target}?`;
    d.setBadge(banner, matched ? "mint" : "blue");
    d.setCode(seg(t, 0.74, 0.94));
  }

  return { html, update };
}

/* =========================================================================
   19. STORY-WEAVE (f-strings & template placeholders filled cleanly)
   ========================================================================= */
function buildWeave(visual) {
  const slots = Array.isArray(visual.slots) && visual.slots.length
    ? visual.slots.slice(0, 2)
    : [{ key: "name", val: "Ada" }, { key: "xp", val: "42" }];
  const prefix = String(visual.prefix ?? "Hi ");
  const mid = String(visual.mid ?? ", xp: ");
  const code = String(visual.code || `f"${prefix}{${slots[0]?.key || "x"}}${slots[1] ? `${mid}{${slots[1].key}}` : ""}"`);

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="String formatting weave">
      ${stageBadgeMarkup("Slots pull variable values straight into the string", 380, 28, "blue")}

      ${slots
        .map((s, idx) => {
          const sx = slots.length === 1 ? 380 : idx === 0 ? 250 : 510;
          return `
            <g transform="translate(${sx} 76)">
              <rect class="st-sticker" x="-72" y="-14" width="144" height="28" rx="9" />
              <text class="st-sticker-mini" x="0" y="5" text-anchor="middle">${escapeHTML(s.key)} = ${escapeHTML(String(s.val))}</text>
            </g>
            <g data-st="bead-${idx}" opacity="0" transform="translate(${sx} 76)">
              <rect class="st-token st-token-amber" x="-42" y="-16" width="84" height="32" rx="11" />
              <text class="st-sticker-mini" x="0" y="5" text-anchor="middle">${escapeHTML(String(s.val).slice(0, 10))}</text>
            </g>`;
        })
        .join("")}

      <rect class="st-paper-card" x="78" y="138" width="604" height="84" rx="18" />
      <text class="st-card-text" x="150" y="186" text-anchor="middle">${escapeHTML(prefix)}</text>
      <rect data-st="sock-0" class="st-weave-slot" x="206" y="160" width="112" height="40" rx="12" />
      <text data-st="sock-txt-0" class="st-chip-text" x="262" y="185" text-anchor="middle">{${escapeHTML(slots[0].key)}}</text>

      ${
        slots[1]
          ? `<text class="st-card-text" x="392" y="186" text-anchor="middle">${escapeHTML(mid)}</text>
             <rect data-st="sock-1" class="st-weave-slot" x="466" y="160" width="112" height="40" rx="12" />
             <text data-st="sock-txt-1" class="st-chip-text" x="522" y="185" text-anchor="middle">{${escapeHTML(slots[1].key)}}</text>`
          : ""
      }

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    let filledCount = 0;
    slots.forEach((s, idx) => {
      const startX = slots.length === 1 ? 380 : idx === 0 ? 250 : 510;
      const targetX = idx === 0 ? 262 : 522;
      const u = cubicInOut(seg(t, 0.14 + idx * 0.24, 0.44 + idx * 0.24));
      const x = lerp(startX, targetX, u);
      const y = lerp(76, 180, u);
      const landed = t >= 0.42 + idx * 0.24;
      const op = t >= 0.14 + idx * 0.24 && !landed ? 1 : 0;
      if (landed) filledCount += 1;

      d.setAttr(`bead-${idx}`, "opacity", op.toFixed(2));
      d.setAttr(`bead-${idx}`, "transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      d.setAttr(`sock-${idx}`, "class", `st-weave-slot${landed ? " is-filled" : ""}`);
      d.setText(`sock-txt-${idx}`, landed ? String(s.val) : `{${s.key}}`);
    });

    const banner =
      filledCount === slots.length
        ? `Formatted string ready with all values woven in!`
        : `Drop each variable value into its matching { } slot`;
    d.setBadge(banner, filledCount === slots.length ? "mint" : "blue");
    d.setCode(seg(t, 0.72, 0.94));
  }

  return { html, update };
}

/* =========================================================================
   20. STORY-TOWER (Call stack push & LIFO unwind with return values)
   ========================================================================= */
function buildTower(visual) {
  const frames = Array.isArray(visual.frames) && visual.frames.length ? visual.frames.slice(0, 3) : ["f(3)", "f(2)", "f(1)"];
  const returns = Array.isArray(visual.returns) && visual.returns.length ? visual.returns.slice(0, 3) : ["1", "2", "6"];
  const code = String(visual.code || "def fact(n): return 1 if n == 1 else n * fact(n - 1)");

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Call stack tower">
      ${stageBadgeMarkup("Each call pushes a new frame onto the stack", 380, 28, "warm")}
      <line class="st-floor" x1="150" y1="240" x2="610" y2="240" />
      <text class="st-note-kicker" x="285" y="254" text-anchor="middle">CALL STACK (LIFO)</text>

      ${frames
        .map((label, idx) => {
          const y = 192 - idx * 48;
          return `
            <g data-st="frame-${idx}" opacity="0" transform="translate(175 ${y})">
              <rect data-st="fbox-${idx}" class="st-tower-block" x="0" y="0" width="220" height="40" rx="12" />
              <text class="st-card-text" style="font-size:16px" x="110" y="25" text-anchor="middle">${escapeHTML(String(label))}</text>
            </g>
            <g data-st="ret-${idx}" opacity="0" transform="translate(430 ${y + 20})">
              <rect class="st-token st-token-mint" x="0" y="-15" width="128" height="30" rx="11" />
              <text class="st-sticker-mini" x="64" y="5" text-anchor="middle">returns ${escapeHTML(String(returns[frames.length - 1 - idx] ?? "ok"))}</text>
            </g>`;
        })
        .join("")}

      ${codePillMarkup(code.split("\n")[0])}
    </svg>`;

  function update(d, t) {
    const n = frames.length;
    const baseHit = t >= 0.46;
    const unwind = seg(t, 0.52, 0.90);

    for (let i = 0; i < n; i += 1) {
      const pushU = smoothstep(seg(t, 0.06 + i * 0.13, 0.22 + i * 0.13));
      const popIdx = n - 1 - i;
      const popThresh = 0.54 + popIdx * 0.12;
      const popped = t >= popThresh;
      const y = 192 - i * 48;
      const dy = lerp(-24, 0, pushU) - (popped ? 10 * smoothstep(seg(t, popThresh, popThresh + 0.08)) : 0);
      const op = popped ? Math.max(0.22, 1 - smoothstep(seg(t, popThresh, popThresh + 0.10)) * 0.78) : pushU;

      d.setAttr(`frame-${i}`, "opacity", op.toFixed(3));
      d.setAttr(`frame-${i}`, "transform", `translate(175 ${(y + dy).toFixed(1)})`);
      d.setAttr(`fbox-${i}`, "class", `st-tower-block${popped ? " is-pop" : i === n - 1 && baseHit ? " is-base" : ""}`);
      d.setAttr(`ret-${i}`, "opacity", popped ? "1" : "0");
    }

    const banner = unwind > 0.05
      ? "Top frame finishes first -> hands answer down stack"
      : baseHit
        ? `Base case ${frames[n - 1]} reached at top of stack!`
        : "Each call pushes a new frame onto the stack";
    d.setBadge(banner, unwind > 0.7 ? "mint" : "warm");
    d.setCode(seg(t, 0.76, 0.95));
  }

  return { html, update };
}

export const STORY_BUILDERS = {
  "story-carton": buildCarton,
  "story-screen": buildScreenRunner,
  "story-gate": buildGate,
  "story-conveyor": buildConveyor,
  "story-loop": (v) =>
    buildConveyor({
      items: v.items || [1, 2, 3],
      keepAll: true,
      rule: v.body || "step",
      basketLabel: v.varName || "out",
      code: v.code,
    }),
  "story-lockers": buildLockers,
  "story-index": (v) =>
    buildLockers({
      mode: "index",
      raw: v.text || "PYTHON",
      code: v.code,
    }),
  "story-locker": buildLockerBoard,
  "story-compare": buildComparePanel,
  "story-drawers": buildDrawers,
  "story-machine": buildMachine,
  "story-filter": buildFilter,
  "story-dolls": buildDolls,
  "story-venn": buildVenn,
  "story-net": buildNet,
  "story-blueprint": buildBlueprint,
  "story-inherit": buildInheritance,
  "story-scale": buildScale,
  "story-funnel": buildFunnel,
  "story-scanner": buildScanner,
  "story-weave": buildWeave,
  "story-tower": buildTower,
};

export function getStoryBuilderNames() {
  return Object.keys(STORY_BUILDERS);
}

export function isStoryVisual(visual) {
  return Boolean(visual?.type && STORY_BUILDERS[visual.type]);
}

/**
 * Mounts a persistent SVG illustration into host once and returns a 60fps+ setProgress(t) handle.
 */
export function mountStoryScene(host, visual) {
  const build = STORY_BUILDERS[visual?.type];
  if (!host || !build) return null;
  const { html, update } = build(visual || {});
  host.innerHTML = html;
  const svg = host.querySelector("svg");
  if (!svg) return null;
  const driver = createDomDriver(svg);
  update(driver, 0);
  return {
    setProgress(t) {
      update(driver, clamp01(t));
    },
    destroy() {
      /* nodes belong to host */
    },
  };
}

let scratchHost = null;
export function renderStoryFrame(visual, t = 0) {
  if (!isStoryVisual(visual)) return "";
  if (typeof document === "undefined") return "";
  if (!scratchHost) scratchHost = document.createElement("div");
  const ctrl = mountStoryScene(scratchHost, visual);
  if (!ctrl) return "";
  ctrl.setProgress(t);
  return scratchHost.innerHTML;
}
