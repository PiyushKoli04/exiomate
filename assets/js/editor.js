const PYTHON_BUILTINS = [
  { label: "print", insert: 'print("")', cursorOffset: -2, kind: "fn", doc: "Show text or value on screen" },
  { label: "len", insert: "len()", cursorOffset: -1, kind: "fn", doc: "Count items or characters" },
  { label: "range", insert: "range()", cursorOffset: -1, kind: "fn", doc: "Sequence of whole numbers" },
  { label: "int", insert: "int()", cursorOffset: -1, kind: "fn", doc: "Convert to whole number" },
  { label: "str", insert: "str()", cursorOffset: -1, kind: "fn", doc: "Convert to text string" },
  { label: "float", insert: "float()", cursorOffset: -1, kind: "fn", doc: "Convert to decimal number" },
  { label: "bool", insert: "bool()", cursorOffset: -1, kind: "fn", doc: "Convert to True or False" },
  { label: "input", insert: 'input("")', cursorOffset: -2, kind: "fn", doc: "Read text from user" },
  { label: "list", insert: "list()", cursorOffset: -1, kind: "fn", doc: "Build a list" },
  { label: "dict", insert: "dict()", cursorOffset: -1, kind: "fn", doc: "Build a dictionary" },
  { label: "set", insert: "set()", cursorOffset: -1, kind: "fn", doc: "Build a unique set" },
  { label: "tuple", insert: "tuple()", cursorOffset: -1, kind: "fn", doc: "Build an immutable tuple" },
  { label: "type", insert: "type()", cursorOffset: -1, kind: "fn", doc: "Check value type" },
  { label: "sum", insert: "sum()", cursorOffset: -1, kind: "fn", doc: "Add numbers together" },
  { label: "min", insert: "min()", cursorOffset: -1, kind: "fn", doc: "Smallest item" },
  { label: "max", insert: "max()", cursorOffset: -1, kind: "fn", doc: "Largest item" },
  { label: "sorted", insert: "sorted()", cursorOffset: -1, kind: "fn", doc: "Return sorted copy" },
  { label: "enumerate", insert: "enumerate()", cursorOffset: -1, kind: "fn", doc: "Index and item pairs" },
  { label: "abs", insert: "abs()", cursorOffset: -1, kind: "fn", doc: "Positive distance from 0" },
  { label: "round", insert: "round()", cursorOffset: -1, kind: "fn", doc: "Round number" },
  { label: "return", insert: "return ", cursorOffset: 0, kind: "kw", doc: "Send answer from function" },
  { label: "for", insert: "for item in items:\n    ", cursorOffset: 0, kind: "kw", doc: "Loop over each item" },
  { label: "if", insert: "if :", cursorOffset: -1, kind: "kw", doc: "Run block when condition is True" },
  { label: "elif", insert: "elif :", cursorOffset: -1, kind: "kw", doc: "Check another condition" },
  { label: "else", insert: "else:\n    ", cursorOffset: 0, kind: "kw", doc: "Fallback branch" },
  { label: "while", insert: "while :", cursorOffset: -1, kind: "kw", doc: "Loop while condition stays True" },
  { label: "def", insert: "def name():\n    ", cursorOffset: 0, kind: "kw", doc: "Define a function" },
  { label: "True", insert: "True", cursorOffset: 0, kind: "kw", doc: "Boolean true" },
  { label: "False", insert: "False", cursorOffset: 0, kind: "kw", doc: "Boolean false" },
  { label: "None", insert: "None", cursorOffset: 0, kind: "kw", doc: "Empty value" },
  { label: "and", insert: "and ", cursorOffset: 0, kind: "kw", doc: "Both checks must be True" },
  { label: "or", insert: "or ", cursorOffset: 0, kind: "kw", doc: "At least one check True" },
  { label: "not", insert: "not ", cursorOffset: 0, kind: "kw", doc: "Flip True/False" },
  { label: "in", insert: "in ", cursorOffset: 0, kind: "kw", doc: "Check membership" },
  { label: "break", insert: "break", cursorOffset: 0, kind: "kw", doc: "Exit loop early" },
  { label: "continue", insert: "continue", cursorOffset: 0, kind: "kw", doc: "Skip to next iteration" },
];

