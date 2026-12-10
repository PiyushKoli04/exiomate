/* EXIOMATE Python subset interpreter.
 * Executes a practical LeetCode-style subset of Python in the browser and emits
 * Universal Execution Trace events for the visualization engines.
 *
 * Supported: def, nested defs, lambda, if/elif/else, while, for, break,
 * continue, return, imports (heapq, collections), lists, dicts, sets, tuples,
 * slices, list/dict/set comprehensions, f-strings, and str.format.
 * Classes are NOT supported.
 */

export class PyError extends Error {
  constructor(message, line = 0, kind = "runtime", pyType = null) {
    super(message);
    this.name = kind === "parse" ? "PythonSyntaxError" : "PythonRuntimeError";
    this.line = line;
    this.kind = kind;
    this.pyType = pyType || PyError.inferType(message, kind);
  }

  static inferType(message, kind) {
    if (kind === "parse") return "SyntaxError";
    const match = /^([A-Za-z]+Error):/.exec(String(message || ""));
    return match ? match[1] : "RuntimeError";
  }
}

const KEYWORDS = new Set([
  "def", "return", "if", "elif", "else", "while", "for", "in", "and", "or",
  "not", "is", "None", "True", "False", "pass", "break", "continue", "import",
  "from", "as", "global", "nonlocal", "lambda", "class",
  "try", "except", "finally", "raise", "yield",
]);

const OPERATORS = [
  "**=", "//=", "<<=", ">>=", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=",
  "%=", "^=", "&=", "|=", "->", "**", "//", "<<", ">>", "+", "-", "*", "/",
  "%", "<", ">", "=", "(", ")", "[", "]", "{", "}", ",", ":", ".", "^", "&",
  "|", "~", "@",
];

const AUGMENTED = {
  "+=": "+",
  "-=": "-",
  "*=": "*",
  "/=": "/",
  "//=": "//",
  "%=": "%",
  "**=": "**",
  "^=": "^",
  "&=": "&",
  "|=": "|",
  "<<=": "<<",
  ">>=": ">>",
};

const POINTER_NAMES = new Set([
  "i", "j", "k", "left", "right", "low", "high", "mid", "lo", "hi", "start",
  "end", "slow", "fast", "current", "index", "idx", "reach", "row", "col",
]);

const ASSIGN_KEYWORDS = new Set(["return", "pass", "break", "continue", "import", "from", "def", "if", "elif", "else", "while", "for"]);

function normalizeNumber(text) {
  const clean = text.replace(/_/g, "");
  if (/^0[xX]/.test(clean)) return parseInt(clean.slice(2), 16);
  if (/^0[bB]/.test(clean)) return parseInt(clean.slice(2), 2);
  if (/^0[oO]/.test(clean)) return parseInt(clean.slice(2), 8);
  return Number(clean);
}

