import { STAGE1_LESSONS, STAGE1_PROBLEMS, STAGE1_TOPICS } from "./python-stage1.js";
import { STAGE2_LESSONS, STAGE2_PROBLEMS, STAGE2_TOPICS } from "./python-stage2.js";
import { STAGE3_LESSONS, STAGE3_PROBLEMS, STAGE3_TOPICS } from "./python-stage3.js";
import { STAGE4_LESSONS, STAGE4_PROBLEMS, STAGE4_TOPICS } from "./python-stage4.js";
import { STAGE5_LESSONS, STAGE5_PROBLEMS, STAGE5_TOPICS } from "./python-stage5.js";

export const PYTHON_STAGES = [
  { id: 1, title: "Stage 1 — Python Fundamentals", shortTitle: "Fundamentals", levels: [1, 2, 3, 4], difficulty: "Beginner" },
  { id: 2, title: "Stage 2 — Control Flow & Logic", shortTitle: "Control Flow", levels: [5, 6, 7, 8], difficulty: "Beginner" },
  { id: 3, title: "Stage 3 — Data Structures & Manipulation", shortTitle: "Data Structures", levels: [9, 10, 11, 12, 13], difficulty: "Intermediate" },
  { id: 4, title: "Stage 4 — Functions & Program Organization", shortTitle: "Functions & Files", levels: [14, 15, 16, 17], difficulty: "Intermediate" },
  { id: 5, title: "Stage 5 — Intermediate Python & Projects", shortTitle: "OOP & Projects", levels: [18, 19, 20], difficulty: "Advanced" },
];