const PYTHON_METHODS = [
  { label: "strip", insert: "strip()", cursorOffset: 0, kind: "prop", doc: "Trim outer whitespace" },
  { label: "lstrip", insert: "lstrip()", cursorOffset: 0, kind: "prop", doc: "Trim left spaces" },
  { label: "rstrip", insert: "rstrip()", cursorOffset: 0, kind: "prop", doc: "Trim right spaces" },
  { label: "lower", insert: "lower()", cursorOffset: 0, kind: "prop", doc: "Convert text to lowercase" },
  { label: "upper", insert: "upper()", cursorOffset: 0, kind: "prop", doc: "Convert text to UPPERCASE" },
  { label: "title", insert: "title()", cursorOffset: 0, kind: "prop", doc: "Capitalize each word" },
  { label: "capitalize", insert: "capitalize()", cursorOffset: 0, kind: "prop", doc: "Capitalize first letter" },
  { label: "split", insert: "split()", cursorOffset: -1, kind: "prop", doc: "Split text into list" },
  { label: "join", insert: "join()", cursorOffset: -1, kind: "prop", doc: "Join strings into one" },
  { label: "replace", insert: "replace()", cursorOffset: -1, kind: "prop", doc: "Replace matching text" },
  { label: "find", insert: "find()", cursorOffset: -1, kind: "prop", doc: "Find index or -1" },
  { label: "count", insert: "count()", cursorOffset: -1, kind: "prop", doc: "Count occurrences" },
  { label: "startswith", insert: "startswith()", cursorOffset: -1, kind: "prop", doc: "Check prefix" },
  { label: "endswith", insert: "endswith()", cursorOffset: -1, kind: "prop", doc: "Check suffix" },
  { label: "isdigit", insert: "isdigit()", cursorOffset: 0, kind: "prop", doc: "Check if all digits" },
  { label: "isalpha", insert: "isalpha()", cursorOffset: 0, kind: "prop", doc: "Check if all letters" },
  { label: "append", insert: "append()", cursorOffset: -1, kind: "prop", doc: "Add item to list end" },
  { label: "extend", insert: "extend()", cursorOffset: -1, kind: "prop", doc: "Add all items from iterable" },
  { label: "insert", insert: "insert()", cursorOffset: -1, kind: "prop", doc: "Insert item at index" },
  { label: "pop", insert: "pop()", cursorOffset: 0, kind: "prop", doc: "Remove & return item" },
  { label: "remove", insert: "remove()", cursorOffset: -1, kind: "prop", doc: "Remove first matching value" },
  { label: "sort", insert: "sort()", cursorOffset: 0, kind: "prop", doc: "Sort list in place" },
  { label: "reverse", insert: "reverse()", cursorOffset: 0, kind: "prop", doc: "Reverse list order" },
  { label: "get", insert: "get()", cursorOffset: -1, kind: "prop", doc: "Safe dict lookup with default" },
  { label: "keys", insert: "keys()", cursorOffset: 0, kind: "prop", doc: "All dictionary keys" },
  { label: "values", insert: "values()", cursorOffset: 0, kind: "prop", doc: "All dictionary values" },
  { label: "items", insert: "items()", cursorOffset: 0, kind: "prop", doc: "Key-value pairs" },
  { label: "update", insert: "update()", cursorOffset: -1, kind: "prop", doc: "Merge entries" },
  { label: "add", insert: "add()", cursorOffset: -1, kind: "prop", doc: "Add item to set" },
  { label: "discard", insert: "discard()", cursorOffset: -1, kind: "prop", doc: "Remove set item safely" },
];

const OPEN_PAIRS = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };
const CLOSE_TO_OPEN = { ")": "(", "]": "[", "}": "{", '"': '"', "'": "'" };

function escHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function collectBufferVariables(code, ctx) {
  const names = new Set(Array.isArray(ctx?.params) ? ctx.params : []);
  const text = String(code || "");
  for (const match of text.matchAll(/(?:^|\n)[ \t]*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:=|\+=|-=|\*=|\/\/=)/g)) {
    names.add(match[1]);
  }
  for (const match of text.matchAll(/(?:^|\n)[ \t]*def[ \t]+([a-zA-Z_][a-zA-Z0-9_]*)[ \t]*\(([^)]*)\)/g)) {
    names.add(match[1]);
    match[2]
      .split(",")
      .map((p) => p.trim().split("=")[0].trim().replace(/^\*+/, ""))
      .filter(Boolean)
      .forEach((p) => names.add(p));
  }
  for (const match of text.matchAll(/(?:^|\n)[ \t]*for[ \t]+([a-zA-Z_][a-zA-Z0-9_]*)[ \t]+in\b/g)) {
    names.add(match[1]);
  }
  return [...names];
}