function stripTripleQuoted(source) {
  return source.replace(/([fFrR]{0,2})("""|''')([\s\S]*?)\2/g, (match, prefix, delim, inner) => {
    const newlines = (match.match(/\n/g) || []).length;
    const lower = (prefix || "").toLowerCase();
    const cleanPrefix = lower.includes("f") ? "f" : "";
    const text = lower.includes("r") ? inner.replace(/\\/g, "\\\\") : inner;
    return cleanPrefix + JSON.stringify(text) + "\n".repeat(newlines);
  });
}

export function sanitizeSource(source) {
  let code = String(source || "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
  code = stripTripleQuoted(code);
  code = code.replace(
    /^([ \t]*)([A-Za-z_][A-Za-z0-9_]*)[ \t]*:[ \t]*[A-Za-z_][A-Za-z0-9_.\[\], |]*[ \t]*=[ \t]*/gm,
    "$1$2 = "
  );
  code = code.replace(
    /^([ \t]*)([A-Za-z_][A-Za-z0-9_]*)[ \t]*:[ \t]*[A-Za-z_][A-Za-z0-9_.\[\], |]*[ \t]*$/gm,
    "$1$2 = None"
  );
  return code;
}

function lineDepthDelta(line) {
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "#") break;
    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === "(" || ch === "[" || ch === "{") {
      depth += 1;
    } else if (ch === ")" || ch === "]" || ch === "}") {
      depth -= 1;
    }
  }
  return depth;
}

function buildLogicalLines(source) {
  const rawLines = source.split("\n");
  const logical = [];
  let buffer = null;
  let depth = 0;

  for (let index = 0; index < rawLines.length; index += 1) {
    const raw = rawLines[index];
    const trimmed = raw.trim();
    if (!buffer) {
      if (trimmed === "" || trimmed.startsWith("#")) continue;
      const indent = raw.match(/^ */)[0].length;
      buffer = {
        indent,
        line: index + 1,
        parts: [raw.slice(indent)],
      };
      depth = lineDepthDelta(raw);
    } else {
      buffer.parts.push(trimmed);
      depth += lineDepthDelta(raw);
    }

    if (depth <= 0) {
      logical.push({ ...buffer, text: buffer.parts.join(" ") });
      buffer = null;
      depth = 0;
    }
  }

  if (buffer) {
    throw new PyError("Unclosed bracket or parenthesis at end of file", buffer.line, "parse");
  }
  return logical;
}

function stringPrefixInfo(word) {
  const prefix = String(word || "").toLowerCase();
  if (!["r", "u", "b", "f", "fr", "rf", "br", "rb"].includes(prefix)) return null;
  return { raw: prefix.includes("r"), fstring: prefix.includes("f") };
}

function readQuotedString(text, start, raw = false) {
  const quote = text[start];
  let i = start + 1;
  let value = "";
  while (i < text.length) {
    const c = text[i];
    if (c === "\\") {
      const next = text[i + 1];
      if (next === undefined) {
        value += "\\";
        i += 1;
        continue;
      }
      if (raw) {
        value += c + next;
      } else {
        const escapes = {
          n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", "0": "\0",
          "\\": "\\", "'": "'", '"': '"',
        };
        value += escapes[next] !== undefined ? escapes[next] : next;
      }
      i += 2;
      continue;
    }
    if (c === quote) return { value, end: i + 1, closed: true };
    value += c;
    i += 1;
  }
  return { value, end: i, closed: false };
}

function tokenizeText(text, line, target) {
  let i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (ch === " " || ch === "\t") {
      i += 1;
      continue;
    }
    if (ch === "#") break;

    if (ch === "'" || ch === '"') {
      const parsed = readQuotedString(text, i, false);
      if (!parsed.closed) throw new PyError("Unterminated string literal", line, "parse");
      target.push({ type: "STRING", value: parsed.value, line });
      i = parsed.end;
      continue;
    }

    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < n && /[A-Za-z0-9_]/.test(text[i])) i += 1;
      const word = text.slice(start, i);
      const prefix = stringPrefixInfo(word);
      if (prefix && (text[i] === '"' || text[i] === "'")) {
        const parsed = readQuotedString(text, i, prefix.raw);
        if (!parsed.closed) throw new PyError("Unterminated string literal", line, "parse");
        target.push({ type: "STRING", value: parsed.value, line, fstring: prefix.fstring });
        i = parsed.end;
        continue;
      }
      target.push({ type: "NAME", value: word, line });
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(text[i + 1] || ""))) {
      const start = i;
      if (text[i] === "0" && /[xXbBoO]/.test(text[i + 1] || "")) {
        i += 2;
        while (i < n && /[0-9a-fA-F_]/.test(text[i])) i += 1;
      } else {
        while (i < n && /[0-9_.]/.test(text[i])) i += 1;
        if (text[i] === "e" || text[i] === "E") {
          i += 1;
          if (text[i] === "+" || text[i] === "-") i += 1;
          while (i < n && /[0-9]/.test(text[i])) i += 1;
        }
      }
      target.push({ type: "NUMBER", value: normalizeNumber(text.slice(start, i)), line });
      continue;
    }

    let matched = null;
    for (const op of OPERATORS) {
      if (text.startsWith(op, i)) {
        matched = op;
        break;
      }
    }
    if (!matched) {
      throw new PyError(`Unexpected character '${ch}'`, line, "parse");
    }
    target.push({ type: "OP", value: matched, line });
    i += matched.length;
  }
}

export function tokenizeProgram(source) {
  const code = sanitizeSource(source);
  const logicalLines = buildLogicalLines(code);
  const tokens = [];
  const indentStack = [0];

  for (const logical of logicalLines) {
    if (logical.indent > indentStack[indentStack.length - 1]) {
      indentStack.push(logical.indent);
      tokens.push({ type: "INDENT", value: "<indent>", line: logical.line });
    } else if (logical.indent < indentStack[indentStack.length - 1]) {
      while (logical.indent < indentStack[indentStack.length - 1]) {
        indentStack.pop();
        tokens.push({ type: "DEDENT", value: "<dedent>", line: logical.line });
      }
      if (logical.indent !== indentStack[indentStack.length - 1]) {
        throw new PyError("Indentation does not match any outer level", logical.line, "parse");
      }
    }
    tokenizeText(logical.text, logical.line, tokens);
    tokens.push({ type: "NEWLINE", value: "<newline>", line: logical.line });
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: "DEDENT", value: "<dedent>", line: tokens.length ? tokens[tokens.length - 1].line : 1 });
  }
  tokens.push({ type: "EOF", value: "<eof>", line: tokens.length ? tokens[tokens.length - 1].line : 1 });
  return tokens;
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  peek(offset = 0) {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  next() {
    return this.tokens[this.pos++];
  }

  at(value) {
    const token = this.peek();
    if (!token) return false;
    if (token.type === "OP" || token.type === "NAME") return token.value === value;
    if (["NEWLINE", "INDENT", "DEDENT", "EOF"].includes(token.type)) return token.value === value;
    return false;
  }

  atType(type) {
    return this.peek().type === type;
  }

  eat(value) {
    if (this.at(value)) {
      this.pos += 1;
      return true;
    }
    return false;
  }

  expect(value, message = null) {
    if (!this.at(value)) {
      const token = this.peek();
      throw new PyError(
        message || `Expected '${value}' but found '${token.value}'`,
        token.line,
        "parse"
      );
    }
    return this.next();
  }

  expectName() {
    const token = this.peek();
    if (token.type !== "NAME") {
      throw new PyError(`Expected a name but found '${token.value}'`, token.line, "parse");
    }
    this.pos += 1;
    return token.value;
  }

  skipNewlines() {
    while (this.atType("NEWLINE")) this.pos += 1;
  }

  parseModule() {
    const body = [];
    while (!this.atType("EOF")) {
      this.skipNewlines();
      if (this.atType("EOF")) break;
      if (this.atType("DEDENT")) {
        throw new PyError("Unexpected dedent", this.peek().line, "parse");
      }
      body.push(this.parseStatement());
      this.skipNewlines();
    }
    return { type: "Module", body };
  }

  parseStatement() {
    if (this.at("@")) {
      const decorators = [];
      while (this.eat("@")) {
        decorators.push(this.parseExpression());
        this.skipNewlines();
      }
      const target = this.parseStatement();
      target.decorators = decorators;
      return target;
    }
    const token = this.peek();
    if (token.type === "NAME") {
      switch (token.value) {
        case "def":
          return this.parseFunctionDef();
        case "class":
          return this.parseClassDef();
        case "if":
          return this.parseIf();
        case "while":
          return this.parseWhile();
        case "for":
          return this.parseFor();
        case "try":
          return this.parseTry();
        case "raise":
          return this.parseRaise();
        case "yield":
          return this.parseYield();
        case "return":
          return this.parseReturn();
        case "pass": {
          this.next();
          return { type: "Pass", line: token.line };
        }
        case "break": {
          this.next();
          return { type: "Break", line: token.line };
        }
        case "continue": {
          this.next();
          return { type: "Continue", line: token.line };
        }
        case "import":
        case "from":
          return this.parseImport();
        case "global":
        case "nonlocal": {
          this.next();
          while (!this.atType("NEWLINE") && !this.atType("EOF")) this.next();
          return { type: "Pass", line: token.line };
        }
        default:
          break;
      }
    }
    return this.parseSimpleStatement();
  }

  parseSuite() {
    this.expect(":");
    if (this.atType("NEWLINE")) {
      this.skipNewlines();
      if (!this.atType("INDENT")) {
        throw new PyError("Expected an indented block", this.peek().line, "parse");
      }
      this.next();
      const body = [];
      while (!this.atType("DEDENT") && !this.atType("EOF")) {
        this.skipNewlines();
        if (this.atType("DEDENT") || this.atType("EOF")) break;
        body.push(this.parseStatement());
        this.skipNewlines();
      }
      if (this.atType("DEDENT")) this.next();
      if (body.length === 0) {
        throw new PyError("Expecting at least one statement in block", this.peek().line, "parse");
      }
      return body;
    }
    const body = [this.parseStatement()];
    return body;
  }

  parseFunctionDef() {
    const line = this.next().line;
    const name = this.expectName();
    this.expect("(");
    const params = [];
    let seenVarargs = false;
    if (!this.at(")")) {
      while (true) {
        const paramToken = this.peek();
        let kind = "normal";
        if (this.eat("**")) {
          kind = "kwargs";
        } else if (this.eat("*")) {
          kind = "varargs";
          seenVarargs = true;
        } else if (seenVarargs) {
          kind = "kwonly";
        }
        const paramName = this.expectName();
        let defaultValue = null;
        if (this.eat(":")) this.skipTypeUntil([",", ")"]);
        if ((kind === "normal" || kind === "kwonly") && this.eat("=")) defaultValue = this.parseExpression();
        params.push({ name: paramName, default: defaultValue, kind, line: paramToken.line });
        if (!this.eat(",")) break;
        if (this.at(")")) break;
      }
    }
    this.expect(")");
    if (this.at("->")) {
      this.next();
      this.skipUntilColon();
    }
    const body = this.parseSuite();
    return { type: "FunctionDef", name, params, body, line };
  }

  parseClassDef() {
    const line = this.next().line;
    const name = this.expectName();
    let base = null;
    if (this.eat("(")) {
      if (!this.at(")")) {
        base = this.parseExpression();
        while (this.eat(",")) {
          if (this.at(")")) break;
          this.parseExpression();
        }
      }
      this.expect(")");
    }
    const body = this.parseSuite();
    return { type: "ClassDef", name, base, body, line };
  }

  parseTry() {
    const line = this.next().line;
    const body = this.parseSuite();
    const handlers = [];
    while (this.at("except")) {
      const hLine = this.next().line;
      let excType = null;
      let asName = null;
      if (!this.at(":")) {
        excType = this.expectName();
        if (this.eat("as")) asName = this.expectName();
      }
      const handlerBody = this.parseSuite();
      handlers.push({ excType, asName, body: handlerBody, line: hLine });
    }
    let orelse = [];
    if (this.at("else")) {
      this.next();
      orelse = this.parseSuite();
    }
    let finalbody = [];
    if (this.at("finally")) {
      this.next();
      finalbody = this.parseSuite();
    }
    return { type: "Try", body, handlers, orelse, finalbody, line };
  }

  parseRaise() {
    const line = this.next().line;
    if (this.atType("NEWLINE") || this.atType("EOF") || this.atType("DEDENT")) {
      return { type: "Raise", value: null, line };
    }
    const value = this.parseExpression();
    return { type: "Raise", value, line };
  }

  parseYield() {
    const line = this.next().line;
    if (this.atType("NEWLINE") || this.atType("EOF") || this.atType("DEDENT")) {
      return { type: "Yield", value: null, line };
    }
    const value = this.parseTupleExpression();
    return { type: "Yield", value, line };
  }

  skipTypeUntil(stopValues) {
    let depth = 0;
    while (!this.atType("EOF") && !this.atType("NEWLINE")) {
      const token = this.peek();
      if (token.type === "OP") {
        if (token.value === "[" || token.value === "(" || token.value === "{") depth += 1;
        if (token.value === "]" || token.value === ")" || token.value === "}") {
          if (depth === 0 && stopValues.includes(token.value)) return;
          depth -= 1;
        }
      }
      if (depth === 0 && stopValues.includes(token.value)) return;
      this.next();
    }
  }

  skipUntilColon() {
    let depth = 0;
    while (!this.atType("EOF") && !this.atType("NEWLINE")) {
      const token = this.peek();
      if (token.value === ":" && depth === 0) return;
      if (token.type === "OP") {
        if (token.value === "[" || token.value === "(" || token.value === "{") depth += 1;
        if (token.value === "]" || token.value === ")" || token.value === "}") depth -= 1;
      }
      this.next();
    }
  }

  parseIf() {
    const line = this.next().line;
    const test = this.parseExpression();
    const body = this.parseSuite();
    let orelse = [];
    if (this.at("elif")) {
      orelse = [this.parseIfFromElif()];
    } else if (this.at("else")) {
      this.next();
      orelse = this.parseSuite();
    }
    return { type: "If", test, body, orelse, line };
  }

  parseIfFromElif() {
    const line = this.next().line;
    const test = this.parseExpression();
    const body = this.parseSuite();
    let orelse = [];
    if (this.at("elif")) {
      orelse = [this.parseIfFromElif()];
    } else if (this.at("else")) {
      this.next();
      orelse = this.parseSuite();
    }
    return { type: "If", test, body, orelse, line };
  }

  parseWhile() {
    const line = this.next().line;
    const test = this.parseExpression();
    const body = this.parseSuite();
    return { type: "While", test, body, line };
  }

  parseFor() {
    const line = this.next().line;
    let target;
    if (this.eat("(")) {
      const elements = [];
      while (!this.at(")")) {
        elements.push({ type: "Name", name: this.expectName(), line: this.peek().line });
        if (!this.eat(",")) break;
      }
      this.expect(")");
      target = { type: "Tuple", elements, line };
    } else {
      const first = { type: "Name", name: this.expectName(), line: this.peek().line };
      if (this.at(",")) {
        const elements = [first];
        while (this.eat(",")) {
          if (this.at("in")) break;
          elements.push({ type: "Name", name: this.expectName(), line: this.peek().line });
        }
        target = { type: "Tuple", elements, line };
      } else {
        target = first;
      }
    }
    this.expect("in");
    const iterable = this.parseExpression();
    const body = this.parseSuite();
    return { type: "For", target, iterable, body, line };
  }

  parseReturn() {
    const line = this.next().line;
    if (this.atType("NEWLINE") || this.atType("EOF") || this.atType("DEDENT")) {
      return { type: "Return", value: null, line };
    }
    const value = this.parseTupleExpression();
    return { type: "Return", value, line };
  }

  parseImport() {
    const line = this.peek().line;
    if (this.at("from")) {
      this.next();
      let module = this.expectName();
      while (this.eat(".")) module += "." + this.expectName();
      this.expect("import");
      const names = [];
      while (true) {
        const imported = this.expectName();
        let alias = imported;
        if (this.at("as")) {
          this.next();
          alias = this.expectName();
        }
        names.push({ name: imported, alias });
        if (!this.eat(",")) break;
      }
      return { type: "Import", module, names, from: true, line };
    }
    this.next();
    const names = [];
    while (true) {
      let module = this.expectName();
      while (this.eat(".")) module += "." + this.expectName();
      let alias = module.split(".").pop();
      if (this.at("as")) {
        this.next();
        alias = this.expectName();
      }
      names.push({ name: module, alias });
      if (!this.eat(",")) break;
    }
    return { type: "Import", module: null, names, from: false, line };
  }

  parseSimpleStatement() {
    const startToken = this.peek();
    const expression = this.parseTupleExpression();

    if (this.at(":")) {
      this.next();
      this.skipTypeUntil(["=", "<newline>"]);
    }

    if (this.at("=")) {
      const targets = [];
      const firstTargets = this.targetsFromExpression(expression);
      const unpack = expression.type === "Tuple";
      targets.push(...firstTargets);
      let value = null;
      while (this.eat("=")) {
        const right = this.parseTupleExpression();
        if (this.at("=")) {
          targets.push(...this.targetsFromExpression(right));
        } else {
          value = right;
          break;
        }
      }
      if (!value) {
        throw new PyError("Missing right-hand side in assignment", this.peek().line, "parse");
      }
      return { type: "Assign", targets, value, unpack, line: startToken.line };
    }

    const opToken = this.peek();
    if (opToken.type === "OP" && AUGMENTED[opToken.value]) {
      this.next();
      const value = this.parseTupleExpression();
      return {
        type: "AugAssign",
        target: expression,
        op: AUGMENTED[opToken.value],
        value,
        line: startToken.line,
      };
    }

    return { type: "ExprStmt", expression, line: startToken.line };
  }

  targetsFromExpression(expression) {
    if (expression.type === "Tuple") return expression.elements;
    return [expression];
  }

  parseTupleExpression() {
    const first = this.parseExpression();
    if (!this.at(",")) return first;
    const elements = [first];
    while (this.eat(",")) {
      const peeked = this.peek();
      const stop = peeked.type === "OP" || peeked.type === "NEWLINE" || peeked.type === "DEDENT" || peeked.type === "EOF";
      if (stop && ["NEWLINE", "DEDENT", "EOF", ")", "]", "}", ":", "="].includes(peeked.value)) break;
      elements.push(this.parseExpression());
    }
    return { type: "Tuple", elements, line: first.line };
  }

  parseExpression() {
    if (this.at("lambda")) return this.parseLambda();
    const body = this.parseOr();
    if (this.at("if")) {
      this.next();
      const test = this.parseOr();
      this.expect("else");
      const orelse = this.parseExpression();
      return { type: "IfExp", test, body, orelse, line: body.line };
    }
    return body;
  }

  parseLambda() {
    const line = this.next().line;
    const params = [];
    if (!this.at(":")) {
      while (true) {
        const paramToken = this.peek();
        const name = this.expectName();
        let defaultValue = null;
        if (this.eat("=")) defaultValue = this.parseExpression();
        params.push({ name, default: defaultValue, line: paramToken.line });
        if (!this.eat(",")) break;
      }
    }
    this.expect(":");
    const body = this.parseExpression();
    return { type: "Lambda", params, body, line };
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.at("or")) {
      this.next();
      const right = this.parseAnd();
      left = { type: "BoolOp", op: "or", values: [left, right], line: left.line };
    }
    return left;
  }

  parseAnd() {
    let left = this.parseNot();
    while (this.at("and")) {
      this.next();
      const right = this.parseNot();
      left = { type: "BoolOp", op: "and", values: [left, right], line: left.line };
    }
    return left;
  }

  parseNot() {
    if (this.at("not")) {
      const line = this.next().line;
      return { type: "UnaryOp", op: "not", expression: this.parseNot(), line };
    }
    return this.parseComparison();
  }

  parseComparison() {
    const first = this.parseBitOr();
    const comparisons = [];
    while (true) {
      let op = null;
      const cur = this.peek();
      if (cur.type === "OP" && ["==", "!=", "<", "<=", ">", ">="].includes(cur.value)) {
        op = this.next().value;
      } else if (this.at("in")) {
        this.next();
        op = "in";
      } else if (this.at("is")) {
        this.next();
        if (this.at("not")) {
          this.next();
          op = "is not";
        } else {
          op = "is";
        }
      } else if (this.at("not") && this.peek(1).type === "NAME" && this.peek(1).value === "in") {
        this.next();
        this.next();
        op = "not in";
      }
      if (!op) break;
      const right = this.parseBitOr();
      comparisons.push({ op, right });
    }
    if (!comparisons.length) return first;
    return { type: "Compare", first, comparisons, line: first.line };
  }

  parseBitOr() {
    let left = this.parseBitXor();
    while (this.at("|")) {
      this.next();
      const right = this.parseBitXor();
      left = { type: "BinOp", op: "|", left, right, line: left.line };
    }
    return left;
  }

  parseBitXor() {
    let left = this.parseBitAnd();
    while (this.at("^")) {
      this.next();
      const right = this.parseBitAnd();
      left = { type: "BinOp", op: "^", left, right, line: left.line };
    }
    return left;
  }

  parseBitAnd() {
    let left = this.parseShift();
    while (this.at("&")) {
      this.next();
      const right = this.parseShift();
      left = { type: "BinOp", op: "&", left, right, line: left.line };
    }
    return left;
  }

  parseShift() {
    let left = this.parseAdd();
    while (this.at("<<") || this.at(">>")) {
      const op = this.next().value;
      const right = this.parseAdd();
      left = { type: "BinOp", op, left, right, line: left.line };
    }
    return left;
  }

  parseAdd() {
    let left = this.parseMul();
    while (this.at("+") || this.at("-")) {
      const op = this.next().value;
      const right = this.parseMul();
      left = { type: "BinOp", op, left, right, line: left.line };
    }
    return left;
  }

  parseMul() {
    let left = this.parseUnary();
    while (this.peek().type === "OP" && ["*", "/", "//", "%"].includes(this.peek().value)) {
      const op = this.next().value;
      const right = this.parseUnary();
      left = { type: "BinOp", op, left, right, line: left.line };
    }
    return left;
  }

  parseUnary() {
    const tok = this.peek();
    if (tok.type === "OP" && ["+", "-", "~"].includes(tok.value)) {
      const token = this.next();
      return { type: "UnaryOp", op: token.value, expression: this.parseUnary(), line: token.line };
    }
    return this.parsePower();
  }

  parsePower() {
    const left = this.parsePostfix();
    if (this.at("**")) {
      this.next();
      const right = this.parseUnary();
      return { type: "BinOp", op: "**", left, right, line: left.line };
    }
    return left;
  }

  parsePostfix() {
    let value = this.parsePrimary();
    while (true) {
      if (this.at("(")) {
        const line = this.next().line;
        const args = [];
        const kwargs = [];
        let closedByComp = false;
        while (!this.at(")")) {
          if (this.peek().type === "NAME" && this.peek(1).value === "=") {
            const name = this.next().value;
            this.next();
            const argValue = this.parseExpression();
            kwargs.push({ name, value: argValue });
          } else {
            const argValue = this.parseExpression();
            if (args.length === 0 && kwargs.length === 0 && this.at("for")) {
              args.push(this.parseComprehension("GenExp", { element: argValue }, line, ")"));
              closedByComp = true;
              break;
            }
            args.push(argValue);
          }
          if (!this.eat(",")) break;
        }
        if (!closedByComp) this.expect(")");
        value = { type: "Call", callee: value, args, kwargs, line };
      } else if (this.at("[")) {
        const line = this.next().line;
        if (this.at(":")) {
          this.next();
          let stop = null;
          let step = null;
          if (!this.at("]") && !this.at(":")) stop = this.parseExpression();
          if (this.eat(":")) {
            if (!this.at("]")) step = this.parseExpression();
          }
          this.expect("]");
          value = { type: "Subscript", object: value, index: null, slice: { start: null, stop, step }, line };
        } else {
          const index = this.parseExpression();
          if (this.eat(":")) {
            let stop = null;
            let step = null;
            if (!this.at("]") && !this.at(":")) stop = this.parseExpression();
            if (this.eat(":")) {
              if (!this.at("]")) step = this.parseExpression();
            }
            this.expect("]");
            value = { type: "Subscript", object: value, index: null, slice: { start: index, stop, step }, line };
          } else {
            this.expect("]");
            value = { type: "Subscript", object: value, index, slice: null, line };
          }
        }
      } else if (this.at(".")) {
        this.next();
        const attr = this.expectName();
        value = { type: "Attribute", object: value, attr, line: value.line };
      } else {
        break;
      }
    }
    return value;
  }

  parsePrimary() {
    const token = this.peek();
    if (token.type === "NUMBER" || token.type === "STRING") {
      this.next();
      if (token.type === "STRING" && token.fstring) return this.parseFString(token);
      return { type: "Literal", value: token.value, line: token.line };
    }
    if (token.type === "NAME") {
      if (token.value === "True" || token.value === "False" || token.value === "None") {
        this.next();
        return {
          type: "Literal",
          value: token.value === "None" ? null : token.value === "True",
          line: token.line,
        };
      }
      if (["and", "or", "not", "in", "is", "if", "else", "for", "while", "return"].includes(token.value)) {
        throw new PyError(`Unexpected keyword '${token.value}' in expression`, token.line, "parse");
      }
      this.next();
      return { type: "Name", name: token.value, line: token.line };
    }
    if (this.eat("(")) {
      const line = token.line;
      if (this.eat(")")) return { type: "Tuple", elements: [], line };
      const first = this.parseExpression();
      if (this.at("for")) return this.parseComprehension("GenExp", { element: first }, line, ")");
      if (!this.at(",")) {
        this.expect(")");
        return first;
      }
      const elements = [first];
      while (this.eat(",")) {
        const peeked = this.peek();
        if (peeked.value === ")") break;
        elements.push(this.parseExpression());
      }
      this.expect(")");
      return { type: "Tuple", elements, line };
    }
    if (this.eat("[")) {
      const line = token.line;
      if (this.eat("]")) return { type: "List", elements: [], line };
      const first = this.parseExpression();
      if (this.at("for")) return this.parseComprehension("ListComp", { element: first }, line, "]");
      const elements = [first];
      while (this.eat(",")) {
        if (this.at("]")) break;
        elements.push(this.parseExpression());
      }
      this.expect("]");
      return { type: "List", elements, line };
    }
    if (this.eat("{")) {
      const line = token.line;
      if (this.eat("}")) return { type: "Dict", entries: [], line };
      const first = this.parseExpression();
      if (this.eat(":")) {
        const value = this.parseExpression();
        if (this.at("for")) {
          return this.parseComprehension("DictComp", { key: first, value }, line, "}");
        }
        const entries = [{ key: first, value }];
        while (this.eat(",")) {
          if (this.at("}")) break;
          const key = this.parseExpression();
          this.expect(":");
          const val = this.parseExpression();
          entries.push({ key, value: val });
        }
        this.expect("}");
        return { type: "Dict", entries, line };
      }
      if (this.at("for")) return this.parseComprehension("SetComp", { element: first }, line, "}");
      const elements = [first];
      while (this.eat(",")) {
        if (this.at("}")) break;
        elements.push(this.parseExpression());
      }
      this.expect("}");
      return { type: "Set", elements, line };
    }
    throw new PyError(`Unexpected token '${token.value}'`, token.line, "parse");
  }

  parseComprehension(kind, parts, line, terminator) {
    const generators = [];
    while (this.eat("for")) {
      const target = this.parseComprehensionTarget();
      this.expect("in");
      const iter = this.parseOr();
      const ifs = [];
      while (this.eat("if")) ifs.push(this.parseOr());
      generators.push({ target, iter, ifs, line: target.line || line });
    }
    this.expect(terminator);
    return { type: kind, ...parts, generators, line };
  }

  parseComprehensionTarget() {
    const parseName = () => {
      const token = this.peek();
      return { type: "Name", name: this.expectName(), line: token.line };
    };
    if (this.eat("(")) {
      const elements = [];
      while (!this.at(")")) {
        elements.push(parseName());
        if (!this.eat(",")) break;
      }
      this.expect(")");
      return { type: "Tuple", elements, line: elements[0]?.line || this.peek().line };
    }
    const first = parseName();
    if (!this.at(",")) return first;
    const elements = [first];
    while (this.eat(",")) {
      if (this.at("in")) break;
      elements.push(parseName());
    }
    return { type: "Tuple", elements, line: first.line };
  }

  parseFString(token) {
    const line = token.line;
    const text = token.value;
    const parts = [];
    let literal = "";
    const flush = () => {
      if (literal) {
        parts.push({ type: "text", value: literal });
        literal = "";
      }
    };
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === "{" && text[i + 1] === "{") {
        literal += "{";
        i += 2;
        continue;
      }
      if (ch === "}" && text[i + 1] === "}") {
        literal += "}";
        i += 2;
        continue;
      }
      if (ch === "}") {
        throw new PyError("Single '}' is not allowed in an f-string", line, "parse");
      }
      if (ch !== "{") {
        literal += ch;
        i += 1;
        continue;
      }
      flush();
      let depth = 0;
      let quote = null;
      let escaped = false;
      let end = -1;
      for (let j = i + 1; j < text.length; j += 1) {
        const c = text[j];
        if (quote) {
          if (escaped) escaped = false;
          else if (c === "\\") escaped = true;
          else if (c === quote) quote = null;
          continue;
        }
        if (c === "'" || c === '"') {
          quote = c;
          continue;
        }
        if (c === "(" || c === "[" || c === "{") {
          depth += 1;
          continue;
        }
        if (c === ")" || c === "]" || c === "}") {
          if (depth === 0 && c === "}") {
            end = j;
            break;
          }
          depth -= 1;
        }
      }
      if (end === -1) throw new PyError("Unterminated f-string expression", line, "parse");
      parts.push(this.parseFStringField(text.slice(i + 1, end), line));
      i = end + 1;
    }
    flush();
    return { type: "FString", parts, line };
  }

  parseFStringField(content, line) {
    let expressionText = content;
    let conversion = null;
    let formatSpec = "";
    let depth = 0;
    let quote = null;
    let escaped = false;
    for (let i = 0; i < content.length; i += 1) {
      const ch = content[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === "'" || ch === '"') {
        quote = ch;
        continue;
      }
      if (ch === "(" || ch === "[" || ch === "{") {
        depth += 1;
        continue;
      }
      if (ch === ")" || ch === "]" || ch === "}") {
        depth -= 1;
        continue;
      }
      if (depth === 0 && ch === "!" && content[i + 1] !== "=") {
        const candidate = content[i + 1] || "";
        if (!["r", "s", "a"].includes(candidate)) {
          throw new PyError("Invalid f-string conversion", line, "parse");
        }
        expressionText = content.slice(0, i);
        conversion = candidate;
        const rest = content.slice(i + 2);
        if (rest.startsWith(":")) formatSpec = rest.slice(1);
        else if (rest) throw new PyError("Expected ':' after f-string conversion", line, "parse");
        break;
      }
      if (depth === 0 && ch === ":") {
        expressionText = content.slice(0, i);
        formatSpec = content.slice(i + 1);
        break;
      }
    }
    if (!expressionText.trim()) throw new PyError("Empty f-string expression", line, "parse");
    const tokens = [];
    tokenizeText(expressionText, line, tokens);
    tokens.push({ type: "EOF", value: "<eof>", line });
    const parser = new Parser(tokens);
    const expression = parser.parseExpression();
    parser.skipNewlines();
    if (!parser.atType("EOF")) throw new PyError("Invalid f-string expression", line, "parse");
    return { type: "Formatted", expression, conversion, formatSpec, line };
  }
}

/* ------------------------------------------------------------------ */
/* Python value wrappers                                               */
/* ------------------------------------------------------------------ */

class PyTuple {
  constructor(items) {
    this.items = items;
  }
}

class PyDict {
  constructor() {
    this.map = new Map();
  }
}

class PySet {
  constructor() {
    this.set = new Set();
  }
}

class PyDeque {
  constructor(items = []) {
    this.items = items.slice();
  }
}

class PyRange {
  constructor(start, stop, step) {
    this.start = start;
    this.stop = stop;
    this.step = step;
  }

  toArray() {
    const out = [];
    if (this.step > 0) {
      for (let value = this.start; value < this.stop; value += this.step) out.push(value);
    } else if (this.step < 0) {
      for (let value = this.start; value > this.stop; value += this.step) out.push(value);
    }
    return out;
  }
}

class PyFunction {
  constructor(name, params, body, closure, line) {
    this.name = name;
    this.params = params;
    this.body = body;
    this.closure = closure;
    this.line = line;
    this.defaults = {};
  }
}

class PyLambda {
  constructor(params, body, closure, line) {
    this.params = params;
    this.body = body;
    this.closure = closure;
    this.line = line;
    this.defaults = {};
  }
}

class PyBuiltin {
  constructor(name, fn) {
    this.name = name;
    this.fn = fn;
  }
}

class PyBoundMethod {
  constructor(receiver, name, receiverNode, fn = null, boundFirst = null) {
    this.receiver = receiver;
    this.name = name;
    this.receiverNode = receiverNode;
    this.fn = fn;
    this.boundFirst = boundFirst;
  }
}

class PyClass {
  constructor(name, base, classScope, methods = new Map(), attrs = new Map(), line = 0) {
    this.name = name;
    this.base = base;
    this.classScope = classScope;
    this.methods = methods;
    this.attrs = attrs;
    this.line = line;
  }

  lookupMethod(name) {
    if (this.methods.has(name)) return this.methods.get(name);
    return this.base ? this.base.lookupMethod(name) : null;
  }

  lookupAttr(name) {
    if (this.attrs.has(name)) return { found: true, value: this.attrs.get(name) };
    return this.base ? this.base.lookupAttr(name) : { found: false, value: undefined };
  }
}

class PyInstance {
  constructor(pyClass) {
    this.pyClass = pyClass;
    this.attrs = new Map();
  }
}

class PyIterator {
  constructor(items = []) {
    this.items = items;
    this.index = 0;
  }
}

class PyType {
  constructor(name, target = null) {
    this.name = name;
    this.target = target;
  }
}

class PyExceptionValue {
  constructor(pyType = "Exception", message = "") {
    this.pyType = pyType;
    this.message = message;
  }
}

function astContainsYield(nodes) {
  if (!Array.isArray(nodes)) return false;
  for (const node of nodes) {
    if (!node || typeof node !== "object") continue;
    if (node.type === "Yield") return true;
    if (node.type === "FunctionDef" || node.type === "ClassDef") continue;
    if (astContainsYield(node.body) || astContainsYield(node.orelse) || astContainsYield(node.finalbody)) return true;
    if (Array.isArray(node.handlers) && node.handlers.some((h) => astContainsYield(h.body))) return true;
  }
  return false;
}

class PyModule {
  constructor(name, members = {}) {
    this.name = name;
    this.members = members;
  }
}

class Scope {
  constructor(parent, name) {
    this.parent = parent;
    this.name = name || "<module>";
    this.vars = new Map();
  }

  get(name) {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.get(name);
    throw new PyError(`NameError: name '${name}' is not defined`);
  }

  has(name) {
    if (this.vars.has(name)) return true;
    return this.parent ? this.parent.has(name) : false;
  }

  set(name, value) {
    this.vars.set(name, value);
  }
}

class ReturnSignal extends Error {
  constructor(value) {
    super("return");
    this.value = value;
  }
}

class BreakSignal extends Error { }

class ContinueSignal extends Error { }

class StableDict {
  constructor() {
    this.map = new Map();
  }

  set(key, value) {
    this.map.set(hashKey(key), value);
  }

  get(key) {
    return this.map.get(hashKey(key));
  }

  has(key) {
    return this.map.has(hashKey(key));
  }

  delete(key) {
    this.map.delete(hashKey(key));
  }

  get size() {
    return this.map.size;
  }

  entries() {
    return Array.from(this.map.entries());
  }
}

function hashKey(value) {
  if (value && typeof value === "object") {
    if (value instanceof PyTuple) return "t:" + value.items.map(hashKey).join("\u0001");
    return "o:" + String(value);
  }
  return typeof value + ":" + String(value);
}

function decodeHashKey(key) {
  if (typeof key !== "string") return key;
  const separator = key.indexOf(":");
  if (separator === -1) return key;
  const prefix = key.slice(0, separator);
  const raw = key.slice(separator + 1);
  if (prefix === "number") return Number(raw);
  if (prefix === "boolean") return raw === "true";
  if (prefix === "string") return raw;
  return key;
}

function isNumber(value) {
  return typeof value === "number" && !Number.isNaN(value);
}

function truthy(value) {
  if (value === null || value === undefined) return false;
  if (value === false) return false;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") return value.length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (value instanceof PyTuple) return value.items.length > 0;
  if (value instanceof PyDict) return value.map.size > 0;
  if (value instanceof PySet) return value.set.size > 0;
  if (value instanceof PyDeque) return value.items.length > 0;
  if (value instanceof PyRange) return value.toArray().length > 0;
  return true;
}

function typeName(value) {
  if (value === null || value === undefined) return "NoneType";
  if (typeof value === "boolean") return "bool";
  if (typeof value === "number") return Number.isInteger(value) ? "int" : "float";
  if (typeof value === "string") return "str";
  if (Array.isArray(value)) return "list";
  if (value instanceof PyTuple) return "tuple";
  if (value instanceof PyDict) return "dict";
  if (value instanceof PySet) return "set";
  if (value instanceof PyDeque) return "deque";
  if (value instanceof PyRange) return "range";
  if (value instanceof PyFunction || value instanceof PyLambda) return "function";
  if (value instanceof PyClass || value instanceof PyType) return "type";
  if (value instanceof PyInstance) return value.pyClass.name;
  if (value instanceof PyIterator) return "iterator";
  if (value instanceof PyExceptionValue) return value.pyType;
  if (value instanceof PyBuiltin) return "builtin";
  if (value instanceof PyModule) return "module";
  return "object";
}

function pyEquals(a, b) {
  if (a === b) return true;
  if (a === null || b === null) return false;
  if ((a instanceof PyType || a instanceof PyBuiltin || a instanceof PyClass) && (b instanceof PyType || b instanceof PyBuiltin || b instanceof PyClass)) {
    return a.name && b.name && a.name === b.name;
  }
  if (typeof a === "number" && typeof b === "number") return a === b;
  if (typeof a !== typeof b) {
    if (typeof a === "number" && typeof b === "boolean") return a === (b ? 1 : 0);
    if (typeof b === "number" && typeof a === "boolean") return b === (a ? 1 : 0);
    return false;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) if (!pyEquals(a[i], b[i])) return false;
    return true;
  }
  if (a instanceof PyTuple && b instanceof PyTuple) {
    if (a.items.length !== b.items.length) return false;
    for (let i = 0; i < a.items.length; i += 1) if (!pyEquals(a.items[i], b.items[i])) return false;
    return true;
  }
  if (a instanceof PyDict && b instanceof PyDict) {
    if (a.map.size !== b.map.size) return false;
    for (const [key, value] of a.map.entries()) {
      if (!b.map.has(key) || !pyEquals(value, b.map.get(key))) return false;
    }
    return true;
  }
  if (a instanceof PySet && b instanceof PySet) {
    if (a.set.size !== b.set.size) return false;
    for (const value of a.set) if (!b.set.has(value)) return false;
    return true;
  }
  if (a instanceof PyDeque && b instanceof PyDeque) return pyEquals(a.items, b.items);
  return false;
}

function compareValues(a, b) {
  if (typeof a === "number" && typeof b === "number") return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === "string" && typeof b === "string") return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  if (a === null && b === null) return 0;
  if (a instanceof PyTuple && b instanceof PyTuple) return compareSequences(a.items, b.items);
  if (Array.isArray(a) && Array.isArray(b)) return compareSequences(a, b);
  throw new PyError(`Cannot compare ${typeName(a)} and ${typeName(b)}`);
}

function compareSequences(a, b) {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    const cmp = compareValues(a[i], b[i]);
    if (cmp !== 0) return cmp;
  }
  return a.length < b.length ? -1 : a.length > b.length ? 1 : 0;
}

function toPlain(value, options = {}) {
  const maxArray = options.maxArray || Infinity;
  if (value === undefined) return null;
  if (value === null || typeof value === "number" || typeof value === "string" || typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    const limit = Math.min(value.length, maxArray);
    const out = [];
    for (let i = 0; i < limit; i += 1) {
      out.push(toPlain(value[i], { maxArray: options.nestedMax || maxArray }));
    }
    return out;
  }
  if (value instanceof PyTuple) return toPlain(value.items, options);
  if (value instanceof PyDeque) return toPlain(value.items, options);
  if (value instanceof PyRange) return value.toArray();
  if (value instanceof PyDict) {
    const out = {};
    for (const [key, val] of value.map.entries()) out[String(decodeHashKey(key))] = toPlain(val, options);
    return out;
  }
  if (value instanceof PySet) return Array.from(value.set.values()).map((item) => toPlain(item, options));
  if (value instanceof PyIterator) return toPlain(value.items.slice(value.index), options);
  if (value instanceof PyClass) return `<class '${value.name}'>`;
  if (value instanceof PyType) return `<class '${value.name}'>`;
  if (value instanceof PyExceptionValue) return value.message;
  if (value instanceof PyInstance) {
    const entries = {};
    for (const [k, v] of value.attrs.entries()) entries[k] = toPlain(v, options);
    return { __class__: value.pyClass.name, ...entries };
  }
  if (value instanceof PyFunction) return `<function ${value.name}>`;
  if (value instanceof PyLambda) return "<function <lambda>>";
  if (value instanceof PyBuiltin) return `<builtin ${value.name}>`;
  if (value instanceof PyModule) return `<module ${value.name}>`;
  return String(value);
}

function fromPlain(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "string" || typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.map(fromPlain);
  if (typeof value === "object") {
    const dict = new PyDict();
    for (const [key, val] of Object.entries(value)) dict.map.set(hashKey(String(key)), fromPlain(val));
    return dict;
  }
  return value;
}

function cloneList(list) {
  return list.slice();
}

function nameFromNode(node) {
  return node && node.type === "Name" ? node.name : null;
}

export class Interpreter {
  constructor(options = {}) {
    this.collectEvents = options.collectEvents !== false;
    this.maxEvents = options.maxEvents || 1600;
    this.maxSteps = options.maxSteps || 250000;
    this.events = [];
    this.output = [];
    this.printBuffer = "";
    this.truncated = false;
    this.steps = 0;
    this.depth = 0;
    this.currentLine = 1;
    this.globalScope = null;
    this.recorderDisabled = !this.collectEvents;
    this.yieldStack = [];
    this.activeException = null;
    this.rngSeed = 42;
    this.builtins = this.createBuiltins();
  }

  emit(type, payload = {}, line = this.currentLine) {
    if (this.recorderDisabled) return;
    if (this.events.length >= this.maxEvents) {
      this.truncated = true;
      return;
    }
    this.events.push({ type, line, ...payload });
  }

  tick() {
    this.steps += 1;
    if (this.steps > this.maxSteps) {
      throw new PyError("Execution step limit reached. Check for an infinite loop.", this.currentLine);
    }
  }

  write(text) {
    this.output.push(text);
    this.emit("OUTPUT", { text });
  }

  run(code, { functionName = null, args = [] } = {}) {
    const tokens = tokenizeProgram(code);
    const ast = new Parser(tokens).parseModule();
    this.globalScope = new Scope(null, "<module>");
    for (const [name, value] of this.builtins.entries()) this.globalScope.set(name, value);
    this.execBlock(ast.body, this.globalScope);
    let result = null;
    if (functionName) {
      if (!this.globalScope.has(functionName)) {
        throw new PyError(`Function '${functionName}' was not defined`, 1);
      }
      const fn = this.globalScope.get(functionName);
      if (!(fn instanceof PyFunction)) {
        throw new PyError(`'${functionName}' is not a function`, fn.line || 1);
      }
      result = this.callUserFunction(fn, args.map(fromPlain), this.currentLine);
    }
    return {
      value: result,
      events: this.events,
      output: this.output,
      truncated: this.truncated,
      steps: this.steps,
    };
  }

  execBlock(statements, scope) {
    for (const statement of statements) this.execStatement(statement, scope);
  }

  execStatement(node, scope) {
    this.tick();
    this.currentLine = node.line || this.currentLine;
    this.emit("LINE", {}, this.currentLine);
    switch (node.type) {
      case "FunctionDef": {
        const fn = new PyFunction(node.name, node.params, node.body, scope, node.line);
        for (const param of node.params) {
          if (param.default) fn.defaults[param.name] = this.eval(param.default, scope);
        }
        if (Array.isArray(node.decorators)) {
          for (const dec of node.decorators) {
            const decName = nameFromNode(dec);
            if (decName === "staticmethod") fn.isStatic = true;
            if (decName === "classmethod") fn.isClassMethod = true;
          }
        }
        scope.set(node.name, fn);
        this.emit("VARIABLE_UPDATE", {
          name: node.name,
          value: `<function ${node.name}>`,
          valueType: "function",
          scope: scope.name,
        });
        return;
      }
      case "ClassDef": {
        const base = node.base ? this.eval(node.base, scope) : null;
        if (base !== null && !(base instanceof PyClass)) {
          throw new PyError(`TypeError: base class must be a class, not ${typeName(base)}`, node.line);
        }
        const methods = new Map();
        const attrs = new Map();
        const classScope = new Scope(scope, node.name);
        const cls = new PyClass(node.name, base, classScope, methods, attrs, node.line);
        classScope.set(node.name, cls);
        this.execBlock(node.body, classScope);
        for (const [k, v] of classScope.vars.entries()) {
          if (v instanceof PyFunction) methods.set(k, v);
          else attrs.set(k, v);
        }
        scope.set(node.name, cls);
        this.emit("VARIABLE_UPDATE", {
          name: node.name,
          value: `<class '${node.name}'>`,
          valueType: "type",
          scope: scope.name,
        });
        return;
      }
      case "Try": {
        const prevException = this.activeException;
        let succeeded = false;
        try {
          this.execBlock(node.body, scope);
          succeeded = true;
          if (node.orelse?.length) {
            this.execBlock(node.orelse, scope);
          }
        } catch (error) {
          if (error instanceof ReturnSignal || error instanceof BreakSignal || error instanceof ContinueSignal) {
            throw error;
          }
          if (succeeded) {
            throw error;
          }
          this.activeException = error;
          const errType = error instanceof PyError ? error.pyType : "RuntimeError";
          let matched = false;
          for (const handler of node.handlers) {
            const matches = !handler.excType || handler.excType === "Exception" || handler.excType === errType;
            if (matches) {
              if (handler.asName) {
                const msg = error.excMessage !== undefined ? error.excMessage : (error.message || String(error));
                scope.set(handler.asName, new PyExceptionValue(errType, msg));
              }
              this.execBlock(handler.body, scope);
              matched = true;
              break;
            }
          }
          if (!matched) throw error;
        } finally {
          this.activeException = prevException;
          if (node.finalbody?.length) {
            this.execBlock(node.finalbody, scope);
          }
        }
        return;
      }
      case "Raise": {
        if (!node.value) {
          if (this.activeException) throw this.activeException;
          throw new PyError("RuntimeError: No active exception to reraise", node.line);
        }
        const val = this.eval(node.value, scope);
        if (val instanceof PyExceptionValue) {
          const err = new PyError(`${val.pyType}: ${val.message}`, node.line, "runtime", val.pyType);
          err.excMessage = val.message;
          throw err;
        }
        if (val instanceof PyClass) {
          const err = new PyError(`${val.name}`, node.line, "runtime", val.name);
          err.excMessage = "";
          throw err;
        }
        throw new PyError(String(val), node.line, "runtime", "RuntimeError");
      }
      case "Yield": {
        if (!this.yieldStack.length) {
          throw new PyError("SyntaxError: 'yield' outside function", node.line, "parse");
        }
        const currentBuffer = this.yieldStack[this.yieldStack.length - 1];
        if (currentBuffer.length >= 5000) {
          throw new PyError("Generator output limit reached", node.line);
        }
        currentBuffer.push(node.value ? this.eval(node.value, scope) : null);
        return;
      }
      case "Assign":
        this.execAssign(node, scope);
        return;
      case "AugAssign":
        this.execAugAssign(node, scope);
        return;
      case "ExprStmt":
        this.eval(node.expression, scope);
        return;
      case "If": {
        if (truthy(this.eval(node.test, scope))) {
          this.execBlock(node.body, scope);
        } else {
          this.execBlock(node.orelse, scope);
        }
        return;
      }
      case "While": {
        let iterations = 0;
        while (truthy(this.eval(node.test, scope))) {
          iterations += 1;
          if (iterations > 100000) {
            throw new PyError("Loop iteration limit reached", node.line);
          }
          try {
            this.execBlock(node.body, scope);
          } catch (error) {
            if (error instanceof BreakSignal) break;
            if (error instanceof ContinueSignal) continue;
            throw error;
          }
        }
        return;
      }
      case "For": {
        const iterable = this.eval(node.iterable, scope);
        const items = this.iterableToArray(iterable, node.line);
        for (const item of items) {
          this.assignTarget(node.target, item, scope, node.line, { forLoop: true });
          try {
            this.execBlock(node.body, scope);
          } catch (error) {
            if (error instanceof BreakSignal) break;
            if (error instanceof ContinueSignal) continue;
            throw error;
          }
        }
        return;
      }
      case "Return": {
        const value = node.value ? this.eval(node.value, scope) : null;
        throw new ReturnSignal(value);
      }
      case "Break":
        throw new BreakSignal();
      case "Continue":
        throw new ContinueSignal();
      case "Import":
        this.execImport(node, scope);
        return;
      case "Pass":
        return;
      default:
        throw new PyError(`Unsupported statement '${node.type}'`, node.line);
    }
  }

  execImport(node, scope) {
    const modules = {
      heapq: this.makeHeapqModule(),
      collections: this.makeCollectionsModule(),
      math: this.makeMathModule(),
      json: this.makeJsonModule(),
      random: this.makeRandomModule(),
    };
    if (node.from) {
      const mod = modules[node.module];
      if (!mod) throw new PyError(`Module '${node.module}' is not available in this sandbox`, node.line);
      for (const { name, alias } of node.names) {
        const member = mod.members[name];
        if (member === undefined) throw new PyError(`Cannot import '${name}' from '${node.module}'`, node.line);
        scope.set(alias, member);
      }
      return;
    }
    for (const { name, alias } of node.names) {
      const mod = modules[name];
      if (!mod) throw new PyError(`Module '${name}' is not available in this sandbox`, node.line);
      scope.set(alias, mod);
    }
  }

  execAssign(node, scope) {
    const value = this.eval(node.value, scope);
    if (node.targets.length === 0) return;

    const swap = this.detectSwap(node.targets, scope);
    if (node.unpack) {
      const values = this.iterableToArray(value, node.line);
      if (values.length !== node.targets.length) {
        throw new PyError(
          `Cannot unpack ${values.length} values into ${node.targets.length} targets`,
          node.line
        );
      }
      for (let i = 0; i < node.targets.length; i += 1) {
        this.assignTarget(node.targets[i], values[i], scope, node.line);
      }
    } else if (node.targets.length > 1) {
      for (const target of node.targets) this.assignTarget(target, value, scope, node.line);
    } else {
      this.assignTarget(node.targets[0], value, scope, node.line);
    }
    if (swap) {
      this.emit("ARRAY_SWAP", {
        name: swap.name,
        i: swap.i,
        j: swap.j,
        array: this.snapshot(swap.array),
      }, node.line);
    }
  }

  detectSwap(targets, scope) {
    if (targets.length !== 2) return null;
    const [a, b] = targets;
    if (!a || !b || a.type !== "Subscript" || b.type !== "Subscript") return null;
    if (!a.object || a.object.type !== "Name" || !b.object || b.object.type !== "Name") return null;
    if (a.object.name !== b.object.name) return null;
    const array = scope.get(a.object.name);
    if (!Array.isArray(array)) return null;
    try {
      const i = this.normalizeIndex(this.eval(a.index, scope), array.length);
      const j = this.normalizeIndex(this.eval(b.index, scope), array.length);
      return { name: a.object.name, i, j, array };
    } catch {
      return null;
    }
  }

  execAugAssign(node, scope) {
    const target = node.target;
    if (target.type === "Name") {
      const old = scope.get(target.name);
      const rhs = this.eval(node.value, scope);
      const next = this.binaryOp(node.op, old, rhs, node.line);
      this.setVariable(target.name, next, scope, node.line);
      return;
    }
    if (target.type === "Subscript") {
      const container = this.eval(target.object, scope);
      const indexValue = this.eval(target.index, scope);
      const old = this.readSubscript(container, indexValue, target.line);
      const rhs = this.eval(node.value, scope);
      const next = this.binaryOp(node.op, old, rhs, node.line);
      this.writeSubscript(target, container, indexValue, next, scope, node.line);
      return;
    }
    if (target.type === "Attribute") {
      const container = this.eval(target.object, scope);
      const old = this.readObjectAttr(container, target.attr, target.line);
      const rhs = this.eval(node.value, scope);
      const next = this.binaryOp(node.op, old, rhs, node.line);
      this.writeObjectAttr(container, target.attr, next, target.line);
      return;
    }
    throw new PyError("Unsupported augmented assignment target", node.line);
  }

  assignTarget(target, value, scope, line, options = {}) {
    if (target.type === "Name") {
      this.setVariable(target.name, value, scope, line, options);
      return;
    }
    if (target.type === "Tuple") {
      const values = this.iterableToArray(value, line);
      if (values.length !== target.elements.length) {
        throw new PyError("Tuple unpacking length mismatch", line);
      }
      target.elements.forEach((item, index) => this.assignTarget(item, values[index], scope, line));
      return;
    }
    if (target.type === "Subscript") {
      const container = this.eval(target.object, scope);
      const indexValue = this.eval(target.index, scope);
      this.writeSubscript(target, container, indexValue, value, scope, line);
      return;
    }
    if (target.type === "Attribute") {
      const container = this.eval(target.object, scope);
      this.writeObjectAttr(container, target.attr, value, line);
      return;
    }
    throw new PyError("Unsupported assignment target", line);
  }

  readObjectAttr(container, attr, line) {
    if (container instanceof PyInstance) {
      if (container.attrs.has(attr)) return container.attrs.get(attr);
      const clsAttr = container.pyClass.lookupAttr(attr);
      if (clsAttr.found) return clsAttr.value;
    }
    if (container instanceof PyClass) {
      const clsAttr = container.lookupAttr(attr);
      if (clsAttr.found) return clsAttr.value;
    }
    throw new PyError(`AttributeError: '${typeName(container)}' object has no attribute '${attr}'`, line);
  }

  writeObjectAttr(container, attr, value, line) {
    if (container instanceof PyInstance) {
      container.attrs.set(attr, value);
      return;
    }
    if (container instanceof PyClass) {
      container.attrs.set(attr, value);
      return;
    }
    throw new PyError(`AttributeError: '${typeName(container)}' object has no writable attribute '${attr}'`, line);
  }

  setVariable(name, value, scope, line, options = {}) {
    scope.set(name, value);
    this.emit("VARIABLE_UPDATE", {
      name,
      value: toPlain(value, { maxArray: 16, nestedMax: 8 }),
      valueType: typeName(value),
      scope: scope.name,
    }, line);

    if (Array.isArray(value)) {
      this.emit("ARRAY_WRITE", { name, array: this.snapshot(value) }, line);
      if (/tree/i.test(name)) {
        this.emit("TREE_STRUCTURE", { name, array: this.snapshot(value) }, line);
      }
    }
    if (value instanceof PyDict) {
      this.emit("MAP_SET", { name, entries: this.dictEntries(value) }, line);
    }
    if (value instanceof PySet) {
      this.emit("SET_UPDATE", { name, entries: Array.from(value.set.values()) }, line);
    }
    if (isNumber(value) && !options.forLoop && POINTER_NAMES.has(name)) {
      this.emit("POINTER_UPDATE", { name, index: value }, line);
    }
    if (Array.isArray(value) && /stack|stk/i.test(name)) {
      this.emit("STACK_SYNC", { name, stack: this.snapshot(value) }, line);
    }
  }

  writeSubscript(target, container, indexValue, value, scope, line) {
    const baseName = nameFromNode(target.object);
    if (Array.isArray(container)) {
      const index = this.normalizeIndex(indexValue, container.length, line);
      container[index] = value;
      if (baseName) {
        this.emit("ARRAY_WRITE", { name: baseName, array: this.snapshot(container), indices: [index] }, line);
        if (/tree/i.test(baseName)) {
          this.emit("TREE_VISIT", { index, value: toPlain(value), name: baseName }, line);
        }
      } else if (target.object && target.object.type === "Subscript") {
        const rootName = nameFromNode(target.object.object);
        if (rootName) {
          let row = null;
          try {
            row = this.eval(target.object.index, scope);
          } catch {
            row = null;
          }
          this.emit("DP_SET", {
            name: rootName,
            row,
            col: index,
            value: toPlain(value),
            matrix: this.snapshot(container),
          }, line);
          const root = scope.has(rootName) ? scope.get(rootName) : null;
          if (Array.isArray(root)) {
            this.emit("ARRAY_WRITE", {
              name: rootName,
              array: this.snapshot(root),
              indices: [row, index],
            }, line);
          }
        }
      }
      return;
    }
    if (typeof container === "string") {
      throw new PyError("Strings are immutable; build a new string instead", line);
    }
    if (container instanceof PyDict) {
      container.map.set(hashKey(indexValue), value);
      if (baseName) this.emit("MAP_SET", {
        name: baseName,
        key: toPlain(indexValue),
        value: toPlain(value),
        entries: this.dictEntries(container),
      }, line);
      return;
    }
    if (container instanceof PyDeque) {
      const index = this.normalizeIndex(indexValue, container.items.length, line);
      container.items[index] = value;
      return;
    }
    throw new PyError(`Item assignment is not supported on ${typeName(container)}`, line);
  }

  normalizeIndex(index, length, line = this.currentLine) {
    if (typeof index !== "number" || !Number.isInteger(index)) {
      throw new PyError(`List indices must be integers, not ${typeName(index)}`, line);
    }
    const normalized = index < 0 ? length + index : index;
    if (normalized < 0 || normalized >= length) {
      throw new PyError(`IndexError: index ${index} is out of range`, line);
    }
    return normalized;
  }

  eval(node, scope) {
    this.tick();
    switch (node.type) {
      case "Literal":
        return node.value;
      case "Name":
        try {
          return scope.get(node.name);
        } catch {
          throw new PyError(`NameError: name '${node.name}' is not defined`, node.line);
        }
      case "List":
        return node.elements.map((element) => this.eval(element, scope));
      case "Tuple":
        return new PyTuple(node.elements.map((element) => this.eval(element, scope)));
      case "Set": {
        const set = new PySet();
        for (const element of node.elements) set.set.add(this.eval(element, scope));
        return set;
      }
      case "Dict": {
        const dict = new PyDict();
        for (const entry of node.entries) {
          dict.map.set(hashKey(this.eval(entry.key, scope)), this.eval(entry.value, scope));
        }
        return dict;
      }
      case "ListComp": {
        const out = [];
        this.evalComprehension(node, scope, (inner) => out.push(this.eval(node.element, inner)));
        return out;
      }
      case "SetComp": {
        const out = new PySet();
        this.evalComprehension(node, scope, (inner) => out.set.add(this.eval(node.element, inner)));
        return out;
      }
      case "GenExp": {
        const out = [];
        this.evalComprehension(node, scope, (inner) => out.push(this.eval(node.element, inner)));
        return new PyIterator(out);
      }
      case "DictComp": {
        const out = new PyDict();
        this.evalComprehension(node, scope, (inner) => {
          const key = this.eval(node.key, inner);
          out.map.set(hashKey(key), this.eval(node.value, inner));
        });
        return out;
      }
      case "FString":
        return this.evalFString(node, scope);
      case "Lambda": {
        const fn = new PyLambda(node.params, node.body, scope, node.line);
        for (const param of node.params) {
          if (param.default) fn.defaults[param.name] = this.eval(param.default, scope);
        }
        return fn;
      }
      case "UnaryOp":
        return this.unaryOp(node.op, this.eval(node.expression, scope), node.line);
      case "BinOp":
        return this.binaryOp(node.op, this.eval(node.left, scope), this.eval(node.right, scope), node.line);
      case "BoolOp": {
        let value = null;
        for (const item of node.values) {
          value = this.eval(item, scope);
          if (node.op === "and" && !truthy(value)) return value;
          if (node.op === "or" && truthy(value)) return value;
        }
        return value;
      }
      case "Compare":
        return this.evalCompare(node, scope);
      case "IfExp":
        return truthy(this.eval(node.test, scope)) ? this.eval(node.body, scope) : this.eval(node.orelse, scope);
      case "Call":
        return this.evalCall(node, scope);
      case "Attribute": {
        const receiver = this.eval(node.object, scope);
        if (receiver instanceof PyModule) {
          if (!(node.attr in receiver.members)) {
            throw new PyError(`Module '${receiver.name}' has no attribute '${node.attr}'`, node.line);
          }
          return receiver.members[node.attr];
        }
        if (receiver instanceof PyType) {
          if (node.attr === "__name__") return receiver.name;
          throw new PyError(`AttributeError: 'type' object has no attribute '${node.attr}'`, node.line);
        }
        if (receiver instanceof PyClass) {
          if (node.attr === "__name__") return receiver.name;
          const clsAttr = receiver.lookupAttr(node.attr);
          if (clsAttr.found) return clsAttr.value;
          const fn = receiver.lookupMethod(node.attr);
          if (fn) {
            if (fn.isClassMethod) return new PyBoundMethod(receiver, node.attr, node.object, fn, receiver);
            return fn;
          }
          throw new PyError(`AttributeError: type object '${receiver.name}' has no attribute '${node.attr}'`, node.line);
        }
        if (receiver instanceof PyInstance) {
          if (receiver.attrs.has(node.attr)) return receiver.attrs.get(node.attr);
          const fn = receiver.pyClass.lookupMethod(node.attr);
          if (fn) {
            if (fn.isStatic) return fn;
            if (fn.isClassMethod) return new PyBoundMethod(receiver, node.attr, node.object, fn, receiver.pyClass);
            return new PyBoundMethod(receiver, node.attr, node.object, fn, receiver);
          }
          const clsAttr = receiver.pyClass.lookupAttr(node.attr);
          if (clsAttr.found) return clsAttr.value;
          throw new PyError(`AttributeError: '${receiver.pyClass.name}' object has no attribute '${node.attr}'`, node.line);
        }
        return new PyBoundMethod(receiver, node.attr, node.object);
      }
      case "Subscript": {
        const container = this.eval(node.object, scope);
        if (node.slice) {
          return this.readSlice(container, node.slice, scope, node.line);
        }
        const index = this.eval(node.index, scope);
        const value = this.readSubscript(container, index, node.line);
        const baseName = nameFromNode(node.object);
        if (baseName) {
          if (Array.isArray(container) && /tree/i.test(baseName)) {
            this.emit("TREE_VISIT", {
              name: baseName,
              index: typeof index === "number" ? index : null,
              value: toPlain(value),
            }, node.line);
          }
        }
        return value;
      }
      default:
        throw new PyError(`Unsupported expression '${node.type}'`, node.line);
    }
  }

  evalComprehension(node, scope, onValue) {
    const compScope = new Scope(scope, "<comprehension>");
    const walk = (index) => {
      if (index === node.generators.length) {
        onValue(compScope);
        return;
      }
      const generator = node.generators[index];
      const iterable = this.eval(generator.iter, compScope);
      const items = this.iterableToArray(iterable, generator.line || node.line);
      for (const item of items) {
        this.assignTarget(generator.target, item, compScope, generator.line || node.line);
        let keep = true;
        for (const condition of generator.ifs) {
          if (!truthy(this.eval(condition, compScope))) {
            keep = false;
            break;
          }
        }
        if (keep) walk(index + 1);
      }
    };
    walk(0);
  }

  evalFString(node, scope) {
    return node.parts
      .map((part) => {
        if (part.type === "text") return part.value;
        const value = this.eval(part.expression, scope);
        return this.formatValue(value, part.formatSpec, part.line, part.conversion);
      })
      .join("");
  }

  formatValue(value, spec, line, conversion = null) {
    let working = value;
    if (conversion) {
      if (conversion === "r" || conversion === "a") working = this.repr(value);
      else if (conversion === "s") working = this.display(value);
      else throw new PyError(`Unknown conversion '!${conversion}'`, line);
    }
    if (!spec) return this.display(working);

    const match = /^(?:(.)?([<>=^]))?([+\- ])?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/.exec(spec);
    if (!match) throw new PyError(`Invalid format specifier '${spec}'`, line);
    const fill = match[1] || (match[5] ? "0" : " ");
    let align = match[2] || (match[5] ? "=" : null);
    const signMode = match[3] || "-";
    const alternate = Boolean(match[4]);
    const width = match[6] ? Number(match[6]) : 0;
    const grouping = match[7] || "";
    const precision = match[8] !== undefined ? Number(match[8]) : null;
    const type = match[9] || "";

    const isNumeric = typeof working === "number";
    let sign = "";
    let prefix = "";
    let body = "";
    let numeric = isNumeric ? working : null;

    const group = (digits, separator) => {
      if (!separator) return digits;
      let out = "";
      for (let i = digits.length - 1, count = 0; i >= 0; i -= 1, count += 1) {
        if (count && count % 3 === 0) out = separator + out;
        out = digits[i] + out;
      }
      return out;
    };

    if (type === "c") {
      if (!isNumeric) throw new PyError("Unknown format code 'c' for object of type 'str'", line);
      body = String.fromCharCode(Math.trunc(numeric));
    } else if (["b", "o", "x", "X"].includes(type)) {
      if (!isNumeric) throw new PyError(`Unknown format code '${type}' for object of type 'str'`, line);
      const integer = Math.trunc(numeric);
      const magnitude = Math.abs(integer);
      const base = type === "b" ? 2 : type === "o" ? 8 : 16;
      body = magnitude.toString(base);
      if (type === "X") body = body.toUpperCase();
      if (alternate) prefix = type === "b" ? "0b" : type === "o" ? "0o" : type === "x" ? "0x" : "0X";
    } else if (["d", "n"].includes(type)) {
      if (!isNumeric) throw new PyError(`Unknown format code '${type}' for object of type 'str'`, line);
      numeric = Math.trunc(numeric);
      body = group(String(Math.abs(numeric)), grouping);
    } else if (["f", "F", "e", "E", "g", "G", "%"].includes(type)) {
      if (!isNumeric) throw new PyError(`Unknown format code '${type}' for object of type 'str'`, line);
      const digits = precision === null ? 6 : precision;
      const magnitude = Math.abs(numeric);
      if (type === "f" || type === "F" || type === "%") {
        const scaled = type === "%" ? magnitude * 100 : magnitude;
        body = scaled.toFixed(digits);
        if (type === "%") body += "%";
      } else if (type === "e" || type === "E") {
        body = magnitude.toExponential(digits);
        if (type === "E") body = body.toUpperCase();
      } else {
        body = magnitude.toPrecision(digits || 1);
        if (/[.eE]/.test(body)) body = body.replace(/(\.\d*?)0+(?=$|[eE])/, "$1").replace(/\.(?=$|[eE])/, "");
      }
      if (grouping && !body.includes("e") && !body.includes("E")) {
        body = body.replace(/^(\d+)/, (digitsPart) => group(digitsPart, grouping));
      }
    } else {
      if (isNumeric) {
        body = precision !== null
          ? Math.abs(working).toPrecision(precision).replace(/(\.\d*?)0+(?=$|[eE])/, "$1").replace(/\.(?=$|[eE])/, "")
          : this.display(Math.abs(working));
        if (grouping) body = body.replace(/^(\d+)/, (digitsPart) => group(digitsPart, grouping));
      } else {
        body = this.display(working);
        if (precision !== null) body = body.slice(0, precision);
      }
    }

    if (isNumeric && numeric !== null) {
      const negative = type === "c" ? false : numeric < 0;
      if (negative) sign = "-";
      else if (signMode === "+") sign = "+";
      else if (signMode === " ") sign = " ";
    }

    const text = sign + prefix + body;
    if (!width || text.length >= width) return text;

    if (!align) align = isNumeric ? ">" : "<";
    const padding = width - text.length;
    if (align === "<") return text + fill.repeat(padding);
    if (align === "^") {
      const left = Math.floor(padding / 2);
      return fill.repeat(left) + text + fill.repeat(padding - left);
    }
    if (align === "=") return sign + prefix + fill.repeat(padding) + body;
    return fill.repeat(padding) + text;
  }

  formatString(template, args, kwargs, line) {
    let autoIndex = 0;
    let output = "";
    let i = 0;
    while (i < template.length) {
      const ch = template[i];
      if (ch === "{" && template[i + 1] === "{") {
        output += "{";
        i += 2;
        continue;
      }
      if (ch === "}" && template[i + 1] === "}") {
        output += "}";
        i += 2;
        continue;
      }
      if (ch === "}") throw new PyError("Single '}' encountered in format string", line);
      if (ch !== "{") {
        output += ch;
        i += 1;
        continue;
      }
      const end = template.indexOf("}", i + 1);
      if (end === -1) throw new PyError("Unmatched '{' in format string", line);
      const content = template.slice(i + 1, end);
      let field = content;
      let conversion = null;
      let spec = "";
      let depth = 0;
      let quote = null;
      let escaped = false;
      for (let j = 0; j < content.length; j += 1) {
        const c = content[j];
        if (quote) {
          if (escaped) escaped = false;
          else if (c === "\\") escaped = true;
          else if (c === quote) quote = null;
          continue;
        }
        if (c === "'" || c === '"') {
          quote = c;
          continue;
        }
        if (c === "(" || c === "[" || c === "{") {
          depth += 1;
          continue;
        }
        if (c === ")" || c === "]" || c === "}") {
          depth -= 1;
          continue;
        }
        if (depth === 0 && c === "!" && content[j + 1] !== "=") {
          field = content.slice(0, j);
          conversion = content[j + 1] || null;
          const rest = content.slice(j + 2);
          if (rest.startsWith(":")) spec = rest.slice(1);
          else if (rest) throw new PyError("Expected ':' after conversion in format string", line);
          break;
        }
        if (depth === 0 && c === ":") {
          field = content.slice(0, j);
          spec = content.slice(j + 1);
          break;
        }
      }
      let value;
      if (field === "") {
        if (autoIndex >= args.length) throw new PyError("IndexError: Replacement index out of range", line);
        value = args[autoIndex++];
      } else if (/^\d+$/.test(field)) {
        const index = Number(field);
        if (index >= args.length) throw new PyError("IndexError: Replacement index out of range", line);
        value = args[index];
      } else if (Object.prototype.hasOwnProperty.call(kwargs, field)) {
        value = kwargs[field];
      } else {
        throw new PyError(`KeyError: '${field}'`, line);
      }
      output += this.formatValue(value, spec, line, conversion);
      i = end + 1;
    }
    return output;
  }

  isInstance(value, typeValue, line) {
    if (typeValue instanceof PyTuple) {
      return typeValue.items.some((item) => this.isInstance(value, item, line));
    }
    if (typeValue instanceof PyClass) {
      if (!(value instanceof PyInstance)) return false;
      let cursor = value.pyClass;
      while (cursor) {
        if (cursor === typeValue) return true;
        cursor = cursor.base;
      }
      return false;
    }
    if (!(typeValue instanceof PyBuiltin) || !["int", "float", "str", "bool", "list", "tuple", "dict", "set", "deque", "range"].includes(typeValue.name)) {
      throw new PyError("isinstance() arg 2 must be a type or tuple of types", line);
    }
    switch (typeValue.name) {
      case "int":
        return typeof value === "boolean" || (typeof value === "number" && Number.isInteger(value));
      case "float":
        return typeof value === "number" && !Number.isInteger(value);
      case "str":
        return typeof value === "string";
      case "bool":
        return typeof value === "boolean";
      case "list":
        return Array.isArray(value);
      case "tuple":
        return value instanceof PyTuple;
      case "dict":
        return value instanceof PyDict;
      case "set":
        return value instanceof PySet;
      case "deque":
        return value instanceof PyDeque;
      case "range":
        return value instanceof PyRange;
      default:
        return false;
    }
  }

  readSubscript(container, index, line) {
    if (Array.isArray(container)) {
      return container[this.normalizeIndex(index, container.length, line)];
    }
    if (typeof container === "string") {
      const normalized = this.normalizeIndex(index, container.length, line);
      return container[normalized];
    }
    if (container instanceof PyTuple) {
      return container.items[this.normalizeIndex(index, container.items.length, line)];
    }
    if (container instanceof PyDeque) {
      return container.items[this.normalizeIndex(index, container.items.length, line)];
    }
    if (container instanceof PyRange) {
      const items = container.toArray();
      return items[this.normalizeIndex(index, items.length, line)];
    }
    if (container instanceof PyDict) {
      const key = hashKey(index);
      if (!container.map.has(key)) throw new PyError(`KeyError: ${this.repr(index)}`, line);
      return container.map.get(key);
    }
    throw new PyError(`'${typeName(container)}' object is not subscriptable`, line);
  }

  readSlice(container, sliceNode, scope, line) {
    const evaluate = (node) => (node ? this.eval(node, scope) : null);
    const start = evaluate(sliceNode.start);
    const stop = evaluate(sliceNode.stop);
    const step = evaluate(sliceNode.step);
    const stepValue = step === null ? 1 : step;
    if (stepValue === 0) throw new PyError("slice step cannot be zero", line);

    let source;
    let rebuild;
    if (Array.isArray(container)) {
      source = container;
      rebuild = (items) => items;
    } else if (typeof container === "string") {
      source = Array.from(container);
      rebuild = (items) => items.join("");
    } else if (container instanceof PyTuple) {
      source = container.items;
      rebuild = (items) => new PyTuple(items);
    } else if (container instanceof PyDeque) {
      source = container.items;
      rebuild = (items) => new PyDeque(items);
    } else {
      throw new PyError(`'${typeName(container)}' object cannot be sliced`, line);
    }

    const length = source.length;
    const out = [];
    if (stepValue > 0) {
      let a = start === null ? 0 : start;
      let b = stop === null ? length : stop;
      if (a < 0) a = Math.max(length + a, 0);
      if (b < 0) b = Math.max(length + b, 0);
      for (let i = a; i < Math.min(b, length); i += stepValue) out.push(source[i]);
    } else {
      let a = start === null ? length - 1 : start;
      let b = stop === null ? -1 : stop;
      if (a < 0) a = length + a;
      if (b < -1) b = length + b;
      for (let i = Math.min(a, length - 1); i > b; i += stepValue) {
        if (i >= 0 && i < length) out.push(source[i]);
      }
    }
    return rebuild(out);
  }

  evalCompare(node, scope) {
    let leftValue = this.eval(node.first, scope);
    for (const comparison of node.comparisons) {
      const rightValue = this.eval(comparison.right, scope);
      this.emitComparison(node.first, comparison.right, scope, node.line);
      const ok = this.applyComparison(comparison.op, leftValue, rightValue, node.line);
      if (!ok) return false;
      leftValue = rightValue;
    }
    return true;
  }

  emitComparison(leftNode, rightNode, scope, line) {
    const spots = [];
    for (const node of [leftNode, rightNode]) {
      if (!node || node.type !== "Subscript") continue;
      const baseName = nameFromNode(node.object);
      if (!baseName) continue;
      let container;
      try {
        container = scope.get(baseName);
      } catch {
        continue;
      }
      if (!Array.isArray(container)) continue;
      let index;
      try {
        index = this.eval(node.index, scope);
        index = this.normalizeIndex(index, container.length, line);
      } catch {
        continue;
      }
      spots.push({ name: baseName, container, index });
    }
    if (!spots.length) return;
    const first = spots[0];
    const second = spots.find((spot) => spot.name === first.name && spot.index !== first.index);
    this.emit("ARRAY_COMPARE", {
      name: first.name,
      i: first.index,
      j: second ? second.index : null,
      array: this.snapshot(first.container),
    }, line);
  }

  applyComparison(op, left, right, line) {
    switch (op) {
      case "==":
        return pyEquals(left, right);
      case "!=":
        return !pyEquals(left, right);
      case "<":
        return compareValues(left, right) < 0;
      case "<=":
        return compareValues(left, right) <= 0;
      case ">":
        return compareValues(left, right) > 0;
      case ">=":
        return compareValues(left, right) >= 0;
      case "in":
        return this.contains(right, left, line);
      case "not in":
        return !this.contains(right, left, line);
      case "is":
        return left === right;
      case "is not":
        return left !== right;
      default:
        throw new PyError(`Unsupported comparison '${op}'`, line);
    }
  }

  contains(container, item, line) {
    if (typeof container === "string") {
      if (typeof item !== "string") throw new PyError("'in <string>' requires string as left operand", line);
      return container.includes(item);
    }
    if (Array.isArray(container)) return container.some((value) => pyEquals(value, item));
    if (container instanceof PyTuple) return container.items.some((value) => pyEquals(value, item));
    if (container instanceof PySet) return container.set.has(item);
    if (container instanceof PyDeque) return container.items.some((value) => pyEquals(value, item));
    if (container instanceof PyDict) return container.map.has(hashKey(item));
    if (container instanceof PyRange) return container.toArray().some((value) => pyEquals(value, item));
    throw new PyError(`Argument of type '${typeName(container)}' is not iterable`, line);
  }

  unaryOp(op, value, line) {
    if (op === "not") return !truthy(value);
    if (op === "+") {
      if (typeof value !== "number") throw new PyError("Bad operand type for unary +", line);
      return value;
    }
    if (op === "-") {
      if (typeof value !== "number") throw new PyError("Bad operand type for unary -", line);
      return -value;
    }
    if (op === "~") {
      if (typeof value !== "number") throw new PyError("Bad operand type for unary ~", line);
      return ~value;
    }
    throw new PyError(`Unsupported unary operator '${op}'`, line);
  }

  binaryOp(op, left, right, line) {
    if (left instanceof PySet && right instanceof PySet) {
      const out = new PySet();
      if (op === "|") {
        for (const v of left.set) out.set.add(v);
        for (const v of right.set) out.set.add(v);
        return out;
      }
      if (op === "&") {
        for (const v of left.set) if (right.set.has(v)) out.set.add(v);
        return out;
      }
      if (op === "-") {
        for (const v of left.set) if (!right.set.has(v)) out.set.add(v);
        return out;
      }
      if (op === "^") {
        for (const v of left.set) if (!right.set.has(v)) out.set.add(v);
        for (const v of right.set) if (!left.set.has(v)) out.set.add(v);
        return out;
      }
    }
    const arithmetic = () => {
      if (op === "+") {
        if (typeof left === "number" && typeof right === "number") return left + right;
        if (typeof left === "string" && typeof right === "string") return left + right;
        if (Array.isArray(left) && Array.isArray(right)) return left.concat(right);
        if (left instanceof PyTuple && right instanceof PyTuple) return new PyTuple(left.items.concat(right.items));
        throw new PyError(`Unsupported operand types for +: '${typeName(left)}' and '${typeName(right)}'`, line);
      }
      if (op === "-") {
        if (typeof left === "number" && typeof right === "number") return left - right;
        throw new PyError(`Unsupported operand types for -`, line);
      }
      if (op === "*") {
        if (typeof left === "number" && typeof right === "number") return left * right;
        if (typeof left === "string" && typeof right === "number") return left.repeat(Math.max(0, Math.floor(right)));
        if (typeof right === "string" && typeof left === "number") return right.repeat(Math.max(0, Math.floor(left)));
        if (Array.isArray(left) && typeof right === "number") {
          const out = [];
          for (let i = 0; i < Math.max(0, Math.floor(right)); i += 1) out.push(...cloneList(left));
          return out;
        }
        if (Array.isArray(right) && typeof left === "number") {
          const out = [];
          for (let i = 0; i < Math.max(0, Math.floor(left)); i += 1) out.push(...cloneList(right));
          return out;
        }
        if (left instanceof PyTuple && typeof right === "number") {
          const out = [];
          for (let i = 0; i < Math.max(0, Math.floor(right)); i += 1) out.push(...left.items);
          return new PyTuple(out);
        }
        throw new PyError("Unsupported operand types for *", line);
      }
      if (op === "/") {
        if (typeof left !== "number" || typeof right !== "number") throw new PyError("Unsupported operand types for /", line);
        if (right === 0) throw new PyError("ZeroDivisionError: division by zero", line);
        return left / right;
      }
      if (op === "//") {
        if (typeof left !== "number" || typeof right !== "number") throw new PyError("Unsupported operand types for //", line);
        if (right === 0) throw new PyError("ZeroDivisionError: integer division by zero", line);
        return Math.floor(left / right);
      }
      if (op === "%") {
        if (typeof left !== "number" || typeof right !== "number") throw new PyError("Unsupported operand types for %", line);
        if (right === 0) throw new PyError("ZeroDivisionError: modulo by zero", line);
        return ((left % right) + right) % right;
      }
      if (op === "**") {
        if (typeof left !== "number" || typeof right !== "number") throw new PyError("Unsupported operand types for **", line);
        return Math.pow(left, right);
      }
      return null;
    };

    if (["+", "-", "*", "/", "//", "%", "**"].includes(op)) return arithmetic();
    if (["^", "&", "|", "<<", ">>"].includes(op)) {
      if (typeof left !== "number" || typeof right !== "number") {
        throw new PyError(`Unsupported operand types for ${op}`, line);
      }
      switch (op) {
        case "^":
          return left ^ right;
        case "&":
          return left & right;
        case "|":
          return left | right;
        case "<<":
          return left << right;
        case ">>":
          return left >> right;
        default:
          break;
      }
    }
    throw new PyError(`Unsupported binary operator '${op}'`, line);
  }

  iterableToArray(value, line) {
    if (Array.isArray(value)) return value.slice();
    if (typeof value === "string") return Array.from(value);
    if (value instanceof PyTuple) return value.items.slice();
    if (value instanceof PySet) return Array.from(value.set.values());
    if (value instanceof PyDeque) return value.items.slice();
    if (value instanceof PyDict) return Array.from(value.map.keys()).map(decodeHashKey);
    if (value instanceof PyRange) return value.toArray();
    if (value instanceof PyIterator) {
      const rest = value.items.slice(value.index);
      value.index = value.items.length;
      return rest;
    }
    throw new PyError(`'${typeName(value)}' object is not iterable`, line);
  }

  evalCall(node, scope) {
    const callee = this.eval(node.callee, scope);
    const args = node.args.map((arg) => this.eval(arg, scope));
    const kwargs = {};
    for (const kw of node.kwargs) kwargs[kw.name] = this.eval(kw.value, scope);
    if (callee instanceof PyBuiltin) {
      return callee.fn(this, args, kwargs, { line: node.line, argNodes: node.args, node });
    }
    if (callee instanceof PyFunction) {
      return this.callUserFunction(callee, args, node.line, kwargs);
    }
    if (callee instanceof PyLambda) {
      return this.callLambda(callee, args, node.line);
    }
    if (callee instanceof PyClass) {
      const instance = new PyInstance(callee);
      const initFn = callee.lookupMethod("__init__");
      if (initFn instanceof PyFunction) {
        this.callUserFunction(initFn, [instance, ...args], node.line, kwargs);
      }
      return instance;
    }
    if (callee instanceof PyBoundMethod) {
      if (callee.fn instanceof PyFunction) {
        const firstArg = callee.boundFirst !== null ? callee.boundFirst : callee.receiver;
        return this.callUserFunction(callee.fn, [firstArg, ...args], node.line, kwargs);
      }
      return this.callMethod(callee, args, kwargs, node.line);
    }
    throw new PyError(`'${typeName(callee)}' object is not callable`, node.line);
  }

  callUserFunction(fn, args, line, kwargs = {}) {
    this.depth += 1;
    if (this.depth > 240) {
      this.depth -= 1;
      throw new PyError("RecursionError: maximum recursion depth exceeded", line);
    }
    const callScope = new Scope(fn.closure, fn.name);
    this.emit("FUNCTION_CALL", {
      name: fn.name,
      args: args.map((arg) => toPlain(arg, { maxArray: 12 })),
      depth: this.depth,
    }, line);

    const normalParams = fn.params.filter((p) => !p.kind || p.kind === "normal");
    const kwonlyParams = fn.params.filter((p) => p.kind === "kwonly");
    const varargParam = fn.params.find((p) => p.kind === "varargs") || null;
    const kwargParam = fn.params.find((p) => p.kind === "kwargs") || null;
    const remainingKw = { ...kwargs };

    for (let i = 0; i < normalParams.length; i += 1) {
      const param = normalParams[i];
      if (i < args.length) {
        if (Object.prototype.hasOwnProperty.call(remainingKw, param.name)) {
          this.depth -= 1;
          throw new PyError(`TypeError: ${fn.name}() got multiple values for argument '${param.name}'`, line);
        }
        callScope.set(param.name, args[i]);
      } else if (Object.prototype.hasOwnProperty.call(remainingKw, param.name)) {
        callScope.set(param.name, remainingKw[param.name]);
        delete remainingKw[param.name];
      } else if (Object.prototype.hasOwnProperty.call(fn.defaults, param.name)) {
        callScope.set(param.name, fn.defaults[param.name]);
      } else {
        this.depth -= 1;
        throw new PyError(`TypeError: ${fn.name}() missing required argument '${param.name}'`, line);
      }
      const value = callScope.get(param.name);
      this.emit("VARIABLE_UPDATE", {
        name: param.name,
        value: toPlain(value, { maxArray: 16, nestedMax: 8 }),
        valueType: typeName(value),
        scope: fn.name,
      }, line);
      if (Array.isArray(value)) {
        this.emit("ARRAY_WRITE", { name: param.name, array: this.snapshot(value) }, line);
        if (/tree/i.test(param.name)) {
          this.emit("TREE_STRUCTURE", { name: param.name, array: this.snapshot(value) }, line);
        }
      }
    }

    for (const param of kwonlyParams) {
      if (Object.prototype.hasOwnProperty.call(remainingKw, param.name)) {
        callScope.set(param.name, remainingKw[param.name]);
        delete remainingKw[param.name];
      } else if (Object.prototype.hasOwnProperty.call(fn.defaults, param.name)) {
        callScope.set(param.name, fn.defaults[param.name]);
      } else {
        this.depth -= 1;
        throw new PyError(`TypeError: ${fn.name}() missing required keyword-only argument '${param.name}'`, line);
      }
    }

    if (args.length > normalParams.length) {
      if (varargParam) {
        const rest = new PyTuple(args.slice(normalParams.length));
        callScope.set(varargParam.name, rest);
      } else {
        this.depth -= 1;
        throw new PyError(`TypeError: ${fn.name}() takes ${normalParams.length} arguments but ${args.length} were given`, line);
      }
    } else if (varargParam) {
      callScope.set(varargParam.name, new PyTuple([]));
    }

    const extraKeys = Object.keys(remainingKw);
    if (kwargParam) {
      const kwDict = new PyDict();
      for (const k of extraKeys) kwDict.map.set(hashKey(k), remainingKw[k]);
      callScope.set(kwargParam.name, kwDict);
    } else if (extraKeys.length > 0) {
      this.depth -= 1;
      throw new PyError(`TypeError: ${fn.name}() got an unexpected keyword argument '${extraKeys[0]}'`, line);
    }

    if (astContainsYield(fn.body)) {
      const collected = [];
      this.yieldStack.push(collected);
      try {
        this.execBlock(fn.body, callScope);
      } catch (error) {
        if (!(error instanceof ReturnSignal)) {
          this.yieldStack.pop();
          this.depth -= 1;
          throw error;
        }
      } finally {
        if (this.yieldStack[this.yieldStack.length - 1] === collected) this.yieldStack.pop();
      }
      const gen = new PyIterator(collected);
      this.emit("FUNCTION_RETURN", {
        name: fn.name,
        value: toPlain(gen, { maxArray: 16 }),
        depth: this.depth,
      }, this.currentLine);
      this.depth -= 1;
      return gen;
    }

    let result = null;
    try {
      this.execBlock(fn.body, callScope);
    } catch (error) {
      if (error instanceof ReturnSignal) {
        result = error.value;
      } else {
        this.depth -= 1;
        this.emit("FUNCTION_RETURN", { name: fn.name, value: null, depth: this.depth + 1, error: true }, line);
        throw error;
      }
    }
    this.emit("FUNCTION_RETURN", {
      name: fn.name,
      value: toPlain(result, { maxArray: 16 }),
      depth: this.depth,
    }, this.currentLine);
    this.depth -= 1;
    return result;
  }

  callLambda(fn, args, line) {
    this.depth += 1;
    if (this.depth > 240) {
      this.depth -= 1;
      throw new PyError("RecursionError: maximum recursion depth exceeded", line);
    }
    if (args.length > fn.params.length) {
      this.depth -= 1;
      throw new PyError(`TypeError: <lambda>() takes ${fn.params.length} arguments but ${args.length} were given`, line);
    }
    const callScope = new Scope(fn.closure, "<lambda>");
    for (let i = 0; i < fn.params.length; i += 1) {
      const param = fn.params[i];
      if (i < args.length) {
        callScope.set(param.name, args[i]);
      } else if (Object.prototype.hasOwnProperty.call(fn.defaults, param.name)) {
        callScope.set(param.name, fn.defaults[param.name]);
      } else {
        this.depth -= 1;
        throw new PyError(`TypeError: <lambda>() missing required argument '${param.name}'`, line);
      }
    }
    const result = this.eval(fn.body, callScope);
    this.depth -= 1;
    return result;
  }

  callMethod(bound, args, kwargs, line) {
    const receiver = bound.receiver;
    const name = bound.name;
    const receiverName = nameFromNode(bound.receiverNode);

    if (Array.isArray(receiver)) {
      return this.listMethod(receiver, receiverName, name, args, kwargs, line);
    }
    if (typeof receiver === "string") {
      return this.stringMethod(receiver, name, args, kwargs, line);
    }
    if (receiver instanceof PyDict) {
      return this.dictMethod(receiver, receiverName, name, args, kwargs, line);
    }
    if (receiver instanceof PySet) {
      return this.setMethod(receiver, receiverName, name, args, kwargs, line);
    }
    if (receiver instanceof PyDeque) {
      return this.dequeMethod(receiver, receiverName, name, args, kwargs, line);
    }
    if (receiver instanceof PyIterator) {
      if (name === "__next__") {
        if (receiver.index >= receiver.items.length) throw new PyError("StopIteration: iterator exhausted", line);
        return receiver.items[receiver.index++];
      }
      if (name === "__iter__") return receiver;
    }
    if (receiver instanceof PyTuple) {
      if (name === "count") return receiver.items.filter((item) => pyEquals(item, args[0])).length;
      if (name === "index") {
        const idx = receiver.items.findIndex((item) => pyEquals(item, args[0]));
        if (idx === -1) throw new PyError("ValueError: tuple.index(x): x not in tuple", line);
        return idx;
      }
    }
    throw new PyError(`'${typeName(receiver)}' object has no attribute '${name}'`, line);
  }

  snapshot(list) {
    return toPlain(list, { maxArray: 64, nestedMax: 24 });
  }

  dictEntries(dict) {
    return Array.from(dict.map.entries()).map(([key, value]) => [
      String(key).replace(/^[a-z]+:/, ""),
      toPlain(value, { maxArray: 8 }),
    ]);
  }

  notifyListMutation(list, receiverName, line, extra = {}) {
    if (!receiverName) return;
    this.emit("ARRAY_WRITE", {
      name: receiverName,
      array: this.snapshot(list),
      ...extra,
    }, line);
    if (/stack|stk/i.test(receiverName)) {
      if (extra.operation === "push") {
        this.emit("STACK_PUSH", {
          name: receiverName,
          value: extra.value,
          stack: this.snapshot(list),
        }, line);
      } else if (extra.operation === "pop") {
        this.emit("STACK_POP", {
          name: receiverName,
          value: extra.value,
          stack: this.snapshot(list),
        }, line);
      }
    }
    if (/^(queue|q)$/i.test(receiverName)) {
      if (extra.operation === "push") {
        this.emit("QUEUE_ENQUEUE", {
          name: receiverName,
          value: extra.value,
          queue: this.snapshot(list),
        }, line);
      } else if (extra.operation === "pop") {
        this.emit("QUEUE_DEQUEUE", {
          name: receiverName,
          value: extra.value,
          queue: this.snapshot(list),
        }, line);
      }
    }
    if (/^(visited|seen|order|traversal)$/i.test(receiverName)) {
      if (extra.value !== undefined && typeof extra.value !== "object") {
        this.emit("GRAPH_VISIT", { node: toPlain(extra.value) }, line);
      }
    }
  }

  listMethod(list, receiverName, name, args, kwargs, line) {
    switch (name) {
      case "append": {
        if (args.length !== 1) throw new PyError("append() takes exactly one argument", line);
        list.push(args[0]);
        this.notifyListMutation(list, receiverName, line, { operation: "push", value: toPlain(args[0]), index: list.length - 1 });
        return null;
      }
      case "pop": {
        const index = args.length ? this.normalizeIndex(args[0], list.length, line) : list.length - 1;
        if (!list.length) throw new PyError("IndexError: pop from empty list", line);
        const value = list.splice(index, 1)[0];
        this.notifyListMutation(list, receiverName, line, {
          operation: index === 0 ? "pop" : "pop",
          value: toPlain(value),
          index,
        });
        return value;
      }
      case "insert": {
        if (args.length !== 2) throw new PyError("insert() takes 2 arguments", line);
        const index = Math.max(0, Math.min(args[0], list.length));
        list.splice(index, 0, args[1]);
        this.notifyListMutation(list, receiverName, line, { operation: "push", value: toPlain(args[1]), index });
        return null;
      }
      case "remove": {
        const index = list.findIndex((item) => pyEquals(item, args[0]));
        if (index === -1) throw new PyError("ValueError: value not in list", line);
        list.splice(index, 1);
        this.notifyListMutation(list, receiverName, line, { operation: "pop", value: toPlain(args[0]), index });
        return null;
      }
      case "extend": {
        const items = this.iterableToArray(args[0], line);
        list.push(...items);
        this.notifyListMutation(list, receiverName, line);
        return null;
      }
      case "sort": {
        const reverse = Boolean(kwargs.reverse);
        const keyFn = kwargs.key || null;
        const decorated = list.map((value, index) => ({
          value,
          key: keyFn ? this.invokeValue(keyFn, [value], line) : value,
          index,
        }));
        decorated.sort((a, b) => {
          const cmp = compareValues(a.key, b.key);
          return reverse ? -cmp : cmp;
        });
        for (let i = 0; i < list.length; i += 1) list[i] = decorated[i].value;
        this.notifyListMutation(list, receiverName, line);
        return null;
      }
      case "reverse": {
        list.reverse();
        this.notifyListMutation(list, receiverName, line);
        return null;
      }
      case "count": {
        return list.filter((item) => pyEquals(item, args[0])).length;
      }
      case "index": {
        const index = list.findIndex((item) => pyEquals(item, args[0]));
        if (index === -1) throw new PyError("ValueError: value is not in list", line);
        return index;
      }
      case "copy":
        return list.slice();
      case "clear":
        list.length = 0;
        this.notifyListMutation(list, receiverName, line);
        return null;
      default:
        throw new PyError(`'list' object has no attribute '${name}'`, line);
    }
  }

  stringMethod(value, name, args, kwargs, line) {
    switch (name) {
      case "startswith":
        return value.startsWith(args[0], args[1] || 0);
      case "endswith":
        return value.endsWith(args[0]);
      case "lower":
        return value.toLowerCase();
      case "upper":
        return value.toUpperCase();
      case "swapcase":
        return Array.from(value)
          .map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()))
          .join("");
      case "strip":
        return args.length ? value.replace(new RegExp(`^[${escapeRegExp(args[0])}]+|[${escapeRegExp(args[0])}]+$`, "g"), "") : value.trim();
      case "lstrip":
        return args.length ? value.replace(new RegExp(`^[${escapeRegExp(args[0])}]+`), "") : value.replace(/^\s+/, "");
      case "rstrip":
        return args.length ? value.replace(new RegExp(`[${escapeRegExp(args[0])}]+$`), "") : value.replace(/\s+$/, "");
      case "split": {
        if (!args.length) return value.trim() === "" ? [] : value.trim().split(/\s+/);
        return value.split(args[0]);
      }
      case "join": {
        const items = this.iterableToArray(args[0], line);
        return items.map((item) => String(item)).join(value);
      }
      case "replace":
        return value.split(args[0]).join(args[1]);
      case "find":
        return value.indexOf(args[0]);
      case "index": {
        const idx = value.indexOf(args[0], args[1] || 0);
        if (idx === -1) throw new PyError("ValueError: substring not found", line);
        return idx;
      }
      case "count":
        return value.split(args[0]).length - 1;
      case "isdigit":
        return value.length > 0 && /^[0-9]+$/.test(value);
      case "isalpha":
        return value.length > 0 && /^[A-Za-z]+$/.test(value);
      case "isalnum":
        return value.length > 0 && /^[A-Za-z0-9]+$/.test(value);
      case "isspace":
        return value.length > 0 && /^\s+$/.test(value);
      case "capitalize":
        return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
      case "title":
        return value.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
      case "zfill": {
        if (args.length !== 1) throw new PyError("zfill() takes exactly one argument", line);
        const width = Math.trunc(args[0]);
        if (!Number.isFinite(width) || value.length >= width) return value;
        const sign = value[0] === "+" || value[0] === "-" ? value[0] : "";
        const body = sign ? value.slice(1) : value;
        return sign + body.padStart(width - sign.length, "0");
      }
      case "rjust":
      case "ljust": {
        if (args.length < 1 || args.length > 2) throw new PyError(`${name}() takes 1 or 2 arguments`, line);
        const width = Math.trunc(args[0]);
        const fill = args.length > 1 ? String(args[1]) : " ";
        if (fill.length !== 1) throw new PyError("The fill character must be exactly one character long", line);
        if (!Number.isFinite(width) || value.length >= width) return value;
        const padding = fill.repeat(width - value.length);
        return name === "rjust" ? padding + value : value + padding;
      }
      case "partition":
      case "rpartition": {
        if (args.length !== 1) throw new PyError(`${name}() takes exactly one argument`, line);
        const separator = String(args[0]);
        if (!separator) throw new PyError("empty separator", line);
        const index = name === "partition" ? value.indexOf(separator) : value.lastIndexOf(separator);
        if (index === -1) {
          return name === "partition"
            ? new PyTuple([value, "", ""])
            : new PyTuple(["", "", value]);
        }
        return new PyTuple([
          value.slice(0, index),
          separator,
          value.slice(index + separator.length),
        ]);
      }
      case "format":
        return this.formatString(value, args, kwargs, line);
      default:
        throw new PyError(`'str' object has no attribute '${name}'`, line);
    }
  }

  dictMethod(dict, receiverName, name, args, kwargs, line) {
    switch (name) {
      case "get": {
        const key = hashKey(args[0]);
        return dict.map.has(key) ? dict.map.get(key) : (args.length > 1 ? args[1] : null);
      }
      case "keys":
        return Array.from(dict.map.keys()).map((key) => this.unhashKey(key));
      case "values":
        return Array.from(dict.map.values());
      case "items":
        return Array.from(dict.map.entries()).map(([key, value]) => new PyTuple([this.unhashKey(key), value]));
      case "setdefault": {
        const key = hashKey(args[0]);
        if (!dict.map.has(key)) dict.map.set(key, args[1] !== undefined ? args[1] : null);
        if (receiverName) this.emit("MAP_SET", { name: receiverName, entries: this.dictEntries(dict) }, line);
        return dict.map.get(key);
      }
      case "pop": {
        const key = hashKey(args[0]);
        if (!dict.map.has(key)) {
          if (args.length > 1) return args[1];
          throw new PyError(`KeyError: ${this.repr(args[0])}`, line);
        }
        const value = dict.map.get(key);
        dict.map.delete(key);
        if (receiverName) this.emit("MAP_SET", { name: receiverName, entries: this.dictEntries(dict) }, line);
        return value;
      }
      case "copy": {
        const out = new PyDict();
        for (const [key, value] of dict.map.entries()) out.map.set(key, value);
        return out;
      }
      case "update": {
        const other = args[0];
        if (other instanceof PyDict) {
          for (const [key, value] of other.map.entries()) dict.map.set(key, value);
        } else {
          throw new PyError("dict.update() currently requires a dict", line);
        }
        if (receiverName) this.emit("MAP_SET", { name: receiverName, entries: this.dictEntries(dict) }, line);
        return null;
      }
      case "clear": {
        dict.map.clear();
        if (receiverName) this.emit("MAP_SET", { name: receiverName, entries: [] }, line);
        return null;
      }
      case "popitem": {
        const entries = Array.from(dict.map.entries());
        if (!entries.length) throw new PyError("KeyError: 'popitem(): dictionary is empty'", line);
        const [lastKey, lastVal] = entries[entries.length - 1];
        dict.map.delete(lastKey);
        if (receiverName) this.emit("MAP_SET", { name: receiverName, entries: this.dictEntries(dict) }, line);
        return new PyTuple([this.unhashKey(lastKey), lastVal]);
      }
      default:
        throw new PyError(`'dict' object has no attribute '${name}'`, line);
    }
  }

  setMethod(set, receiverName, name, args, kwargs, line) {
    switch (name) {
      case "add": {
        set.set.add(args[0]);
        if (receiverName) this.emit("SET_UPDATE", { name: receiverName, entries: Array.from(set.set.values()) }, line);
        if (receiverName && /^(visited|seen)$/i.test(receiverName) && typeof args[0] !== "object") {
          this.emit("GRAPH_VISIT", { node: toPlain(args[0]) }, line);
        }
        return null;
      }
      case "remove": {
        if (!set.set.has(args[0])) throw new PyError(`KeyError: ${this.repr(args[0])}`, line);
        set.set.delete(args[0]);
        if (receiverName) this.emit("SET_UPDATE", { name: receiverName, entries: Array.from(set.set.values()) }, line);
        return null;
      }
      case "discard":
        set.set.delete(args[0]);
        if (receiverName) this.emit("SET_UPDATE", { name: receiverName, entries: Array.from(set.set.values()) }, line);
        return null;
      case "update": {
        const items = this.iterableToArray(args[0], line);
        for (const item of items) set.set.add(item);
        if (receiverName) this.emit("SET_UPDATE", { name: receiverName, entries: Array.from(set.set.values()) }, line);
        return null;
      }
      case "clear": {
        set.set.clear();
        if (receiverName) this.emit("SET_UPDATE", { name: receiverName, entries: [] }, line);
        return null;
      }
      case "union": {
        const out = new PySet();
        for (const v of set.set.values()) out.set.add(v);
        for (const arg of args) {
          for (const v of this.iterableToArray(arg, line)) out.set.add(v);
        }
        return out;
      }
      case "intersection": {
        const out = new PySet();
        const others = args.map((a) => new Set(this.iterableToArray(a, line)));
        for (const v of set.set.values()) {
          if (others.every((s) => s.has(v))) out.set.add(v);
        }
        return out;
      }
      case "difference": {
        const out = new PySet();
        const exclude = new Set();
        for (const arg of args) {
          for (const v of this.iterableToArray(arg, line)) exclude.add(v);
        }
        for (const v of set.set.values()) {
          if (!exclude.has(v)) out.set.add(v);
        }
        return out;
      }
      case "symmetric_difference": {
        const other = new Set(this.iterableToArray(args[0], line));
        const out = new PySet();
        for (const v of set.set.values()) if (!other.has(v)) out.set.add(v);
        for (const v of other.values()) if (!set.set.has(v)) out.set.add(v);
        return out;
      }
      case "copy": {
        const out = new PySet();
        for (const value of set.set.values()) out.set.add(value);
        return out;
      }
      default:
        throw new PyError(`'set' object has no attribute '${name}'`, line);
    }
  }

  dequeMethod(deque, receiverName, name, args, kwargs, line) {
    switch (name) {
      case "append": {
        deque.items.push(args[0]);
        if (receiverName) this.emit("ARRAY_WRITE", { name: receiverName, array: this.snapshot(deque.items) }, line);
        this.emit("QUEUE_ENQUEUE", {
          name: receiverName || "queue",
          value: toPlain(args[0]),
          queue: this.snapshot(deque.items),
        }, line);
        return null;
      }
      case "appendleft": {
        deque.items.unshift(args[0]);
        if (receiverName) this.emit("ARRAY_WRITE", { name: receiverName, array: this.snapshot(deque.items) }, line);
        this.emit("QUEUE_ENQUEUE", {
          name: receiverName || "queue",
          value: toPlain(args[0]),
          front: true,
          queue: this.snapshot(deque.items),
        }, line);
        return null;
      }
      case "popleft": {
        if (!deque.items.length) throw new PyError("IndexError: pop from an empty deque", line);
        const value = deque.items.shift();
        if (receiverName) this.emit("ARRAY_WRITE", { name: receiverName, array: this.snapshot(deque.items) }, line);
        this.emit("QUEUE_DEQUEUE", {
          name: receiverName || "queue",
          value: toPlain(value),
          queue: this.snapshot(deque.items),
        }, line);
        return value;
      }
      case "pop": {
        if (!deque.items.length) throw new PyError("IndexError: pop from an empty deque", line);
        const value = deque.items.pop();
        if (receiverName) this.emit("ARRAY_WRITE", { name: receiverName, array: this.snapshot(deque.items) }, line);
        this.emit("QUEUE_DEQUEUE", {
          name: receiverName || "queue",
          value: toPlain(value),
          fromBack: true,
          queue: this.snapshot(deque.items),
        }, line);
        return value;
      }
      case "extend": {
        const items = this.iterableToArray(args[0], line);
        deque.items.push(...items);
        return null;
      }
      case "extendleft": {
        const items = this.iterableToArray(args[0], line);
        deque.items.unshift(...items.slice().reverse());
        return null;
      }
      default:
        throw new PyError(`'deque' object has no attribute '${name}'`, line);
    }
  }

  invokeValue(fn, args, line) {
    if (fn instanceof PyFunction) return this.callUserFunction(fn, args, line);
    if (fn instanceof PyLambda) return this.callLambda(fn, args, line);
    if (fn instanceof PyBuiltin) return fn.fn(this, args, {}, { line, argNodes: [], node: null });
    throw new PyError(`'${typeName(fn)}' object is not callable`, line);
  }

  unhashKey(key) {
    return decodeHashKey(key);
  }

  repr(value) {
    if (value === null) return "None";
    if (value === true) return "True";
    if (value === false) return "False";
    if (typeof value === "string") return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
    if (typeof value === "number") return String(value);
    if (Array.isArray(value)) return `[${value.map((item) => this.repr(item)).join(", ")}]`;
    if (value instanceof PyTuple) return `(${value.items.map((item) => this.repr(item)).join(", ")})`;
    if (value instanceof PyDict) {
      return `{${Array.from(value.map.entries()).map(([key, val]) => `${this.unhashKey(key)}: ${this.repr(val)}`).join(", ")}}`;
    }
    if (value instanceof PySet) return `{${Array.from(value.set.values()).map((item) => this.repr(item)).join(", ")}}`;
    if (value instanceof PyDeque) return `deque(${this.repr(value.items)})`;
    if (value instanceof PyRange) return `range(${value.start}, ${value.stop}, ${value.step})`;
    if (value instanceof PyFunction) return `<function ${value.name}>`;
    if (value instanceof PyLambda) return "<function <lambda>>";
    if (value instanceof PyClass) return `<class '${value.name}'>`;
    if (value instanceof PyType) return `<class '${value.name}'>`;
    if (value instanceof PyInstance) return `<${value.pyClass.name} object>`;
    if (value instanceof PyIterator) return "<iterator object>";
    if (value instanceof PyExceptionValue) return value.message;
    return String(value);
  }

  display(value) {
    if (typeof value === "string") return value;
    if (value instanceof PyExceptionValue) return value.message;
    return this.repr(value);
  }

  createBuiltins() {
    const map = new Map();
    const builtin = (name) => new PyBuiltin(name, (interp, args, kwargs, info) => this.builtinCall(name, args, kwargs, info));
    for (const name of [
      "print", "len", "range", "max", "min", "abs", "sum", "sorted", "reversed",
      "enumerate", "zip", "int", "float", "str", "bool", "list", "tuple", "set",
      "dict", "deque", "any", "all", "round", "repr", "ord", "chr",
      "isinstance", "divmod", "hex", "type", "iter", "next",
      "Exception", "ValueError", "TypeError", "KeyError", "IndexError", "ZeroDivisionError", "RuntimeError",
    ]) {
      map.set(name, builtin(name));
    }
    return map;
  }

  builtinCall(name, args, kwargs, info) {
    const line = info.line;
    switch (name) {
      case "print": {
        const sep = kwargs.sep !== undefined ? String(kwargs.sep) : " ";
        const end = kwargs.end !== undefined ? String(kwargs.end) : "\n";
        const text = args.map((arg) => this.display(arg)).join(sep) + end;
        this.write(text);
        return null;
      }
      case "len": {
        if (args.length !== 1) throw new PyError("len() takes exactly one argument", line);
        const value = args[0];
        if (typeof value === "string") return value.length;
        if (Array.isArray(value)) return value.length;
        if (value instanceof PyTuple) return value.items.length;
        if (value instanceof PyDict) return value.map.size;
        if (value instanceof PySet) return value.set.size;
        if (value instanceof PyDeque) return value.items.length;
        if (value instanceof PyRange) return value.toArray().length;
        throw new PyError(`object of type '${typeName(value)}' has no len()`, line);
      }
      case "range": {
        if (args.length === 1) return new PyRange(0, args[0], 1);
        if (args.length === 2) return new PyRange(args[0], args[1], 1);
        if (args.length === 3) {
          if (args[2] === 0) throw new PyError("range() arg 3 must not be zero", line);
          return new PyRange(args[0], args[1], args[2]);
        }
        throw new PyError("range() expects 1 to 3 arguments", line);
      }
      case "max":
      case "min": {
        let values;
        if (args.length === 1) values = this.iterableToArray(args[0], line);
        else values = args;
        if (!values.length) throw new PyError(`${name}() arg is an empty sequence`, line);
        let best = values[0];
        for (const value of values.slice(1)) {
          const cmp = compareValues(value, best);
          if ((name === "max" && cmp > 0) || (name === "min" && cmp < 0)) best = value;
        }
        return best;
      }
      case "abs": {
        if (typeof args[0] !== "number") throw new PyError("abs() requires a number", line);
        return Math.abs(args[0]);
      }
      case "sum": {
        const values = this.iterableToArray(args[0], line);
        let total = args.length > 1 ? args[1] : 0;
        for (const value of values) total += value;
        return total;
      }
      case "sorted": {
        const values = this.iterableToArray(args[0], line);
        const reverse = Boolean(kwargs.reverse);
        const keyFn = kwargs.key || null;
        const decorated = values.map((value) => ({
          value,
          key: keyFn ? this.invokeValue(keyFn, [value], line) : value,
        }));
        decorated.sort((a, b) => (reverse ? -1 : 1) * compareValues(a.key, b.key));
        return decorated.map((entry) => entry.value);
      }
      case "reversed":
        return this.iterableToArray(args[0], line).slice().reverse();
      case "enumerate": {
        const values = this.iterableToArray(args[0], line);
        const start = args[1] || 0;
        return values.map((value, index) => new PyTuple([index + start, value]));
      }
      case "zip": {
        const arrays = args.map((arg) => this.iterableToArray(arg, line));
        const length = Math.min(...arrays.map((array) => array.length));
        const out = [];
        for (let i = 0; i < length; i += 1) out.push(new PyTuple(arrays.map((array) => array[i])));
        return out;
      }
      case "int": {
        if (!args.length) return 0;
        if (typeof args[0] === "string") {
          const base = args[1] || 10;
          const raw = args[0].trim().replace(/_/g, "");
          const valid = base === 10
            ? /^[+-]?\d+$/.test(raw)
            : base === 16
              ? /^[+-]?(?:0[xX])?[0-9a-fA-F]+$/.test(raw)
              : base === 2
                ? /^[+-]?(?:0[bB])?[01]+$/.test(raw)
                : base === 8
                  ? /^[+-]?(?:0[oO])?[0-7]+$/.test(raw)
                  : !Number.isNaN(parseInt(raw, base));
          if (!valid || !raw) {
            throw new PyError(`ValueError: invalid literal for int() with base ${base}: ${this.repr(args[0])}`, line, "runtime", "ValueError");
          }
          const cleaned = raw.replace(/^(0[xXbBoO])/, "");
          return parseInt(cleaned, base);
        }
        if (typeof args[0] === "boolean") return args[0] ? 1 : 0;
        if (typeof args[0] !== "number") {
          throw new PyError(`TypeError: int() argument must be a string or real number, not '${typeName(args[0])}'`, line, "runtime", "TypeError");
        }
        return Math.trunc(args[0]);
      }
      case "float": {
        if (!args.length) return 0.0;
        if (typeof args[0] === "string") {
          const raw = args[0].trim();
          const num = Number(raw);
          if (!raw || Number.isNaN(num)) {
            throw new PyError(`ValueError: could not convert string to float: ${this.repr(args[0])}`, line, "runtime", "ValueError");
          }
          return num;
        }
        if (typeof args[0] === "boolean") return args[0] ? 1.0 : 0.0;
        return Number(args[0]);
      }
      case "str":
        return args.length ? this.display(args[0]) : "";
      case "bool":
        return args.length ? truthy(args[0]) : false;
      case "list":
        return args.length ? this.iterableToArray(args[0], line) : [];
      case "tuple":
        return new PyTuple(args.length ? this.iterableToArray(args[0], line) : []);
      case "set": {
        const set = new PySet();
        if (args.length) for (const value of this.iterableToArray(args[0], line)) set.set.add(value);
        return set;
      }
      case "dict": {
        const d = new PyDict();
        if (args.length) {
          if (args[0] instanceof PyDict) {
            for (const [k, v] of args[0].map.entries()) d.map.set(k, v);
          } else {
            for (const item of this.iterableToArray(args[0], line)) {
              const pair = this.iterableToArray(item, line);
              if (pair.length !== 2) throw new PyError("ValueError: dictionary update sequence element has invalid length", line);
              d.map.set(hashKey(pair[0]), pair[1]);
            }
          }
        }
        for (const [k, v] of Object.entries(kwargs || {})) d.map.set(hashKey(k), v);
        return d;
      }
      case "deque":
        return new PyDeque(args.length ? this.iterableToArray(args[0], line) : []);
      case "any":
        return this.iterableToArray(args[0], line).some((value) => truthy(value));
      case "all":
        return this.iterableToArray(args[0], line).every((value) => truthy(value));
      case "round":
        return Math.round(args[0]);
      case "repr":
        return this.repr(args[0]);
      case "ord":
        return String(args[0]).charCodeAt(0);
      case "chr":
        return String.fromCharCode(args[0]);
      case "isinstance": {
        if (args.length !== 2) throw new PyError("isinstance() takes exactly 2 arguments", line);
        return this.isInstance(args[0], args[1], line);
      }
      case "divmod": {
        if (args.length !== 2) throw new PyError("divmod() takes exactly 2 arguments", line);
        const left = args[0];
        const right = args[1];
        if (typeof left !== "number" || typeof right !== "number") {
          throw new PyError("divmod() requires two numbers", line);
        }
        if (right === 0) throw new PyError("ZeroDivisionError: integer division or modulo by zero", line);
        return new PyTuple([Math.floor(left / right), ((left % right) + right) % right]);
      }
      case "hex": {
        if (args.length !== 1) throw new PyError("hex() takes exactly one argument", line);
        const value = args[0];
        if (typeof value !== "number" || !Number.isInteger(value)) {
          throw new PyError(`hex() argument must be an integer, not ${typeName(value)}`, line);
        }
        return value < 0 ? `-0x${Math.abs(value).toString(16)}` : `0x${value.toString(16)}`;
      }
      case "type": {
        if (args.length !== 1) throw new PyError("type() takes 1 argument", line);
        return new PyType(typeName(args[0]), args[0]);
      }
      case "iter": {
        if (args.length !== 1) throw new PyError("iter() takes 1 argument", line);
        if (args[0] instanceof PyIterator) return args[0];
        return new PyIterator(this.iterableToArray(args[0], line));
      }
      case "next": {
        if (args.length < 1 || args.length > 2) throw new PyError("next() takes 1 or 2 arguments", line);
        const it = args[0];
        if (!(it instanceof PyIterator)) throw new PyError(`TypeError: '${typeName(it)}' object is not an iterator`, line);
        if (it.index >= it.items.length) {
          if (args.length === 2) return args[1];
          throw new PyError("StopIteration: iterator exhausted", line);
        }
        return it.items[it.index++];
      }
      case "Exception":
      case "ValueError":
      case "TypeError":
      case "KeyError":
      case "IndexError":
      case "ZeroDivisionError":
      case "RuntimeError": {
        const msg = args.length ? this.display(args[0]) : "";
        return new PyExceptionValue(name, msg);
      }
      default:
        throw new PyError(`Unknown builtin '${name}'`, line);
    }
  }

  makeMathModule() {
    const wrap1 = (fnName, fn) => new PyBuiltin(fnName, (interp, args, kwargs, info) => {
      if (typeof args[0] !== "number") throw new PyError(`TypeError: must be real number, not ${typeName(args[0])}`, info.line);
      return fn(args[0]);
    });
    const wrap2 = (fnName, fn) => new PyBuiltin(fnName, (interp, args, kwargs, info) => {
      if (typeof args[0] !== "number" || typeof args[1] !== "number") throw new PyError(`TypeError: must be real number`, info.line);
      return fn(args[0], args[1]);
    });
    const factorial = new PyBuiltin("factorial", (interp, args, kwargs, info) => {
      const n = Math.trunc(args[0]);
      if (n < 0) throw new PyError("ValueError: factorial() not defined for negative values", info.line);
      let acc = 1;
      for (let i = 2; i <= n; i += 1) acc *= i;
      return acc;
    });
    const gcd = wrap2("gcd", (a, b) => {
      let x = Math.abs(Math.trunc(a));
      let y = Math.abs(Math.trunc(b));
      while (y !== 0) { const t = x % y; x = y; y = t; }
      return x;
    });
    const isqrt = wrap1("isqrt", (n) => {
      if (n < 0) throw new PyError("ValueError: isqrt() argument must be nonnegative", this.currentLine);
      return Math.floor(Math.sqrt(Math.trunc(n)));
    });
    return new PyModule("math", {
      pi: Math.PI,
      e: Math.E,
      sqrt: wrap1("sqrt", (n) => {
        if (n < 0) throw new PyError("ValueError: math domain error", this.currentLine);
        return Math.sqrt(n);
      }),
      floor: wrap1("floor", Math.floor),
      ceil: wrap1("ceil", Math.ceil),
      fabs: wrap1("fabs", Math.abs),
      pow: wrap2("pow", Math.pow),
      log: wrap1("log", Math.log),
      log10: wrap1("log10", Math.log10),
      sin: wrap1("sin", Math.sin),
      cos: wrap1("cos", Math.cos),
      factorial,
      gcd,
      isqrt,
    });
  }

  makeJsonModule() {
    return new PyModule("json", {
      dumps: new PyBuiltin("dumps", (interp, args) => JSON.stringify(toPlain(args[0]))),
      loads: new PyBuiltin("loads", (interp, args, kwargs, info) => {
        try {
          return fromPlain(JSON.parse(String(args[0])));
        } catch (err) {
          throw new PyError(`ValueError: Invalid JSON (${err.message})`, info.line, "runtime", "ValueError");
        }
      }),
    });
  }

  makeRandomModule() {
    const nextRand = () => {
      this.rngSeed = (this.rngSeed * 1664525 + 1013904223) >>> 0;
      return this.rngSeed / 4294967296;
    };
    return new PyModule("random", {
      seed: new PyBuiltin("seed", (interp, args) => {
        const s = Number(args[0]);
        this.rngSeed = (Number.isFinite(s) ? Math.trunc(s) : 42) >>> 0;
        return null;
      }),
      random: new PyBuiltin("random", () => nextRand()),
      randint: new PyBuiltin("randint", (interp, args, kwargs, info) => {
        const a = Math.trunc(args[0]);
        const b = Math.trunc(args[1]);
        if (a > b) throw new PyError("ValueError: empty range for randint()", info.line);
        return a + Math.floor(nextRand() * (b - a + 1));
      }),
      randrange: new PyBuiltin("randrange", (interp, args, kwargs, info) => {
        const start = args.length >= 2 ? Math.trunc(args[0]) : 0;
        const stop = args.length >= 2 ? Math.trunc(args[1]) : Math.trunc(args[0]);
        if (stop <= start) throw new PyError("ValueError: empty range for randrange()", info.line);
        return start + Math.floor(nextRand() * (stop - start));
      }),
      choice: new PyBuiltin("choice", (interp, args, kwargs, info) => {
        const arr = interp.iterableToArray(args[0], info.line);
        if (!arr.length) throw new PyError("IndexError: cannot choose from an empty sequence", info.line);
        return arr[Math.floor(nextRand() * arr.length)];
      }),
      shuffle: new PyBuiltin("shuffle", (interp, args, kwargs, info) => {
        if (!Array.isArray(args[0])) throw new PyError("TypeError: shuffle() requires a mutable list", info.line);
        for (let i = args[0].length - 1; i > 0; i -= 1) {
          const j = Math.floor(nextRand() * (i + 1));
          const tmp = args[0][i];
          args[0][i] = args[0][j];
          args[0][j] = tmp;
        }
        return null;
      }),
    });
  }

  makeHeapqModule() {
    const heapPush = new PyBuiltin("heappush", (interp, args, kwargs, info) => {
      const heap = args[0];
      if (!Array.isArray(heap)) throw new PyError("heappush() requires a list", info.line);
      const value = args[1];
      heap.push(value);
      siftUp(heap, heap.length - 1);
      const name = nameFromNode(info.argNodes[0]);
      interp.emit("HEAP_PUSH", { name: name || "heap", value: toPlain(value), heap: interp.snapshot(heap) }, info.line);
      if (name) interp.emit("ARRAY_WRITE", { name, array: interp.snapshot(heap) }, info.line);
      return null;
    });
    const heapPop = new PyBuiltin("heappop", (interp, args, kwargs, info) => {
      const heap = args[0];
      if (!Array.isArray(heap)) throw new PyError("heappop() requires a list", info.line);
      if (!heap.length) throw new PyError("IndexError: index out of range", info.line);
      const value = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        siftDown(heap, 0);
      }
      const name = nameFromNode(info.argNodes[0]);
      interp.emit("HEAP_POP", { name: name || "heap", value: toPlain(value), heap: interp.snapshot(heap) }, info.line);
      if (name) interp.emit("ARRAY_WRITE", { name, array: interp.snapshot(heap) }, info.line);
      return value;
    });
    const heapify = new PyBuiltin("heapify", (interp, args, kwargs, info) => {
      const heap = args[0];
      if (!Array.isArray(heap)) throw new PyError("heapify() requires a list", info.line);
      for (let i = Math.floor(heap.length / 2) - 1; i >= 0; i -= 1) siftDown(heap, i);
      return null;
    });
    return new PyModule("heapq", { heappush: heapPush, heappop: heapPop, heapify });
  }

  makeCollectionsModule() {
    const deque = new PyBuiltin("deque", (interp, args, kwargs, info) => {
      const items = args.length ? interp.iterableToArray(args[0], info.line) : [];
      return new PyDeque(items);
    });
    return new PyModule("collections", { deque });
  }
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function siftUp(heap, index) {
  let i = index;
  while (i > 0) {
    const parent = Math.floor((i - 1) / 2);
    if (compareValues(heap[i], heap[parent]) < 0) {
      const temp = heap[i];
      heap[i] = heap[parent];
      heap[parent] = temp;
      i = parent;
    } else break;
  }
}

function siftDown(heap, index) {
  let i = index;
  const length = heap.length;
  while (true) {
    let smallest = i;
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    if (left < length && compareValues(heap[left], heap[smallest]) < 0) smallest = left;
    if (right < length && compareValues(heap[right], heap[smallest]) < 0) smallest = right;
    if (smallest === i) break;
    const temp = heap[i];
    heap[i] = heap[smallest];
    heap[smallest] = temp;
    i = smallest;
  }
}

export function executePython(code, options = {}) {
  const started = (typeof performance !== "undefined" ? performance.now() : Date.now());
  const interpreter = new Interpreter({
    collectEvents: options.collectEvents !== false,
    maxEvents: options.maxEvents || 1600,
    maxSteps: options.maxSteps || 250000,
  });
  try {
    const result = interpreter.run(code, {
      functionName: options.functionName || null,
      args: options.args || [],
    });
    const ended = (typeof performance !== "undefined" ? performance.now() : Date.now());
    return {
      ok: true,
      value: toPlain(result.value, { maxArray: Infinity }),
      rawValue: result.value,
      events: result.events,
      output: result.output.join(""),
      outputChunks: result.output,
      truncated: result.truncated,
      steps: result.steps,
      durationMs: Math.max(1, Math.round(ended - started)),
      error: null,
    };
  } catch (error) {
    const ended = (typeof performance !== "undefined" ? performance.now() : Date.now());
    return {
      ok: false,
      value: null,
      events: interpreter.events,
      output: interpreter.output.join(""),
      outputChunks: interpreter.output,
      truncated: interpreter.truncated,
      steps: interpreter.steps,
      durationMs: Math.max(1, Math.round(ended - started)),
      error: {
        message: error.message || String(error),
        line: error.line || 0,
        kind: error.kind || (error.name === "PythonSyntaxError" ? "parse" : "runtime"),
      },
    };
  }
}

export function deepEqual(actual, expected) {
  if (actual === expected) return true;
  if (actual === null || expected === null) return false;
  if (typeof actual !== typeof expected) return false;
  if (Array.isArray(actual) && Array.isArray(expected)) {
    if (actual.length !== expected.length) return false;
    for (let i = 0; i < actual.length; i += 1) {
      if (!deepEqual(actual[i], expected[i])) return false;
    }
    return true;
  }
  if (typeof actual === "object" && typeof expected === "object") {
    const actualKeys = Object.keys(actual).sort();
    const expectedKeys = Object.keys(expected).sort();
    if (actualKeys.length !== expectedKeys.length) return false;
    for (let i = 0; i < actualKeys.length; i += 1) {
      if (actualKeys[i] !== expectedKeys[i]) return false;
      if (!deepEqual(actual[actualKeys[i]], expected[expectedKeys[i]])) return false;
    }
    return true;
  }
  return false;
}

export function unorderedEqual(actual, expected) {
  if (!Array.isArray(actual) || !Array.isArray(expected)) return deepEqual(actual, expected);
  if (actual.length !== expected.length) return false;
  const canonical = (list) => list.map((item) => JSON.stringify(item)).sort();
  return deepEqual(canonical(actual), canonical(expected));
}

export { toPlain, fromPlain, typeName, truthy };

export { Parser as __Parser };

