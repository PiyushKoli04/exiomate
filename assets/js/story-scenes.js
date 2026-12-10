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
  const text = String(codeLine || "");
  if (!text) return "";
  const labelW = 86;
  const codeW = Math.ceil(text.length * 9.0 + 44);
  const width = Math.min(720, Math.max(360, labelW + codeW));
  const pillX = 380 - width / 2;
  const labelX = pillX + 46;
  const textX = pillX + labelW + (width - labelW) / 2;
  return `
    <g data-st="code-g" opacity="0" transform="translate(0 12)">
      <rect class="st-code-pill" x="${pillX.toFixed(1)}" y="264" width="${width}" height="38" rx="19" />
      <text class="st-code-label" x="${labelX.toFixed(1)}" y="287" text-anchor="middle">PYTHON</text>
      <text class="st-code-text" x="${textX.toFixed(1)}" y="288" text-anchor="middle">${escapeHTML(text)}</text>
    </g>`;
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
  const label = String(visual.varName || visual.label || "score");
  const v1 = String(visual.firstValue ?? visual.from ?? "10");
  const delta = String(visual.deltaLabel ?? (visual.from !== undefined ? "->" : "+ 5"));
  const v2 = String(visual.secondValue ?? visual.to ?? "15");
  const code = String(visual.code || `${label} = ${label} + 5`);
  const boxX = 285;
  const boxY = 128;
  const boxW = 190;
  const boxH = 114;
  const stickerW = Math.min(220, Math.max(128, label.length * 10.5 + 30));
  const v1W = Math.min(210, Math.max(88, v1.length * 9.5 + 26));
  const v2W = Math.min(210, Math.max(92, v2.length * 9.5 + 26));
  const deltaW = Math.min(130, Math.max(76, delta.length * 10 + 26));

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Think of a variable as a labelled carton">
      ${stageBadgeMarkup("Think of a variable as a labelled carton", 380, 28, "warm")}
      <line class="st-floor" x1="115" y1="248" x2="645" y2="248" />
      <ellipse class="st-shadow" cx="380" cy="248" rx="135" ry="11" />

      <g data-st="carton-body">
        <rect class="st-carton-back" x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="18" />

        <g data-st="v1-g" opacity="0" transform="translate(380 48)">
          <rect class="st-token st-token-amber" x="${(-v1W / 2).toFixed(1)}" y="-26" width="${v1W}" height="52" rx="14" />
          <text class="st-token-text" x="0" y="7" text-anchor="middle">${escapeHTML(v1.slice(0, 20))}</text>
        </g>

        <g data-st="delta-g" opacity="0" transform="translate(580 102)">
          <rect class="st-delta-pill" x="${(-deltaW / 2).toFixed(1)}" y="-20" width="${deltaW}" height="40" rx="20" />
          <text class="st-delta-text" x="0" y="6" text-anchor="middle">${escapeHTML(delta.slice(0, 12))}</text>
        </g>

        <g data-st="v2-g" opacity="0" transform="translate(380 42)">
          <rect class="st-token st-token-mint" x="${(-v2W / 2).toFixed(1)}" y="-27" width="${v2W}" height="54" rx="14" />
          <text class="st-token-text" x="0" y="7" text-anchor="middle">${escapeHTML(v2.slice(0, 20))}</text>
        </g>

        <path class="st-carton-flap" data-st="flap-l" d="M${boxX} ${boxY + 12} L${boxX - 38} ${boxY} L${boxX + 46} ${boxY} L${boxX + 76} ${boxY + 6} Z" />
        <path class="st-carton-flap" data-st="flap-r" d="M${boxX + boxW} ${boxY + 12} L${boxX + boxW + 38} ${boxY} L${boxX + boxW - 46} ${boxY} L${boxX + boxW - 76} ${boxY + 6} Z" />
        <rect class="st-carton-front" x="${boxX}" y="${boxY + 46}" width="${boxW}" height="${boxH - 46}" rx="16" />
        <line class="st-carton-seam" x1="${boxX + 12}" y1="${boxY + 56}" x2="${boxX + boxW - 12}" y2="${boxY + 56}" />

        <g data-st="tag-g" transform="translate(380 206) scale(0.01)">
          <rect class="st-sticker" x="${(-stickerW / 2).toFixed(1)}" y="-21" width="${stickerW}" height="42" rx="10" />
          <text class="st-sticker-name" x="0" y="6" text-anchor="middle">${escapeHTML(label)}</text>
        </g>
      </g>

      <g transform="translate(555 186)">
        <rect class="st-note-card" x="-45" y="-28" width="90" height="56" rx="14" />
        <text class="st-note-kicker" x="0" y="-6" text-anchor="middle">INSIDE</text>
        <text class="st-note-val" data-st="inside-val" x="0" y="16" text-anchor="middle">empty</text>
      </g>

      <g data-st="sparks" opacity="0">
        <circle class="st-spark-dot" cx="255" cy="112" r="5" />
        <circle class="st-spark-dot" cx="508" cy="108" r="6" />
        <circle class="st-spark-dot" cx="496" cy="142" r="4" />
      </g>

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const flapOpen = easeOut(seg(t, 0.02, 0.16));
    const tagScale = Math.max(0.01, easeBack(seg(t, 0.16, 0.34)));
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

    const flapY = lerp(0, 38, flapOpen);
    d.setAttr("flap-l", "d", `M${boxX} ${boxY + 12} L${boxX - 38} ${(boxY - flapY).toFixed(2)} L${boxX + 46} ${(boxY - flapY).toFixed(2)} L${boxX + 76} ${boxY + 6} Z`);
    d.setAttr("flap-r", "d", `M${boxX + boxW} ${boxY + 12} L${boxX + boxW + 38} ${(boxY - flapY).toFixed(2)} L${boxX + boxW - 46} ${(boxY - flapY).toFixed(2)} L${boxX + boxW - 76} ${boxY + 6} Z`);
    d.setAttr("tag-g", "transform", `translate(380 206) scale(${tagScale.toFixed(3)})`);

    d.setAttr("v1-g", "opacity", v1Op.toFixed(3));
    d.setAttr("v1-g", "transform", `translate(380 ${v1Y.toFixed(2)})`);
    d.setAttr("delta-g", "opacity", deltaOp.toFixed(3));
    d.setAttr("delta-g", "transform", `translate(${deltaX.toFixed(2)} 102)`);
    d.setAttr("v2-g", "opacity", smoothstep(seg(t, 0.73, 0.80)).toFixed(3));
    d.setAttr("v2-g", "transform", `translate(380 ${v2Y.toFixed(2)})`);

    const sparkU = Math.max(arc(seg(t, 0.51, 0.61), 1), arc(seg(t, 0.85, 0.96), 1));
    d.setAttr("sparks", "opacity", (sparkU * 0.9).toFixed(3));

    const currentShown = drop2 > 0.55 ? v2 : drop1 > 0.65 && liftOut < 0.5 ? v1 : "empty";
    d.setText("inside-val", currentShown);

    const banner =
      liftOut > 0.1 && drop2 < 0.75
        ? `Empty out ${v1}, add ${delta}, refill with ${v2}`
        : drop2 >= 0.75
          ? `Same carton — new value inside: ${v2}`
          : drop1 > 0.25
            ? `Drop ${v1} into the "${label}" carton`
            : `Think of a variable as a labelled carton`;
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
  const code = String(visual.code || 'if score >= 80: result = "Pass"');

  const cardW = Math.min(180, Math.max(148, Math.max(yesLabel.length, noLabel.length) * 10 + 36));
  const cardX = 716 - cardW;
  const cardCx = cardX + cardW / 2;
  const roadEndX = cardX + 20;
  const stopX = cardX - 52;
  const archW = Math.min(184, Math.max(150, rule.length * 9.5 + 40));
  const archX = 338 - archW / 2;
  const hubX = 338;
  const stickerW = Math.max(52, item.length * 9.5 + 24);
  const destY = passBranch ? 119 : 217;

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Ticket approaches sorting gate">
      ${stageBadgeMarkup(`Ticket "${item}" approaches the gate`, 380, 28, "blue")}

      <path class="st-road" d="M62 174 L300 174 C376 174 404 119 472 119 L${roadEndX} 119" />
      <path class="st-road" d="M300 174 C376 174 404 217 472 217 L${roadEndX} 217" />

      <g data-st="pass-card-g">
        <rect data-st="pass-card" class="st-branch-card" x="${cardX}" y="88" width="${cardW}" height="62" rx="18" />
        <text class="st-branch-label" x="${cardCx}" y="112" text-anchor="middle">IF TRUE</text>
        <text class="st-branch-title" x="${cardCx}" y="135" text-anchor="middle">${escapeHTML(yesLabel)}</text>
      </g>

      <g data-st="else-card-g">
        <rect data-st="else-card" class="st-branch-card" x="${cardX}" y="186" width="${cardW}" height="62" rx="18" />
        <text class="st-branch-label" x="${cardCx}" y="210" text-anchor="middle">ELSE</text>
        <text class="st-branch-title" x="${cardCx}" y="233" text-anchor="middle">${escapeHTML(noLabel)}</text>
      </g>

      <rect class="st-gate-arch" x="${archX.toFixed(1)}" y="70" width="${archW}" height="58" rx="16" />
      <text class="st-gate-rule" x="${hubX}" y="96" text-anchor="middle">${escapeHTML(rule)}</text>
      <text data-st="gate-status" class="st-gate-status" x="${hubX}" y="117" text-anchor="middle">checking...</text>

      <rect data-st="scan" class="st-scan-beam" x="${(archX + 12).toFixed(1)}" y="128" width="14" height="90" rx="7" opacity="0" />

      <line data-st="arm" class="st-arm" x1="${hubX}" y1="174" x2="${hubX}" y2="128" />
      <circle class="st-arm-hub" cx="${hubX}" cy="174" r="9" />

      <g data-st="walker" transform="translate(82 174)">
        <ellipse data-st="walker-shadow" class="st-character-shadow" cx="0" cy="24" rx="20" ry="6" />
        <circle class="st-character" cx="0" cy="-2" r="24" />
        <circle fill="#232129" cx="-7" cy="-6" r="2.6" />
        <circle fill="#232129" cx="7" cy="-6" r="2.6" />
        <path fill="none" stroke="#232129" stroke-width="2.4" stroke-linecap="round" d="M-7 4 Q0 10 7 4" />
        <rect class="st-sticker" x="${(-stickerW / 2).toFixed(1)}" y="-44" width="${stickerW}" height="24" rx="8" />
        <text class="st-sticker-mini" x="0" y="-28" text-anchor="middle">${escapeHTML(item)}</text>
      </g>

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const approach = cubicInOut(seg(t, 0.02, 0.34));
    const scanU = seg(t, 0.30, 0.50);
    const branchP = cubicInOut(seg(t, 0.50, 0.82));
    const codeU = seg(t, 0.78, 0.94);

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

    const verified = t >= 0.43;
    const gateTilt = verified ? easeBack(seg(t, 0.43, 0.62)) * (passBranch ? -42 : 42) : 0;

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
  const acceptedFlags = items.map((val) =>
    visual.keepAll ? true : typeof visual.keepRule === "function" ? visual.keepRule(val) : Number(val) > 0
  );

  const hoopW = Math.max(120, rule.length * 9.5 + 32);
  const bStickerW = Math.max(96, basketLabel.length * 9 + 24);
  const perItemWindow = 0.72 / Math.max(1, items.length);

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

      <rect class="st-skip-tray" x="315" y="218" width="90" height="32" rx="10" />
      <text class="st-skip-label" x="360" y="238" text-anchor="middle">SKIPPED</text>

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
    const beltShift = (t * 420) % 28;
    d.setAttr("belt-tread", "stroke-dashoffset", (-beltShift).toFixed(2));

    let total = startTotal;
    let activeDesc = `${basketLabel} basket starts at ${startTotal}`;
    let basketBounce = 0;

    let advancedSlots = 0;
    for (let j = 0; j < items.length; j += 1) {
      const jMid = 0.06 + j * perItemWindow + perItemWindow * 0.50;
      const jEnd = 0.06 + (j + 1) * perItemWindow;
      advancedSlots += cubicInOut(seg(t, jMid, jEnd));
    }

    items.forEach((val, idx) => {
      const iStart = 0.06 + idx * perItemWindow;
      const iMid = iStart + perItemWindow * 0.50;
      const iEnd = iStart + perItemWindow;
      const keep = acceptedFlags[idx];
      if (t >= iEnd - 0.02 && keep) total += Number(val);

      let x = 245;
      let y = 148;
      let op = 1;
      let scale = 1;

      if (t < iStart) {
        const queueOffset = Math.max(0, idx - advancedSlots);
        x = 245 - queueOffset * 68;
        y = 148;
      } else if (t < iMid) {
        const u = cubicInOut(seg(t, iStart, iMid));
        x = lerp(245, 340, u);
        y = 148;
        activeDesc = `Checking ${val} against ${rule}`;
      } else if (t < iEnd) {
        const u = seg(t, iMid, iEnd);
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
      } else {
        op = keep ? 0 : 0.32;
        x = 360;
        y = 232;
        scale = keep ? 0.7 : 0.85;
      }

      const toneClass = t >= iMid ? (keep ? "st-token-mint" : "st-token-muted") : "st-token-amber";
      d.setAttr(`crate-rect-${idx}`, "class", `st-token ${toneClass}`);
      d.setAttr(`crate-${idx}`, "opacity", op.toFixed(3));
      d.setAttr(`crate-${idx}`, "transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(3)})`);
    });

    if (t >= 0.80) activeDesc = `Finished loop — ${basketLabel} holds ${total}`;
    d.setText("basket-count", String(total));
    d.setAttr(
      "basket-g",
      "transform",
      basketBounce > 0.001
        ? `translate(565 180) scale(${(1 + basketBounce).toFixed(4)} ${(1 - basketBounce * 0.7).toFixed(4)})`
        : "translate(565 180)"
    );
    d.setBadge(activeDesc, t >= 0.80 ? "mint" : "warm");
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
  const clean = raw.trim().toLowerCase();
  const code = String(visual.code || (mode === "clean" ? 'clean = raw.strip().lower()' : mode === "palindrome" ? "while left < right:" : "first = word[0]"));

  if (mode === "clean") {
    const html = `
      <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Clean text input">
        ${stageBadgeMarkup(`Raw input arrives messy: "${raw}"`, 380, 28, "blue")}
        <g data-st="paper-g" transform="translate(380 155)">
          <rect class="st-paper-card" x="-200" y="-53" width="400" height="106" rx="22" />
          <text data-st="word" class="st-big-word" x="0" y="12" text-anchor="middle">${escapeHTML(`"${raw}"`)}</text>
        </g>
        <g data-st="broom" opacity="0" transform="translate(120 95)">
          <rect class="st-token st-token-amber" x="-26" y="-14" width="52" height="28" rx="9" />
          <text class="st-sticker-mini" x="0" y="5" text-anchor="middle">strip</text>
        </g>
        ${codePillMarkup(code)}
      </svg>`;

    function update(d, t) {
      const broomU = cubicInOut(seg(t, 0.14, 0.50));
      const lowerU = smoothstep(seg(t, 0.52, 0.78));
      const display = lowerU > 0.45 ? clean : broomU > 0.65 ? raw.trim() : raw;
      const banner = lowerU > 0.45 ? `Lowercase everything -> "${clean}"` : broomU > 0.18 ? "Sweep outer spaces away first" : `Raw input arrives messy: "${raw}"`;
      const broomX = lerp(120, 635, broomU);
      const broomOp = broomU > 0.02 && broomU < 0.96 ? Math.sin(broomU * Math.PI) : 0;
      const pop = 1 + arc(seg(t, 0.48, 0.74), 0.04);

      d.setAttr("broom", "opacity", broomOp.toFixed(3));
      d.setAttr("broom", "transform", `translate(${broomX.toFixed(2)} 95)`);
      d.setAttr("paper-g", "transform", `translate(380 155) scale(${pop.toFixed(4)})`);
      d.setText("word", `"${display}"`);
      d.setBadge(banner, lowerU > 0.45 ? "mint" : "blue");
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
    const html = `
      <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Ordered list append">
        ${stageBadgeMarkup("Calling append attaches a new car cleanly at the back", 380, 28, "blue")}
        <line class="st-floor" x1="80" y1="214" x2="680" y2="214" />
        ${[4, 7]
          .map((val, idx) => {
            const x = 196 + idx * 124;
            return `<g transform="translate(${x} 130)">
              <rect class="st-tile" x="0" y="0" width="96" height="68" rx="16" />
              <text class="st-tile-char" x="48" y="42" text-anchor="middle">${val}</text>
              <circle class="st-roller" cx="24" cy="76" r="8" />
              <circle class="st-roller" cx="72" cy="76" r="8" />
            </g>`;
          })
          .join("")}
        <line class="st-arm" x1="292" y1="164" x2="320" y2="164" />
        <line data-st="hitch" class="st-arm" x1="416" y1="164" x2="416" y2="164" />
        <g data-st="new-car" transform="translate(610 130)">
          <rect class="st-tile is-hot" x="0" y="0" width="96" height="68" rx="16" />
          <text class="st-tile-char" x="48" y="42" text-anchor="middle">9</text>
          <circle class="st-roller" cx="24" cy="76" r="8" />
          <circle class="st-roller" cx="72" cy="76" r="8" />
        </g>
        ${codePillMarkup(code)}
      </svg>`;

    function update(d, t) {
      const rollU = cubicInOut(seg(t, 0.22, 0.70));
      const carX = lerp(610, 444, rollU);
      const hitchEnd = lerp(416, 444, smoothstep(seg(t, 0.56, 0.72)));
      const hitched = rollU > 0.92;
      d.setAttr("new-car", "transform", `translate(${carX.toFixed(2)} 130)`);
      d.setAttr("hitch", "x2", hitchEnd.toFixed(2));
      d.setBadge(hitched ? "Order kept: [4, 7, 9]" : "Calling append attaches a new car cleanly at the back", hitched ? "mint" : "blue");
      d.setCode(seg(t, 0.78, 0.94));
    }

    return { html, update };
  }

  const words = Array.isArray(visual.words) ? visual.words : ["a", "b", "a"];
  const uniqueKeys = [...new Set(words)].slice(0, 4);
  const drawerStart = (760 - (uniqueKeys.length * 124 + (uniqueKeys.length - 1) * 26)) / 2;
  const perWord = 0.68 / Math.max(1, words.length);

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Dictionary drawers">
      ${stageBadgeMarkup("Dictionaries store named drawers for instant lookup", 380, 28, "warm")}
      ${uniqueKeys
        .map((key, idx) => {
          const x = drawerStart + idx * 150;
          return `
            <g data-st="drawer-${idx}" transform="translate(${x.toFixed(1)} 106)">
              <rect data-st="drawer-rect-${idx}" class="st-carton-front" x="0" y="0" width="124" height="114" rx="18" />
              <rect class="st-sticker" x="22" y="-14" width="80" height="28" rx="9" />
              <text class="st-sticker-name" x="62" y="5" text-anchor="middle">${escapeHTML(`"${key}"`)}</text>
              <text data-st="drawer-cnt-${idx}" class="st-basket-count" x="62" y="72" text-anchor="middle">0</text>
              <text class="st-note-kicker" x="62" y="96" text-anchor="middle">COUNT</text>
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

    d.setBadge(activeKey ? `Drop "${activeKey}" straight into its named drawer` : "Dictionaries store named drawers for instant lookup", activeKey ? "warm" : "mint");
    d.setCode(seg(t, 0.78, 0.94));
  }

  return { html, update };
}

/* =========================================================================
   6. STORY-MACHINE (Functions — smooth 60fps gear & parcel return)
   ========================================================================= */
function buildMachine(visual) {
  const inputVal = String(visual.inputVal || "20");
  const ruleText = String(visual.ruleText || "+ 5");
  const outputVal = String(visual.outputVal || "25");
  const fnName = String(visual.fnName || "add_tax");
  const code = String(visual.code || "def add_tax(price): return price + 5");
  const fnStickW = Math.min(216, Math.max(150, (fnName.length + 2) * 10.5 + 28));

  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Function machine">
      ${stageBadgeMarkup(`Drop input "${inputVal}" into ${fnName}()`, 380, 28, "blue")}
      <line class="st-floor" x1="90" y1="240" x2="670" y2="240" />

      <g data-st="coin" opacity="1" transform="translate(110 118)">
        <rect class="st-token st-token-amber" x="${(-Math.min(168, Math.max(76, inputVal.length * 9 + 24)) / 2).toFixed(1)}" y="-26" width="${Math.min(168, Math.max(76, inputVal.length * 9 + 24))}" height="52" rx="26" />
        <text class="st-token-text" x="0" y="6" text-anchor="middle">${escapeHTML(inputVal.slice(0, 16))}</text>
      </g>

      <rect class="st-machine-body" x="260" y="66" width="240" height="172" rx="26" />
      <rect class="st-sticker" x="${(380 - fnStickW / 2).toFixed(1)}" y="78" width="${fnStickW}" height="28" rx="9" />
      <text class="st-sticker-name" x="380" y="97" text-anchor="middle">${escapeHTML(fnName)}()</text>

      <rect class="st-machine-glass" x="292" y="118" width="176" height="72" rx="14" />
      <g data-st="gear" transform="translate(335 154) rotate(0)">
        <circle class="st-gear" cx="0" cy="0" r="18" stroke-dasharray="6 5" />
      </g>
      <text class="st-machine-formula" x="404" y="161" text-anchor="middle">${escapeHTML(ruleText.slice(0, 16))}</text>
      <rect class="st-machine-chute" x="322" y="202" width="116" height="22" rx="8" />

      <g data-st="out-parcel" opacity="0" transform="translate(470 176) scale(0.4)">
        <rect class="st-token st-token-mint" x="${(-Math.min(176, Math.max(84, outputVal.length * 9 + 26)) / 2).toFixed(1)}" y="-26" width="${Math.min(176, Math.max(84, outputVal.length * 9 + 26))}" height="52" rx="14" />
        <text class="st-token-text" x="0" y="7" text-anchor="middle">${escapeHTML(outputVal.slice(0, 17))}</text>
        <text class="st-note-kicker" x="0" y="-34" text-anchor="middle">RETURN</text>
      </g>

      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const coinIn = cubicInOut(seg(t, 0.04, 0.34));
    const spin = seg(t, 0.32, 0.64);
    const outU = seg(t, 0.58, 0.84);
    const outEase = easeBack(outU);

    const coinX = lerp(110, 260, coinIn);
    const coinY = lerp(118, 128, coinIn) - arc(coinIn, 26);
    const coinOp = coinIn < 0.95 ? 1 - smoothstep(seg(t, 0.28, 0.35)) : 0;
    const coinScale = lerp(1, 0.65, smoothstep(seg(t, 0.26, 0.35)));
    d.setAttr("coin", "opacity", coinOp.toFixed(3));
    d.setAttr("coin", "transform", `translate(${coinX.toFixed(2)} ${coinY.toFixed(2)}) scale(${coinScale.toFixed(3)})`);

    const gearRot = easeOut(spin) * 540;
    d.setAttr("gear", "transform", `translate(335 154) rotate(${gearRot.toFixed(1)})`);

    const outX = lerp(470, 625, outEase);
    const outY = lerp(176, 152, outEase);
    const outScale = outU > 0.02 ? Math.max(0.3, outEase) : 0.3;
    const outOp = outU > 0.02 ? Math.min(1, outU * 3) : 0;
    d.setAttr("out-parcel", "opacity", outOp.toFixed(3));
    d.setAttr("out-parcel", "transform", `translate(${outX.toFixed(2)} ${outY.toFixed(2)}) scale(${outScale.toFixed(3)})`);

    const banner = outU > 0.45 ? `Function hands back "${outputVal}" via return` : spin > 0.08 ? `Machine computes ${inputVal} ${ruleText}` : `Drop input "${inputVal}" into ${fnName}()`;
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
    const slips = ["# comment", "mode=fast", "broken"];
    const html = `
      <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Line parser">
        ${stageBadgeMarkup("Incoming config slips", 380, 28, "warm")}
        <g data-st="slip-g" transform="translate(0 0)">
          <rect class="st-paper-card" x="115" y="106" width="215" height="92" rx="18" />
          <text class="st-note-kicker" x="222" y="128" text-anchor="middle">INCOMING LINE</text>
          <text data-st="slip-txt" class="st-token-text" x="222" y="164" text-anchor="middle"># comment</text>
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
  const html = `
    <svg class="st-svg" viewBox="0 0 760 315" role="img" aria-label="Filter and transform list">
      ${stageBadgeMarkup("Filter odd numbers out, transform evens into the new tray", 380, 28, "blue")}
      <rect class="st-paper-card" x="78" y="98" width="210" height="114" rx="18" />
      <text class="st-note-kicker" x="183" y="120" text-anchor="middle">INPUT LIST</text>
      <text class="st-token-text" x="183" y="164" text-anchor="middle">${escapeHTML(JSON.stringify(inputs))}</text>

      <g data-st="sieve-g">
        <rect class="st-gate-arch" x="315" y="114" width="130" height="82" rx="18" />
        <text class="st-gate-rule" x="380" y="148" text-anchor="middle">even?</text>
        <text class="st-gate-status is-yes" x="380" y="172" text-anchor="middle">-> x * x</text>
      </g>

      <rect class="st-carton-front is-hot-drawer" x="472" y="98" width="210" height="114" rx="18" />
      <text class="st-note-kicker" x="577" y="120" text-anchor="middle">NEW TRAY</text>
      <text data-st="tray-txt" class="st-token-text" x="577" y="164" text-anchor="middle">[]</text>
      ${codePillMarkup(code)}
    </svg>`;

  function update(d, t) {
    const progress = seg(t, 0.10, 0.78);
    const shownCount = Math.min(inputs.length, Math.floor(progress * inputs.length) + 1);
    const produced = inputs.slice(0, shownCount).filter((n) => n % 2 === 0).map((n) => n * n);
    const pulse = Math.sin(progress * inputs.length * Math.PI * 2) * 0.025;
    d.setAttr("sieve-g", "transform", `translate(380 155) scale(${(1 + pulse).toFixed(4)}) translate(-380 -155)`);
    d.setText("tray-txt", JSON.stringify(produced));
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
  const cells = Array.isArray(visual.cells) && visual.cells.length
    ? visual.cells.slice(0, 4)
    : [{ key: "0", val: "A" }, { key: "1", val: "B" }];
  const code = String(visual.code || "");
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
            <rect class="st-paper-card" data-st="box-${idx}" x="0" y="0" width="${cardW}" height="106" rx="18" />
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

const STORY_BUILDERS = {
  "story-carton": buildCarton,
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
};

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