function computeInlineAndMenu(fullCode, cursorPos, ctx = null) {
  const code = String(fullCode || "");
  const pos = Math.max(0, Math.min(code.length, cursorPos));
  const lineStart = code.lastIndexOf("\n", pos - 1) + 1;
  const rawLineEnd = code.indexOf("\n", pos);
  const lineEnd = rawLineEnd === -1 ? code.length : rawLineEnd;
  const before = code.slice(lineStart, pos);
  const after = code.slice(pos, lineEnd);
  const trimmedBefore = before.trimStart();
  const canShowInline = /^[ \t'"\)\]\}:;]*$/.test(after);

  let ghost = "";
  let ghostConsumeRight = 0;

  // 1. Contextual worked-line hint when learner has typed part of a known step (especially beginners <= level 6 or inside strings/print)
  if (canShowInline && trimmedBefore.length >= 2 && !trimmedBefore.startsWith("#")) {
    const solutionLines = String(ctx?.solution || "")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"));
    const matchSol = solutionLines.find((sol) => sol.startsWith(trimmedBefore) && sol.length > trimmedBefore.length);
    if (matchSol) {
      let remainder = matchSol.slice(trimmedBefore.length);
      const afterClean = after.trim();
      if (afterClean && remainder.endsWith(afterClean)) {
        remainder = remainder.slice(0, remainder.length - afterClean.length);
      }
      if (remainder) ghost = remainder;
    }
  }

  // 2. Method dot completion: obj.prefix
  const dotMatch = before.match(/([a-zA-Z_][a-zA-Z0-9_]*|\)|"|'|\]|\})\.([a-zA-Z_][a-zA-Z0-9_]*)?$/);
  if (dotMatch) {
    const prefix = (dotMatch[2] || "").toLowerCase();
    const prefixLen = (dotMatch[2] || "").length;
    const matches = PYTHON_METHODS.filter((item) => item.label.toLowerCase().startsWith(prefix)).slice(0, 7);
    if (!ghost && canShowInline && matches.length && (prefix.length >= 1 || matches[0])) {
      const top = matches[0];
      let rem = top.insert.slice(prefix.length);
      if (after.startsWith(")") && rem.endsWith(")")) rem = rem.slice(0, -1);
      ghost = rem;
    }
    return {
      replaceFrom: pos - prefixLen,
      prefix: dotMatch[2] || "",
      items: matches,
      ghost,
      ghostConsumeRight,
    };
  }

  // 3. Word completion: builtins, keywords, local variables & parameters
  const wordMatch = before.match(/(?:^|[^a-zA-Z0-9_.])([a-zA-Z_][a-zA-Z0-9_]*)$/);
  if (!wordMatch) {
    return { replaceFrom: pos, prefix: "", items: [], ghost, ghostConsumeRight };
  }
  const word = wordMatch[1];
  const wordLower = word.toLowerCase();
  const vars = collectBufferVariables(code, ctx).map((name) => ({
    label: name,
    insert: name,
    cursorOffset: 0,
    kind: "var",
    doc: "Local variable or input",
  }));
  const seenLabels = new Set();
  const pool = [...vars, ...PYTHON_BUILTINS].filter((entry) => {
    if (seenLabels.has(entry.label)) return false;
    seenLabels.add(entry.label);
    return true;
  });
  const items = pool
    .filter((item) => item.label.toLowerCase().startsWith(wordLower) && item.label !== word)
    .sort((a, b) => {
      const aExact = a.label.startsWith(word) ? 0 : 1;
      const bExact = b.label.startsWith(word) ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      return a.label.length - b.label.length;
    })
    .slice(0, 7);

  if (!ghost && canShowInline && word.length >= 1 && items.length) {
    const top = items[0];
    if (top.label.toLowerCase().startsWith(wordLower)) {
      let rem = (top.insert || top.label).slice(word.length);
      if (after.startsWith(")") && rem.endsWith(")")) rem = rem.slice(0, -1);
      if (after.startsWith('")') && rem.endsWith('")')) rem = rem.slice(0, -2);
      ghost = rem;
    }
  }

  return {
    replaceFrom: pos - word.length,
    prefix: word,
    items,
    ghost,
    ghostConsumeRight,
  };
}

function findMatchingPairIndices(code, pos) {
  const checkPositions = [pos - 1, pos].filter((idx) => idx >= 0 && idx < code.length);
  for (const idx of checkPositions) {
    const ch = code[idx];
    if (ch === "(" || ch === "[" || ch === "{") {
      const close = OPEN_PAIRS[ch];
      let depth = 1;
      for (let i = idx + 1; i < code.length; i += 1) {
        if (code[i] === ch) depth += 1;
        else if (code[i] === close) {
          depth -= 1;
          if (depth === 0) return [idx, i];
        }
      }
    } else if (ch === ")" || ch === "]" || ch === "}") {
      const open = CLOSE_TO_OPEN[ch];
      let depth = 1;
      for (let i = idx - 1; i >= 0; i -= 1) {
        if (code[i] === ch) depth += 1;
        else if (code[i] === open) {
          depth -= 1;
          if (depth === 0) return [i, idx];
        }
      }
    }
  }
  return null;
}

let modulesPromise = null;

async function loadEditorModules() {
  if (!modulesPromise) {
    modulesPromise = Promise.all([
      import("https://esm.sh/codemirror@6.0.1"),
      import("https://esm.sh/@codemirror/state@6.4.1"),
      import("https://esm.sh/@codemirror/view@6.26.3"),
      import("https://esm.sh/@codemirror/lang-python@6.1.6"),
      import("https://esm.sh/@codemirror/theme-one-dark@6.1.2"),
    ])
      .then(([base, state, view, python, oneDark]) => ({ base, state, view, python, oneDark }))
      .catch((error) => {
        modulesPromise = null;
        throw error;
      });
  }
  return modulesPromise;
}

function buildLightTheme(viewMod) {
  return viewMod.EditorView.theme(
    {
      "&": {
        backgroundColor: "transparent",
        color: "var(--ink)",
        fontSize: "13.5px",
        height: "100%",
      },
      ".cm-scroller": {
        fontFamily: "'JetBrains Mono', 'SFMono-Regular', Consolas, monospace",
        lineHeight: "1.75",
      },
      ".cm-content": { padding: "16px 0", caretColor: "var(--accent)" },
      ".cm-line": { padding: "0 18px 0 6px" },
      ".cm-gutters": {
        backgroundColor: "transparent",
        color: "var(--ink-faint)",
        border: "none",
        paddingLeft: "6px",
      },
      ".cm-activeLine": { backgroundColor: "transparent" },
      ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--accent)" },
      ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection": {
        backgroundColor: "rgba(232, 89, 28, 0.16) !important",
      },
      "&.cm-focused": { outline: "none" },
      ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--accent)" },
      ".cm-tooltip": {
        backgroundColor: "var(--surface)",
        border: "1px solid var(--line)",
        borderRadius: "10px",
        color: "var(--ink)",
      },
    },
    { dark: false }
  );
}

