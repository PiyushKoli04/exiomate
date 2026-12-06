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

function createFallback(parent, options) {
  const wrap = document.createElement("div");
  wrap.className = "code-fallback";
  const textarea = document.createElement("textarea");
  textarea.spellcheck = false;
  textarea.value = options.value || "";
  textarea.setAttribute("aria-label", "Code editor");
  const note = document.createElement("div");
  note.className = "editor-fallback-note";
  note.textContent = "Plain editor active — the enhanced editor could not load.";
  wrap.append(textarea, note);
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
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value = `${textarea.value.slice(0, start)}    ${textarea.value.slice(end)}`;
      textarea.selectionStart = textarea.selectionEnd = start + 4;
      changeHandler();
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
    const { Compartment, StateEffect, StateField } = state;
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

    const extensions = [
      base.basicSetup,
      python.python(),
      themeCompartment.of(themeFor(theme)),
      execLineField,
      placeholder("Write your solution here…"),
      keymap.of([
        {
          key: "Mod-Enter",
          preventDefault: true,
          run: () => {
            if (typeof runHandler === "function") runHandler();
            return true;
          },
        },
      ]),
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