export const PYTHON_LEVELS = [
  { id: 1, stage: 1, stageTitle: "Python Fundamentals", name: "Introduction to Python", difficulty: "Beginner", minutes: 34, prerequisites: [], color: "#3B82A0", description: "What programming is, how Python interprets instructions, syntax rules, indentation, and comments." },
  { id: 2, stage: 1, stageTitle: "Python Fundamentals", name: "Variables & Memory", difficulty: "Beginner", minutes: 36, prerequisites: [1], color: "#3F87A6", description: "Variables, naming rules, reassignment, multiple unpacking, swapping, and memory references." },
  { id: 3, stage: 1, stageTitle: "Python Fundamentals", name: "Data Types", difficulty: "Beginner", minutes: 38, prerequisites: [2], color: "#438CAE", description: "Ints, floats, strings, booleans, None, type(), dynamic typing, mutability, and casting." },
  { id: 4, stage: 1, stageTitle: "Python Fundamentals", name: "Operators & Expressions", difficulty: "Beginner", minutes: 40, prerequisites: [3], color: "#4991B6", description: "Arithmetic, //, %, **, comparisons, logical, augmented, membership, identity, and precedence." },

  { id: 5, stage: 2, stageTitle: "Control Flow & Logic", name: "Input & Output", difficulty: "Beginner", minutes: 36, prerequisites: [4], color: "#2D8A9E", description: "print(), input(), reading multiple inputs, trimming, converting types, f-strings, and escapes." },
  { id: 6, stage: 2, stageTitle: "Control Flow & Logic", name: "Conditional Statements", difficulty: "Beginner", minutes: 40, prerequisites: [5], color: "#3191A5", description: "Boolean checks, if/elif/else chains, nested conditions, inline ternaries, and rule order." },
  { id: 7, stage: 2, stageTitle: "Control Flow & Logic", name: "Logical Decision Making", difficulty: "Beginner", minutes: 36, prerequisites: [6], color: "#3598AC", description: "and, or, not truth tables, truthy/falsy rules, short-circuit evaluation, and guards." },
  { id: 8, stage: 2, stageTitle: "Control Flow & Logic", name: "Loops & Iteration", difficulty: "Beginner", minutes: 62, prerequisites: [7], color: "#389FB2", description: "for and while loops, range(), break, continue, pass, nested loops, and pattern iteration." },

  { id: 9, stage: 3, stageTitle: "Data Structures & Manipulation", name: "String Fundamentals", difficulty: "Intermediate", minutes: 42, prerequisites: [8], color: "#2A9D8F", description: "Quotes, multiline strings, positive/negative indexing, slicing, len(), immutability, and in." },
  { id: 10, stage: 3, stageTitle: "Data Structures & Manipulation", name: "String Methods", difficulty: "Intermediate", minutes: 66, prerequisites: [9], color: "#33A294", description: "Case transforms, strip helpers, replace/split/join, find/index/count, and validation predicates." },
  { id: 11, stage: 3, stageTitle: "Data Structures & Manipulation", name: "Lists", difficulty: "Intermediate", minutes: 66, prerequisites: [10], color: "#3BA799", description: "Indexing, slicing, append/extend/insert, remove/pop/clear, sort/reverse, nested grids, and copies." },
  { id: 12, stage: 3, stageTitle: "Data Structures & Manipulation", name: "Tuples & Sets", difficulty: "Intermediate", minutes: 60, prerequisites: [11], color: "#43AC9E", description: "Tuple immutability & unpacking, unique sets, mutations, and Venn algebra (| & - ^)." },
  { id: 13, stage: 3, stageTitle: "Data Structures & Manipulation", name: "Dictionaries", difficulty: "Intermediate", minutes: 62, prerequisites: [12], color: "#4FB3A4", description: "Key-value maps, CRUD, get/keys/values/items/update/pop/popitem/clear, and frequency maps." },

  { id: 14, stage: 4, stageTitle: "Functions & Program Organization", name: "Functions Fundamentals", difficulty: "Intermediate", minutes: 44, prerequisites: [13], color: "#57A773", description: "def syntax, parameters, arguments, tuple returns, local vs global LEGB scope, and call flow." },
  { id: 15, stage: 4, stageTitle: "Functions & Program Organization", name: "Advanced Functions", difficulty: "Intermediate", minutes: 46, prerequisites: [14], color: "#689F66", description: "Keyword/default arguments, *args, **kwargs, anonymous lambdas, recursion, and the call stack." },
  { id: 16, stage: 4, stageTitle: "Functions & Program Organization", name: "Error Handling & Debugging", difficulty: "Intermediate", minutes: 42, prerequisites: [15], color: "#9E788F", description: "Syntax/runtime/logical errors, try/except/else/finally lifecycle, raise, and debugging." },
  { id: 17, stage: 4, stageTitle: "Functions & Program Organization", name: "Modules & File Handling", difficulty: "Intermediate", minutes: 62, prerequisites: [16], color: "#B56576", description: "import/from/as aliases, math & random, paths, read/write/append with, file errors, and JSON." },

  { id: 18, stage: 5, stageTitle: "Intermediate Python & Projects", name: "Comprehensions & Iterators", difficulty: "Advanced", minutes: 44, prerequisites: [17], color: "#8E7DBE", description: "List, conditional, nested, dict & set comprehensions, iter()/next(), yield generators, lazy eval." },
  { id: 19, stage: 5, stageTitle: "Intermediate Python & Projects", name: "Object-Oriented Programming", difficulty: "Advanced", minutes: 68, prerequisites: [18], color: "#D47A40", description: "Classes, objects, __init__, self, instance/class/static methods, encapsulation, inheritance, composition." },
  { id: 20, stage: 5, stageTitle: "Intermediate Python & Projects", name: "Python Projects & Integration", difficulty: "Advanced", minutes: 112, prerequisites: [19], color: "#E8591C", description: "Problem architecture, modular testing, and 5 real capstone systems end-to-end." },
];

export const PYTHON_TOPICS = [
  ...STAGE1_TOPICS,
  ...STAGE2_TOPICS,
  ...STAGE3_TOPICS,
  ...STAGE4_TOPICS,
  ...STAGE5_TOPICS,
];

export const PYTHON_PROBLEMS = [
  ...STAGE1_PROBLEMS,
  ...STAGE2_PROBLEMS,
  ...STAGE3_PROBLEMS,
  ...STAGE4_PROBLEMS,
  ...STAGE5_PROBLEMS,
];

export const PYTHON_LESSONS = {
  ...STAGE1_LESSONS,
  ...STAGE2_LESSONS,
  ...STAGE3_LESSONS,
  ...STAGE4_LESSONS,
  ...STAGE5_LESSONS,
};