function buildSharedTheme(viewMod, dark) {
  return viewMod.EditorView.theme(
    {
      "&": {
        backgroundColor: "transparent",
        height: "100%",
      },
      ".cm-scroller": { overflow: "auto" },
      ".cm-gutters": { border: "none" },
      ".cm-exec-line": {
        backgroundColor: dark ? "rgba(232, 89, 28, 0.18)" : "rgba(232, 89, 28, 0.11)",
        boxShadow: "inset 3px 0 0 var(--accent)",
        borderRadius: "2px",
      },
      "&.cm-focused": { outline: "none" },
    },
    { dark }
  );
}

const INDENT = "    ";
const DEDENT_KEYWORDS = /^(return|pass|break|continue|raise)(?:\s|$)/;

export function stripCommentOutsideStrings(line) {
  let quote = "";
  let escaped = false;
  for (let index = 0; index < line.length; index += 1) {
    const ch = line[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (quote && ch === "\\") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === "#") {
      return line.slice(0, index);
    }
  }
  return line;
}

export function computePythonNewlineIndent(lineBeforeCursor) {
  const safeLine = String(lineBeforeCursor || "");
  const leading = (safeLine.match(/^[ \t]*/) || [""])[0].replace(/\t/g, INDENT);
  const code = stripCommentOutsideStrings(safeLine).trim();
  if (!code) return leading;
  if (code.endsWith(":")) return `${leading}${INDENT}`;
  if (DEDENT_KEYWORDS.test(code) && leading.length >= INDENT.length) {
    return leading.slice(0, leading.length - INDENT.length);
  }
  return leading;
}

function smartBackspaceCount(beforeCursor) {
  if (!beforeCursor || !/^ +$/.test(beforeCursor) || beforeCursor.length < 2) return 0;
  const remainder = beforeCursor.length % INDENT.length;
  return remainder === 0 ? INDENT.length : remainder;
}

