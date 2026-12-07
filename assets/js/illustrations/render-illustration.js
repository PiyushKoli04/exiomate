import { getIllustration } from "../../../data/illustrations/index.js";
import { escapeHTML } from "../utils.js";

const TEMPLATE_RENDERERS = {
  container: renderContainer,
  "address-arrow": renderAddressArrow,
  "row-of-lockers": renderRowOfLockers,
  "tray-stack": renderTrayStack,
  "vending-machine": renderVendingMachine,
};

function list(value) {
  return Array.isArray(value) ? value : [];
}

function clampText(value, maxLength = 18) {
  const text = String(value ?? "");
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1))}…`;
}

function labelText(panel, index, fallback = "", maxLength = 16) {
  return clampText(list(panel.labels)[index] ?? fallback, maxLength);
}

function valueText(panel, index, fallback = "", maxLength = 16) {
  return clampText(list(panel.values)[index] ?? fallback, maxLength);
}

function escapeText(value) {
  return escapeHTML(value);
}

function isHighlighted(panel, value, index) {
  if (panel.highlight === undefined || panel.highlight === null || panel.highlight === "") return false;
  const wanted = String(panel.highlight);
  return wanted === String(value) || wanted === String(index);
}

function art(caption, content) {
  return `
    <div class="storybook-art" role="img" aria-label="${escapeHTML(caption)}">
      <svg viewBox="0 0 680 300" role="presentation" focusable="false" aria-hidden="true">${content}</svg>
    </div>`;
}

function renderContainer(panel, caption) {
  const name = labelText(panel, 0, "name");
  const value = valueText(panel, 0, "", 14);
  const isEmpty = !value;
  const hot = isHighlighted(panel, list(panel.values)[0], 0);

  return art(caption, `
    <ellipse class="sb-shadow" cx="340" cy="255" rx="190" ry="15"></ellipse>
    <path class="sb-shelf" d="M110 247h460"></path>
    <rect class="sb-box${hot ? " is-hot" : ""}" x="220" y="68" width="240" height="158" rx="26"></rect>
    <path class="sb-box-lid" d="M246 94h188"></path>
    <rect class="sb-tag" x="270" y="118" width="140" height="46" rx="13"></rect>
    <text class="sb-tag-text" x="340" y="148" text-anchor="middle">${escapeText(name)}</text>
    <path class="sb-thread" d="M340 164v18"></path>
    ${isEmpty
      ? `<rect class="sb-empty-box" x="291" y="193" width="98" height="8" rx="4"></rect><circle class="sb-empty-dot" cx="340" cy="197" r="4"></circle><text class="sb-empty-text" x="340" y="222" text-anchor="middle">empty</text>`
      : `<text class="sb-value-text${hot ? " is-hot" : ""}" x="340" y="217" text-anchor="middle">${escapeText(value)}</text>`}
    <path class="sb-spark" d="M492 82l5 12 12 5-12 5-5 12-5-12-12-5 12-5z"></path>
    <path class="sb-spark is-small" d="M190 118l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"></path>
    <path class="sb-spark is-tiny" d="M520 168l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"></path>
  `);
}

function renderAddressArrow(panel, caption) {
  const sourceLabel = labelText(panel, 0, "ptr");
  const targetLabel = labelText(panel, 1, "value");
  const arrowLabel = labelText(panel, 2, "points to", 12);
  const sourceValue = valueText(panel, 0, "0x1A", 10);
  const targetValue = valueText(panel, 1, "42", 12);
  const hot = isHighlighted(panel, list(panel.values)[1], 1);

  return art(caption, `
    <ellipse class="sb-shadow" cx="340" cy="255" rx="250" ry="15"></ellipse>
    <rect class="sb-box" x="65" y="108" width="195" height="92" rx="22"></rect>
    <rect class="sb-mini-tag" x="88" y="90" width="84" height="30" rx="10"></rect>
    <text class="sb-mini-tag-text" x="130" y="110" text-anchor="middle">${escapeText(sourceLabel)}</text>
    <text class="sb-mono-text" x="162" y="164" text-anchor="middle">${escapeText(sourceValue)}</text>
    <rect class="sb-box${hot ? " is-hot" : ""}" x="408" y="92" width="210" height="126" rx="24"></rect>
    <rect class="sb-mini-tag" x="434" y="74" width="94" height="30" rx="10"></rect>
    <text class="sb-mini-tag-text" x="481" y="94" text-anchor="middle">${escapeText(targetLabel)}</text>
    <text class="sb-value-text${hot ? " is-hot" : ""}" x="513" y="171" text-anchor="middle">${escapeText(targetValue)}</text>
    <path class="sb-arrow" d="M268 154h128"></path>
    <path class="sb-arrow-head" d="m382 142 16 12-16 12z"></path>
    <text class="sb-arrow-label" x="332" y="130" text-anchor="middle">${escapeText(arrowLabel)}</text>
    <path class="sb-spark" d="M320 86l5 12 12 5-12 5-5 12-5-12-12-5 12-5z"></path>
  `);
}

function renderRowOfLockers(panel, caption) {
  const values = list(panel.values).slice(0, 6);
  const labels = list(panel.labels).slice(0, 6);
  const count = Math.max(values.length, labels.length, 1);
  const maxRowWidth = 560;
  const gap = 12;
  const cellWidth = (maxRowWidth - (count - 1) * gap) / count;
  const totalWidth = count * cellWidth + (count - 1) * gap;
  const startX = (680 - totalWidth) / 2;
  const empty = !values.length;

  const cells = Array.from({ length: count }, (_, index) => {
    const value = clampText(values[index] ?? "", 5);
    const label = clampText(labels[index] ?? String(index), 4);
    const hot = isHighlighted(panel, values[index], index);
    const x = startX + index * (cellWidth + gap);
    const center = x + cellWidth / 2;
    return `
      <text class="sb-index${hot ? " is-hot" : ""}" x="${center}" y="86" text-anchor="middle">${escapeText(label)}</text>
      <rect class="sb-locker${hot ? " is-hot" : ""}" x="${x}" y="102" width="${cellWidth}" height="118" rx="14"></rect>
      <path class="sb-locker-seam" d="M${x + 10} 126h${cellWidth - 20}"></path>
      <circle class="sb-handle${hot ? " is-hot" : ""}" cx="${center}" cy="148" r="3"></circle>
      <text class="sb-locker-value${hot ? " is-hot" : ""}" x="${center}" y="197" text-anchor="middle">${escapeText(empty ? "?" : value || "·")}</text>`;
  }).join("");

  return art(caption, `
    <ellipse class="sb-shadow" cx="340" cy="250" rx="285" ry="14"></ellipse>
    ${cells}
    <path class="sb-shelf" d="M72 235h536"></path>
    <path class="sb-spark is-tiny" d="M596 82l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"></path>
  `);
}

function renderTrayStack(panel, caption) {
  const sourceValues = list(panel.values).slice(-4);
  const values = sourceValues.length ? sourceValues : [""];
  const trayHeight = 42;
  const gap = 7;
  const trayWidth = 320;
  const baseY = 238;
  const left = 180;

  const trays = values.map((value, index) => {
    const y = baseY - trayHeight - index * (trayHeight + gap);
    const hot = isHighlighted(panel, value, index) || (panel.highlight === undefined && index === values.length - 1 && Boolean(value));
    const shown = clampText(value || "empty", 16);
    return `
      <rect class="sb-tray${hot ? " is-hot" : ""}" x="${left}" y="${y}" width="${trayWidth}" height="${trayHeight}" rx="14"></rect>
      <path class="sb-tray-rim" d="M${left + 16} ${y + 12}h${trayWidth - 32}"></path>
      <text class="sb-tray-text${hot ? " is-hot" : ""}" x="${left + trayWidth / 2}" y="${y + 29}" text-anchor="middle">${escapeText(shown)}</text>`;
  }).join("");

  const topY = baseY - trayHeight - (values.length - 1) * (trayHeight + gap);
  const hasValue = Boolean(list(panel.values).length);

  return art(caption, `
    <ellipse class="sb-shadow" cx="340" cy="255" rx="205" ry="14"></ellipse>
    <path class="sb-shelf" d="M145 243h390"></path>
    ${trays}
    ${hasValue ? `
      <path class="sb-flag-pole" d="M522 ${topY + 12}v-42"></path>
      <path class="sb-flag" d="M522 ${topY - 30}h62l-14 14 14 14h-62z"></path>
      <text class="sb-flag-text" x="548" y="${topY - 12}" text-anchor="middle">TOP</text>
      <path class="sb-push-arrow" d="M600 176v-48"></path>
      <path class="sb-arrow-head" d="m588 140 12-16 12 16z"></path>
      <text class="sb-arrow-label" x="600" y="198" text-anchor="middle">push</text>` : ""}
    <path class="sb-spark is-small" d="M122 120l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"></path>
  `);
}

function renderVendingMachine(panel, caption) {
  const inputLabel = labelText(panel, 0, "arguments");
  const outputLabel = labelText(panel, 1, "return value");
  const machineLabel = labelText(panel, 2, "function", 14);
  const inputValue = valueText(panel, 0, "3 + 4", 18);
  const outputValue = valueText(panel, 1, "7", 18);

  return art(caption, `
    <ellipse class="sb-shadow" cx="340" cy="264" rx="270" ry="14"></ellipse>
    <circle class="sb-coin back" cx="99" cy="162" r="42"></circle>
    <circle class="sb-coin middle" cx="111" cy="148" r="42"></circle>
    <circle class="sb-coin" cx="123" cy="134" r="42"></circle>
    <text class="sb-coin-text" x="123" y="142" text-anchor="middle">${escapeText(inputValue)}</text>
    <text class="sb-side-label" x="123" y="78" text-anchor="middle">${escapeText(inputLabel)}</text>
    <rect class="sb-machine" x="224" y="46" width="238" height="212" rx="28"></rect>
    <rect class="sb-machine-window" x="252" y="96" width="182" height="78" rx="14"></rect>
    <rect class="sb-machine-badge" x="276" y="58" width="134" height="30" rx="10"></rect>
    <text class="sb-machine-badge-text" x="343" y="78" text-anchor="middle">${escapeText(machineLabel)}</text>
    <circle class="sb-machine-button" cx="275" cy="205" r="8"></circle>
    <circle class="sb-machine-button" cx="303" cy="205" r="8"></circle>
    <rect class="sb-machine-slot" x="392" y="194" width="42" height="9" rx="4"></rect>
    <rect class="sb-machine-slot is-tall" x="404" y="110" width="10" height="40" rx="4"></rect>
    <rect class="sb-output" x="266" y="224" width="154" height="22" rx="8"></rect>
    <path class="sb-snack" d="M516 118h84l12 86c1 8-5 14-13 14h-82c-8 0-14-6-13-14z"></path>
    <path class="sb-snack-fold" d="M521 139h74"></path>
    <text class="sb-snack-text" x="558" y="179" text-anchor="middle">${escapeText(outputValue)}</text>
    <text class="sb-side-label" x="558" y="78" text-anchor="middle">${escapeText(outputLabel)}</text>
    <path class="sb-dashed-arrow" d="M183 178c12-22 22-32 35-42"></path>
    <text class="sb-arrow-label" x="174" y="212" text-anchor="middle">call</text>
    <path class="sb-dashed-arrow" d="M470 154c13 0 23 0 36 2"></path>
    <text class="sb-arrow-label" x="490" y="126" text-anchor="middle">returns</text>
    <path class="sb-spark is-small" d="M194 74l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"></path>
  `);
}

export function renderTopicIllustration(topicId, options = {}) {
  const illustration = getIllustration(topicId);
  const panels = list(illustration?.panels).slice(0, 3);
  const renderer = TEMPLATE_RENDERERS[illustration?.template];
  if (!panels.length || !renderer) return "";

  const instanceId = String(options.instanceId || topicId || "illustration")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "illustration";
  const panelCount = panels.length;

  const panelMarkup = panels.map((panel, index) => {
    const caption = clampText(panel.caption || "A small picture of this idea.", 220);
    return `
      <div class="storybook-panel" id="${instanceId}-panel-${index + 1}" data-illustration-panel${index === 0 ? "" : " hidden"}>
        ${renderer(panel, caption)}
        <p class="storybook-caption">${escapeHTML(caption)}</p>
      </div>`;
  }).join("");

  const dotMarkup = panelCount > 1
    ? `<div class="storybook-dots" role="group" aria-label="Illustration panels">
        ${panels.map((_, index) => `
          <button class="storybook-dot${index === 0 ? " is-active" : ""}" type="button" data-illustration-goto="${index}" aria-label="Show panel ${index + 1} of ${panelCount}" aria-controls="${instanceId}-panel-${index + 1}" aria-pressed="${index === 0 ? "true" : "false"}"></button>
        `).join("")}
      </div>`
    : "";

  return `
    <figure class="storybook-figure" data-illustration="${instanceId}" data-illustration-template="${escapeHTML(illustration.template)}">
      <div class="storybook-panels">${panelMarkup}</div>
      ${dotMarkup}
    </figure>`;
}
