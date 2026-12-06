Error.stackTraceLimit = 100;
import { tokenizeProgram, __Parser } from "./core/interpreter.js";
const code = `def valid_parentheses(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []`;
const origSimple = __Parser.prototype.parseSimpleStatement;
__Parser.prototype.parseSimpleStatement = function() {
  console.log("simple start pos", this.pos, "token", this.peek().type, JSON.stringify(this.peek().value));
  return origSimple.call(this);
};
const origPrimary = __Parser.prototype.parsePrimary;
__Parser.prototype.parsePrimary = function() {
  try { return origPrimary.call(this); } catch(e) {
    console.log("parsePrimary error at pos", this.pos, "token", this.peek().type, JSON.stringify(this.peek().value));
    console.log(this.tokens.slice(Math.max(0,this.pos-5), this.pos+5).map(t=>`${t.type}:${JSON.stringify(t.value)}`).join(" | "));
    throw e;
  }
};
try {
  const parser = new __Parser(tokenizeProgram(code));
  console.log(JSON.stringify(parser.parseModule(), null, 2));
} catch (e) {
  console.log(e.message, e.line);
}