function createFallback(parent, options) {
  const wrap = document.createElement("div");
  wrap.className = "code-fallback";
  const mirror = document.createElement("div");
  mirror.className = "code-fallback-mirror";
  mirror.setAttribute("aria-hidden", "true");
  const textarea = document.createElement("textarea");
  textarea.spellcheck = false;
  textarea.value = options.value || "";
  textarea.setAttribute("aria-label", "Code editor");
  const acMenu = document.createElement("div");
  acMenu.className = "code-ac-menu";
  acMenu.setAttribute("role", "listbox");
  acMenu.hidden = true;
  wrap.append(mirror, textarea, acMenu);
  parent.innerHTML = "";
  parent.append(wrap);

  let suppress = false;
  let onRun = options.onRun;
  let suggestionCtx = options.suggestionContext || null;
  let activeMenu = false;
  let activeIndex = 0;
  let menuPicked = false;
  let currentComp = { replaceFrom: 0, prefix: "", items: [], ghost: "" };

  const syncScroll = () => {
    mirror.scrollTop = textarea.scrollTop;
    mirror.scrollLeft = textarea.scrollLeft;
  };

  function renderMirrorAndPopup(forceMenuOpen = false) {
    const val = textarea.value;
    const pos = typeof textarea.selectionStart === "number" ? textarea.selectionStart : val.length;
    const isCollapsed = textarea.selectionStart === textarea.selectionEnd;
    currentComp = isCollapsed
      ? computeInlineAndMenu(val, pos, suggestionCtx)
      : { replaceFrom: pos, prefix: "", items: [], ghost: "" };
    const pairs = isCollapsed ? findMatchingPairIndices(val, pos) : null;
    const pairSet = pairs ? new Set(pairs) : null;

    const renderRange = (startIdx, endIdx) => {
      if (!pairSet) return escHtml(val.slice(startIdx, endIdx));
      let out = "";
      for (let i = startIdx; i < endIdx; i += 1) {
        if (pairSet.has(i)) out += `<span class="code-pair-hl">${escHtml(val[i])}</span>`;
        else out += escHtml(val[i]);
      }
      return out;
    };

    const beforeHtml = renderRange(0, pos);
    const afterHtml = renderRange(pos, val.length);
    const ghostHtml = currentComp.ghost ? `<span class="code-ghost">${escHtml(currentComp.ghost)}</span>` : "";
    mirror.innerHTML = `${beforeHtml}<span class="code-caret-anchor"></span>${ghostHtml}${afterHtml}\n`;
    syncScroll();

    const shouldShowPopup =
      isCollapsed &&
      currentComp.items.length > 0 &&
      (forceMenuOpen || currentComp.prefix.length >= 2 || val[pos - 1] === ".");
    activeMenu = shouldShowPopup;
    if (!shouldShowPopup) {
      acMenu.hidden = true;
      menuPicked = false;
      return;
    }

    if (activeIndex >= currentComp.items.length) activeIndex = 0;
    acMenu.innerHTML = currentComp.items
      .map(
        (item, idx) => `
      <button class="code-ac-item${idx === activeIndex ? " is-selected" : ""}" type="button" role="option" aria-selected="${idx === activeIndex}" data-ac-idx="${idx}">
        <span class="code-ac-badge is-${escHtml(item.kind || "fn")}">${escHtml(item.kind || "py")}</span>
        <span class="code-ac-label">${escHtml(item.label)}</span>
        <span class="code-ac-doc">${escHtml(item.doc || "")}</span>
      </button>`
      )
      .join("") + `<div class="code-ac-foot"><span><kbd>Tab</kbd> complete</span><span><kbd>↑↓</kbd> choose</span></div>`;
    acMenu.hidden = false;

    const anchor = mirror.querySelector(".code-caret-anchor");
    if (anchor) {
      const top = Math.min(wrap.clientHeight - 40, Math.max(24, anchor.offsetTop - textarea.scrollTop + 26));
      const left = Math.min(Math.max(10, wrap.clientWidth - 260), Math.max(10, anchor.offsetLeft - textarea.scrollLeft));
      acMenu.style.top = `${top}px`;
      acMenu.style.left = `${left}px`;
    }
  }

  function acceptInlineGhost() {
    if (!currentComp.ghost) return false;
    const val = textarea.value;
    const pos = textarea.selectionStart;
    let insert = currentComp.ghost;
    let jumpPast = 0;
    const lineEndIdx = val.indexOf("\n", pos);
    const afterOnLine = val.slice(pos, lineEndIdx === -1 ? val.length : lineEndIdx);
    if (afterOnLine && /^['"\)\]\}: ]+$/.test(afterOnLine)) {
      jumpPast = afterOnLine.length;
    }
    textarea.value = `${val.slice(0, pos)}${insert}${val.slice(pos)}`;
    textarea.selectionStart = textarea.selectionEnd = pos + insert.length + jumpPast;
    activeMenu = false;
    acMenu.hidden = true;
    menuPicked = false;
    changeHandler();
    return true;
  }

  function applySuggestionItem(item) {
    if (!item) return;
    const val = textarea.value;
    const pos = textarea.selectionStart;
    const from = currentComp.replaceFrom;
    const insert = item.insert || item.label;
    let finalInsert = insert;
    if (val[pos] === ")" && finalInsert.endsWith(")")) {
      finalInsert = finalInsert.slice(0, -1);
    }
    textarea.value = `${val.slice(0, from)}${finalInsert}${val.slice(pos)}`;
    const nextCursor = from + finalInsert.length + (item.cursorOffset || 0);
    textarea.selectionStart = textarea.selectionEnd = Math.max(from, nextCursor);
    activeMenu = false;
    acMenu.hidden = true;
    menuPicked = false;
    changeHandler();
  }

  const changeHandler = () => {
    if (!suppress && typeof options.onChange === "function") options.onChange(textarea.value);
    renderMirrorAndPopup();
  };
  textarea.addEventListener("input", changeHandler);
  textarea.addEventListener("scroll", syncScroll);
  textarea.addEventListener("click", () => renderMirrorAndPopup());
  textarea.addEventListener("keyup", (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) renderMirrorAndPopup();
  });
  acMenu.addEventListener("mousedown", (e) => {
    const btn = e.target.closest?.("[data-ac-idx]");
    if (!btn) return;
    e.preventDefault();
    const item = currentComp.items[Number(btn.dataset.acIdx)];
    applySuggestionItem(item);
    textarea.focus();
  });

  const keyHandler = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      if (typeof onRun === "function") onRun();
      return;
    }
    if (event.ctrlKey && event.code === "Space") {
      event.preventDefault();
      activeIndex = 0;
      renderMirrorAndPopup(true);
      return;
    }

    if (activeMenu) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        activeIndex = (activeIndex + 1) % currentComp.items.length;
        menuPicked = true;
        renderMirrorAndPopup(true);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        activeIndex = (activeIndex - 1 + currentComp.items.length) % currentComp.items.length;
        menuPicked = true;
        renderMirrorAndPopup(true);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        activeMenu = false;
        acMenu.hidden = true;
        menuPicked = false;
        return;
      }
      if (event.key === "Enter" && menuPicked && currentComp.items[activeIndex]) {
        event.preventDefault();
        applySuggestionItem(currentComp.items[activeIndex]);
        return;
      }
    }

    const value = textarea.value;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    // Auto-close brackets/quotes and jump over existing matching pairs cleanly
    if (!event.ctrlKey && !event.metaKey && !event.altKey && start === end) {
      const ch = event.key;
      if ((ch === ")" || ch === "]" || ch === "}" || ch === '"' || ch === "'") && value[start] === ch) {
        event.preventDefault();
        textarea.selectionStart = textarea.selectionEnd = start + 1;
        renderMirrorAndPopup();
        return;
      }
      if (OPEN_PAIRS[ch]) {
        const close = OPEN_PAIRS[ch];
        const nextChar = value[start] || "";
        const canWrap = ch !== '"' && ch !== "'" ? true : nextChar === "" || /[\s)\]:,]/.test(nextChar);
        if (canWrap) {
          event.preventDefault();
          textarea.value = `${value.slice(0, start)}${ch}${close}${value.slice(end)}`;
          textarea.selectionStart = textarea.selectionEnd = start + 1;
          changeHandler();
          return;
        }
      }
    }

    if (event.key === "Enter" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      activeMenu = false;
      acMenu.hidden = true;
      menuPicked = false;
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const beforeCursor = value.slice(lineStart, start);
      const nextIndent = computePythonNewlineIndent(beforeCursor);
      const insert = `\n${nextIndent}`;
      textarea.value = `${value.slice(0, start)}${insert}${value.slice(end)}`;
      textarea.selectionStart = textarea.selectionEnd = start + insert.length;
      changeHandler();
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      if (start === end && !event.shiftKey && currentComp.ghost) {
        acceptInlineGhost();
        return;
      }
      if (start === end && !event.shiftKey && activeMenu && currentComp.items[activeIndex]) {
        applySuggestionItem(currentComp.items[activeIndex]);
        return;
      }
      if (start === end && !event.shiftKey) {
        const lineStart = value.lastIndexOf("\n", start - 1) + 1;
        const col = start - lineStart;
        const spaces = INDENT.slice(0, INDENT.length - (col % INDENT.length) || INDENT.length);
        textarea.value = `${value.slice(0, start)}${spaces}${value.slice(end)}`;
        textarea.selectionStart = textarea.selectionEnd = start + spaces.length;
        changeHandler();
        return;
      }
      const blockStart = value.lastIndexOf("\n", start - 1) + 1;
      const lines = value.slice(blockStart, end).split("\n");
      let firstDelta = 0;
      let totalDelta = 0;
      const updated = lines.map((line, index) => {
        if (event.shiftKey) {
          const match = line.match(/^ {1,4}|\t/);
          const cut = match ? match[0].length : 0;
          if (index === 0) firstDelta = -cut;
          totalDelta -= cut;
          return line.slice(cut);
        }
        if (index === 0) firstDelta = INDENT.length;
        totalDelta += INDENT.length;
        return `${INDENT}${line}`;
      });
      textarea.value = `${value.slice(0, blockStart)}${updated.join("\n")}${value.slice(end)}`;
      textarea.selectionStart = Math.max(blockStart, start + firstDelta);
      textarea.selectionEnd = Math.max(textarea.selectionStart, end + totalDelta);
      changeHandler();
      return;
    }

    if (event.key === "Backspace" && start === end && start > 0 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const prevCh = value[start - 1];
      if (OPEN_PAIRS[prevCh] && value[start] === OPEN_PAIRS[prevCh]) {
        event.preventDefault();
        textarea.value = `${value.slice(0, start - 1)}${value.slice(start + 1)}`;
        textarea.selectionStart = textarea.selectionEnd = start - 1;
        changeHandler();
        return;
      }
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const beforeCursor = value.slice(lineStart, start);
      const remove = smartBackspaceCount(beforeCursor);
      if (remove > 1) {
        event.preventDefault();
        textarea.value = `${value.slice(0, start - remove)}${value.slice(end)}`;
        textarea.selectionStart = textarea.selectionEnd = start - remove;
        changeHandler();
      }
    }
  };
  textarea.addEventListener("keydown", keyHandler);
  renderMirrorAndPopup();

  return {
    kind: "fallback",
    getValue: () => textarea.value,
    setValue(value) {
      suppress = true;
      textarea.value = value;
      suppress = false;
      renderMirrorAndPopup();
    },
    setSuggestionContext(ctx) {
      suggestionCtx = ctx || null;
      renderMirrorAndPopup();
    },
    setTheme() { },
    setRunHandler(handler) {
      onRun = handler;
    },
    highlightLine() { },
    focus() {
      textarea.focus();
    },
    destroy() {
      textarea.removeEventListener("input", changeHandler);
      textarea.removeEventListener("scroll", syncScroll);
      textarea.removeEventListener("keydown", keyHandler);
      wrap.remove();
    },
  };
}

