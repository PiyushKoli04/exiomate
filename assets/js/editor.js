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
  const textarea = document.createElement("textarea");
  textarea.spellcheck = false;
  textarea.value = options.value || "";
  textarea.setAttribute("aria-label", "Code editor");
  wrap.append(textarea);
  parent.innerHTML = "";
  parent.append(wrap);

  let suppress = false;
  let onRun = options.onRun;
  const changeHandler = () => {
    if (!suppress && typeof options.onChange === "function") options.onChange(textarea.value);
  };
  textarea.addEventListener("input", changeHandler);
  const keyHandler = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      if (typeof onRun === "function") onRun();
      return;
    }
    const value = textarea.value;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    if (event.key === "Enter" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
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

  return {
    kind: "fallback",
    getValue: () => textarea.value,
    setValue(value) {
      suppress = true;
      textarea.value = value;
      suppress = false;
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
      textarea.removeEventListener("keydown", keyHandler);
      wrap.remove();
    },
  };
}

export async function createCodeEditor({ parent, value = "", theme = "light", onChange = null, onRun = null } = {}) {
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
      placeholder("Write your solution here…"),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !suppress && typeof onChange === "function") onChange(update.state.doc.toString());
      }),
    ];

    parent.innerHTML = "";
    const editor = new EditorView({ doc: value, extensions, parent });
    const root = parent.querySelector(".cm-editor");
    if (root) root.classList.add("algoverse-editor", "exiomate-editor");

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
        editor.destroy();
      },
    };
  } catch (error) {
    console.warn("EXIOMATE: falling back to plain editor.", error);
    return createFallback(parent, { value, onChange, onRun });
  }
}

export function languageLabel(language) {
  return { python: "Python", javascript: "JavaScript", java: "Java", c: "C" }[language] || "Python";
}