export async function createCodeEditor({ parent, value = "", theme = "light", onChange = null, onRun = null, suggestionContext = null } = {}) {
  if (!parent) throw new Error("Editor parent is required.");
  try {
    const { base, state, view, python, oneDark } = await loadEditorModules();
    const { EditorView, keymap, placeholder } = view;
    const { Compartment, EditorSelection, EditorState, Prec, StateEffect, StateField } = state;
    const themeCompartment = new Compartment();
    const setExecLine = StateEffect.define();
    const execLineField = StateField.define({
      create() {
        return view.Decoration.none;
      },
      update(decorations, transaction) {
        let next = decorations.map(transaction.changes);
        for (const effect of transaction.effects) {
          if (effect.is(setExecLine)) {
            const lineNumber = effect.value;
            if (!lineNumber || lineNumber < 1 || lineNumber > transaction.state.doc.lines) {
              next = view.Decoration.none;
            } else {
              const line = transaction.state.doc.line(lineNumber);
              next = view.Decoration.set([view.Decoration.line({ class: "cm-exec-line" }).range(line.from)]);
            }
          }
        }
        return next;
      },
      provide: (field) => EditorView.decorations.from(field),
    });

    let suppress = false;
    let runHandler = onRun;
    let currentSuggestionCtx = suggestionContext;
    const setGhostState = StateEffect.define();

    class GhostTextWidget extends view.WidgetType {
      constructor(text) {
        super();
        this.text = text;
      }
      toDOM() {
        const span = document.createElement("span");
        span.className = "cm-ghost-text";
        span.textContent = this.text;
        return span;
      }
      ignoreEvent() {
        return true;
      }
    }

    const ghostField = StateField.define({
      create() {
        return { decos: view.Decoration.none, comp: null };
      },
      update(val, tr) {
        for (const eff of tr.effects) {
          if (eff.is(setGhostState)) {
            const { pos, comp } = eff.value;
            if (!comp?.ghost) return { decos: view.Decoration.none, comp };
            const deco = view.Decoration.widget({ widget: new GhostTextWidget(comp.ghost), side: 1 }).range(pos);
            return { decos: view.Decoration.set([deco]), comp };
          }
        }
        if (tr.docChanged || tr.selection) {
          const docStr = tr.state.doc.toString();
          const sel = tr.state.selection.main;
          if (sel.empty) {
            const comp = computeInlineAndMenu(docStr, sel.head, currentSuggestionCtx);
            if (comp.ghost) {
              const deco = view.Decoration.widget({ widget: new GhostTextWidget(comp.ghost), side: 1 }).range(sel.head);
              return { decos: view.Decoration.set([deco]), comp };
            }
            return { decos: view.Decoration.none, comp };
          }
          return { decos: view.Decoration.none, comp: null };
        }
        return val;
      },
      provide: (field) => EditorView.decorations.from(field, (s) => s.decos),
    });
    const themeFor = (mode) =>
      mode === "dark"
        ? [oneDark.oneDark, buildSharedTheme(view, true)]
        : [buildLightTheme(view), buildSharedTheme(view, false)];

    const handlePythonEnter = (cmView) => {
      const { doc, selection } = cmView.state;
      const changes = [];
      const nextRanges = [];
      let offsetDelta = 0;
      for (const range of selection.ranges) {
        const line = doc.lineAt(range.from);
        const beforeCursor = line.text.slice(0, range.from - line.from);
        const nextIndent = computePythonNewlineIndent(beforeCursor);
        const insert = `\n${nextIndent}`;
        changes.push({ from: range.from, to: range.to, insert });
        const cursorPos = range.from + offsetDelta + insert.length;
        offsetDelta += insert.length - (range.to - range.from);
        nextRanges.push(EditorSelection.cursor(cursorPos));
      }
      cmView.dispatch({
        changes,
        selection: EditorSelection.create(nextRanges),
        scrollIntoView: true,
        userEvent: "input",
      });
      return true;
    };

    const handlePythonIndent = (cmView, outdent = false) => {
      const { doc, selection } = cmView.state;
      const single = selection.ranges.length === 1 && selection.main.empty;
      if (single && !outdent) {
        const activeGhost = cmView.state.field(ghostField, false)?.comp?.ghost;
        if (activeGhost) {
          const pos = selection.main.from;
          const docStr = doc.toString();
          const lineEndIdx = docStr.indexOf("\n", pos);
          const afterLine = docStr.slice(pos, lineEndIdx === -1 ? docStr.length : lineEndIdx);
          const jumpPast = afterLine && /^['"\)\]\}: ]+$/.test(afterLine) ? afterLine.length : 0;
          cmView.dispatch({
            changes: { from: pos, to: pos, insert: activeGhost },
            selection: EditorSelection.cursor(pos + activeGhost.length + jumpPast),
            userEvent: "input",
          });
          return true;
        }
        const pos = selection.main.from;
        const line = doc.lineAt(pos);
        const col = pos - line.from;
        const spaces = INDENT.slice(0, INDENT.length - (col % INDENT.length) || INDENT.length);
        cmView.dispatch({
          changes: { from: pos, to: pos, insert: spaces },
          selection: EditorSelection.cursor(pos + spaces.length),
          userEvent: "input",
        });
        return true;
      }

      const lineNums = new Set();
      for (const range of selection.ranges) {
        const firstLine = doc.lineAt(range.from).number;
        const lastPos = range.empty ? range.to : Math.max(range.from, range.to - 1);
        const lastLine = doc.lineAt(lastPos).number;
        for (let n = firstLine; n <= lastLine; n += 1) lineNums.add(n);
      }
      const changes = [];
      for (const n of [...lineNums].sort((a, b) => a - b)) {
        const line = doc.line(n);
        if (outdent) {
          const match = line.text.match(/^ {1,4}|\t/);
          if (match) changes.push({ from: line.from, to: line.from + match[0].length, insert: "" });
        } else {
          changes.push({ from: line.from, to: line.from, insert: INDENT });
        }
      }
      if (!changes.length) return true;
      const trChanges = cmView.state.changes(changes);
      const nextSelection = selection.map(trChanges, 1);
      cmView.dispatch({
        changes: trChanges,
        selection: nextSelection,
        userEvent: "input",
      });
      return true;
    };

    const handlePythonBackspace = (cmView) => {
      const { doc, selection } = cmView.state;
      if (selection.ranges.length !== 1 || !selection.main.empty) return false;
      const pos = selection.main.from;
      const line = doc.lineAt(pos);
      const beforeCursor = line.text.slice(0, pos - line.from);
      const remove = smartBackspaceCount(beforeCursor);
      if (remove <= 1) return false;
      cmView.dispatch({
        changes: { from: pos - remove, to: pos, insert: "" },
        selection: EditorSelection.cursor(pos - remove),
        userEvent: "delete.backward",
      });
      return true;
    };

    const pythonKeymap = Prec.highest(
      keymap.of([
        {
          key: "Mod-Enter",
          preventDefault: true,
          run: () => {
            if (typeof runHandler === "function") runHandler();
            return true;
          },
        },
        { key: "Enter", run: handlePythonEnter },
        { key: "Tab", preventDefault: true, run: (cmView) => handlePythonIndent(cmView, false) },
        { key: "Shift-Tab", preventDefault: true, run: (cmView) => handlePythonIndent(cmView, true) },
        { key: "Backspace", run: handlePythonBackspace },
      ])
    );

    const extensions = [
      pythonKeymap,
      base.basicSetup,
      python.python(),
      EditorState.tabSize.of(4),
      themeCompartment.of(themeFor(theme)),
      execLineField,
      ghostField,
      placeholder("Write your solution here…"),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !suppress && typeof onChange === "function") onChange(update.state.doc.toString());
        if (update.docChanged || update.selectionSet) syncCmMenu(update.view);
      }),
    ];

    parent.innerHTML = "";
    const acCmMenu = document.createElement("div");
    acCmMenu.className = "code-ac-menu";
    acCmMenu.setAttribute("role", "listbox");
    acCmMenu.hidden = true;
    const editor = new EditorView({ doc: value, extensions, parent });
    parent.style.position = "relative";
    parent.append(acCmMenu);
    const root = parent.querySelector(".cm-editor");
    if (root) root.classList.add("algoverse-editor", "exiomate-editor");

    let cmComp = null;
    function syncCmMenu(cmView) {
      const sel = cmView.state.selection.main;
      if (!sel.empty) {
        acCmMenu.hidden = true;
        return;
      }
      const docStr = cmView.state.doc.toString();
      cmComp = computeInlineAndMenu(docStr, sel.head, currentSuggestionCtx);
      const show = cmComp.items.length > 0 && (cmComp.prefix.length >= 2 || docStr[sel.head - 1] === ".");
      if (!show) {
        acCmMenu.hidden = true;
        return;
      }
      acCmMenu.innerHTML =
        cmComp.items
          .map(
            (item, idx) => `
          <button class="code-ac-item${idx === 0 ? " is-selected" : ""}" type="button" role="option" data-ac-idx="${idx}">
            <span class="code-ac-badge is-${escHtml(item.kind || "fn")}">${escHtml(item.kind || "py")}</span>
            <span class="code-ac-label">${escHtml(item.label)}</span>
            <span class="code-ac-doc">${escHtml(item.doc || "")}</span>
          </button>`
          )
          .join("") + `<div class="code-ac-foot"><span><kbd>Tab</kbd> accept</span></div>`;
      const coords = cmView.coordsAtPos(sel.head);
      const hostRect = parent.getBoundingClientRect();
      if (coords) {
        acCmMenu.style.top = `${Math.max(24, coords.bottom - hostRect.top + 4)}px`;
        acCmMenu.style.left = `${Math.min(Math.max(8, hostRect.width - 260), Math.max(8, coords.left - hostRect.left))}px`;
      }
      acCmMenu.hidden = false;
    }

    acCmMenu.addEventListener("mousedown", (e) => {
      const btn = e.target.closest?.("[data-ac-idx]");
      if (!btn || !cmComp) return;
      e.preventDefault();
      const item = cmComp.items[Number(btn.dataset.acIdx)];
      if (!item) return;
      const head = editor.state.selection.main.head;
      const insert = item.insert || item.label;
      editor.dispatch({
        changes: { from: cmComp.replaceFrom, to: head, insert },
        selection: EditorSelection.cursor(cmComp.replaceFrom + insert.length + (item.cursorOffset || 0)),
        userEvent: "input",
      });
      acCmMenu.hidden = true;
      editor.focus();
    });

    let observedTheme = theme;
    const themeObserver = new MutationObserver(() => {
      const mode = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      if (mode !== observedTheme) {
        observedTheme = mode;
        editor.dispatch({ effects: themeCompartment.reconfigure(themeFor(mode)) });
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return {
      kind: "codemirror",
      getValue: () => editor.state.doc.toString(),
      setValue(nextValue) {
        suppress = true;
        editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: String(nextValue ?? "") } });
        suppress = false;
      },
      setTheme(mode) {
        observedTheme = mode;
        editor.dispatch({ effects: themeCompartment.reconfigure(themeFor(mode)) });
      },
      setSuggestionContext(ctx) {
        currentSuggestionCtx = ctx || null;
        const head = editor.state.selection.main.head;
        editor.dispatch({
          effects: setGhostState.of({
            pos: head,
            comp: computeInlineAndMenu(editor.state.doc.toString(), head, currentSuggestionCtx),
          }),
        });
      },
      setRunHandler(handler) {
        runHandler = handler;
      },
      highlightLine(lineNumber) {
        const line = Number(lineNumber) || 0;
        const effects = [setExecLine.of(line)];
        if (line >= 1 && line <= editor.state.doc.lines) {
          const pos = editor.state.doc.line(line).from;
          effects.push(EditorView.scrollIntoView(pos, { y: "center" }));
        }
        editor.dispatch({ effects });
      },
      focus() {
        editor.focus();
      },
      view: editor,
      destroy() {
        themeObserver.disconnect();
        acCmMenu.remove();
        editor.destroy();
      },
    };
  } catch (error) {
    console.warn("EXIOMATE: falling back to plain editor.", error);
    return createFallback(parent, { value, onChange, onRun, suggestionContext });
  }
}

export function languageLabel(language) {
  return { python: "Python", javascript: "JavaScript", java: "Java", c: "C" }[language] || "Python";
}
