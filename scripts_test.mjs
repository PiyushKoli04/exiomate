import { getTracks, getTrack, getTopic, getProblem, getProblemsForTopic, getArenaProblems } from "./data/catalog.js";
import { getIllustration, getIllustrationTopicIds, ILLUSTRATION_TEMPLATES } from "./data/illustrations/index.js";
import { renderTopicIllustration } from "./assets/js/illustrations/render-illustration.js";
import { executePython, deepEqual, unorderedEqual } from "./core/interpreter.js";

const tracks = getTracks();
const catalogFailures = [];
const requiredTrackFields = [
  "id", "title", "tagline", "color", "icon", "language", "runtime",
  "levels", "topics", "problems", "premiumTopicIds",
];

for (const track of tracks) {
  for (const field of requiredTrackFields) {
    if (track[field] === undefined) catalogFailures.push(`${track.id} is missing ${field}`);
  }
  for (const topic of track.topics) {
    if (topic.track !== track.id) catalogFailures.push(`${topic.id} has the wrong track`);
    if (!Array.isArray(topic.lessonSteps) || !topic.lessonSteps.length) catalogFailures.push(`${topic.id} has no lessonSteps`);
  }
  for (const problem of track.problems) {
    if (problem.track !== track.id) catalogFailures.push(`${problem.id} has the wrong track`);
  }
}

const dsa = getTrack("dsa");
if (!dsa || dsa.topics.length !== 16 || dsa.problems.length !== 36) {
  catalogFailures.push("DSA track does not wrap the existing 16 topics and 36 problems");
}
if (getTopic("foundations")?.track !== "dsa" || getProblem("sum-first-n")?.track !== "dsa") {
  catalogFailures.push("Catalog lookups do not return DSA items");
}
if (getProblemsForTopic("foundations").map((problem) => problem.id).join(",") !== "sum-first-n,count-evens") {
  catalogFailures.push("getProblemsForTopic did not preserve the DSA problem order");
}
console.log(`Catalog: ${catalogFailures.length ? `${catalogFailures.length} failed checks` : `${tracks.length} track, ${dsa.topics.length} topics, ${dsa.problems.length} problems passed`}`);
for (const failure of catalogFailures) console.log(`CATALOG FAIL ${failure}`);

const illustrationFailures = [];
const requiredIllustrationTopics = [
  "python-basics",
  "linked-lists",
  "arrays-strings",
  "stacks-queues",
  "python-functions",
];
for (const topicId of requiredIllustrationTopics) {
  if (!getIllustration(topicId)) illustrationFailures.push(`${topicId} is missing its first-rollout illustration`);
}
for (const topicId of getIllustrationTopicIds()) {
  const topic = getTopic(topicId);
  const illustration = getIllustration(topicId);
  if (!topic) illustrationFailures.push(`${topicId} has an illustration but no topic`);
  if (!ILLUSTRATION_TEMPLATES.includes(illustration?.template)) illustrationFailures.push(`${topicId} uses an unknown template`);
  if (!Array.isArray(illustration?.panels) || !illustration.panels.length) {
    illustrationFailures.push(`${topicId} has no illustration panels`);
    continue;
  }
  for (const [index, panel] of illustration.panels.entries()) {
    if (!Array.isArray(panel.labels) || !Array.isArray(panel.values)) illustrationFailures.push(`${topicId} panel ${index + 1} is missing labels or values`);
    if (typeof panel.caption !== "string" || !panel.caption.trim()) illustrationFailures.push(`${topicId} panel ${index + 1} has no caption`);
  }
  const markup = renderTopicIllustration(topicId, { instanceId: `test-${topicId}` });
  if (!markup.includes("storybook-figure") || !markup.includes("storybook-caption")) illustrationFailures.push(`${topicId} did not render a complete illustration`);
  if (markup.includes("undefined")) illustrationFailures.push(`${topicId} rendered an undefined value`);
}
console.log(`Illustrations: ${illustrationFailures.length ? `${illustrationFailures.length} failed checks` : `${getIllustrationTopicIds().length} topics across ${ILLUSTRATION_TEMPLATES.length} templates passed`}`);
for (const failure of illustrationFailures) console.log(`ILLUSTRATION FAIL ${failure}`);
let pass = 0;
let fail = 0;
let total = 0;
let followPass = 0;
let followTotal = 0;

function runProblemCase(label, item) {
  for (let i = 0; i < (item.tests || []).length; i++) {
    const test = item.tests[i];
    const result = executePython(item.solution, {
      functionName: item.functionName || null,
      args: test.args || [],
      collectEvents: false,
    });
    if (!result.ok) {
      console.log(`FAIL ${label} test ${i}: ${result.error.message} (line ${result.error.line})`);
      console.log(result.output);
      return false;
    }
    const actualVal = item.compareMode === "stdout" ? String(result.output || "").trimEnd() : result.value;
    const eq = item.check === "unordered" ? unorderedEqual(actualVal, test.expected) : deepEqual(actualVal, test.expected);
    if (!eq) {
      console.log(`FAIL ${label} test ${i}: expected ${JSON.stringify(test.expected)} got ${JSON.stringify(actualVal)}`);
      return false;
    }
  }
  return true;
}

for (const track of tracks) {
  let trackPass = 0;
  for (const problem of track.problems) {
    total += 1;
    if (runProblemCase(`${track.id}/${problem.id}`, problem)) {
      pass++;
      trackPass++;
    } else {
      fail++;
    }
    if (problem.followUp) {
      followTotal += 1;
      if (runProblemCase(`${track.id}/${problem.id}/followUp`, problem.followUp)) {
        followPass++;
      } else {
        fail++;
      }
    }
  }
  console.log(`Track ${track.id}: ${trackPass}/${track.problems.length} reference solutions passed`);
}

console.log(`\nSolutions: ${pass}/${total} passed, ${fail} failed tests (Follow-ups: ${followPass}/${followTotal} passed)`);

const featureChecks = [
  {
    name: "list comprehension",
    code: "def f(xs):\n    return [x * x for x in xs if x % 2 == 0]",
    args: [[1, 2, 3, 4]],
    expected: [4, 16],
  },
  {
    name: "dict comprehension",
    code: "def f(xs):\n    return {x: x + 1 for x in xs}",
    args: [[1, 2]],
    expected: { 1: 2, 2: 3 },
  },
  {
    name: "set comprehension",
    code: "def f(xs):\n    return {x % 3 for x in xs}",
    args: [[0, 1, 2, 3, 4]],
    expected: [0, 1, 2],
  },
  {
    name: "nested comprehension",
    code: "def f(rows):\n    return [[value * 2 for value in row if value > 0] for row in rows]",
    args: [[[1, -2], [0, 3]]],
    expected: [[2], [6]],
  },
  {
    name: "f-string",
    code: 'def f(name, score):\n    return f"{name}: {score:03d} ({score / 10:.1f}/10)"',
    args: ["Ada", 42],
    expected: "Ada: 042 (4.2/10)",
  },
  {
    name: "f-string conversion",
    code: 'def f(values):\n    return f"{values!r} {{ready}}"',
    args: [["a", 1]],
    expected: "['a', 1] {ready}",
  },
  {
    name: "lambda",
    code: "def f(xs):\n    return sorted(xs, key=lambda x: (x[1], x[0]))",
    args: [[[2, 1], [1, 2], [1, 1]]],
    expected: [[1, 1], [2, 1], [1, 2]],
  },
  {
    name: "tuple comparison",
    code: 'def f():\n    return sorted([(2, "b"), (1, "c"), (2, "a")])',
    args: [],
    expected: [[1, "c"], [2, "a"], [2, "b"]],
  },
  {
    name: "isinstance",
    code: "def f(x):\n    return [isinstance(x, int), isinstance(x, str), isinstance(x, (int, float))]",
    args: [4],
    expected: [true, false, true],
  },
  {
    name: "divmod",
    code: "def f(a, b):\n    return divmod(a, b)",
    args: [-7, 3],
    expected: [-3, 2],
  },
  {
    name: "hex",
    code: "def f(n):\n    return hex(n)",
    args: [255],
    expected: "0xff",
  },
  {
    name: "str.zfill",
    code: 'def f():\n    return ["42".zfill(5), "-42".zfill(5)]',
    args: [],
    expected: ["00042", "-0042"],
  },
  {
    name: "str.rjust",
    code: 'def f():\n    return "7".rjust(3, "0")',
    args: [],
    expected: "007",
  },
  {
    name: "str.partition",
    code: 'def f():\n    return "a=b=c".partition("=")',
    args: [],
    expected: ["a", "=", "b=c"],
  },
  {
    name: "str.format",
    code: 'def f():\n    return "{name}: {score:03d} {ratio:.1%}".format(name="Ada", score=7, ratio=0.256)',
    args: [],
    expected: "Ada: 007 25.6%",
  },
  {
    name: "str.swapcase and index",
    code: 'def f(s):\n    return [s.swapcase(), s.index("Py")]',
    args: ["Hi Py"],
    expected: ["hI pY", 3],
  },
  {
    name: "type and dict popitem/clear",
    code: 'def f():\n    d = {"a": 1, "b": 2}\n    last = d.popitem()\n    d.clear()\n    return [type(42).__name__, last, len(d)]',
    args: [],
    expected: ["int", ["b", 2], 0],
  },
  {
    name: "set ops and methods",
    code: 'def f():\n    a = {1, 2}\n    b = {2, 3}\n    a.update([4])\n    return [sorted(list(a | b)), sorted(list(a.intersection(b))), sorted(list(a - b)), sorted(list(a ^ b))]',
    args: [],
    expected: [[1, 2, 3, 4], [2], [1, 4], [1, 3, 4]],
  },
  {
    name: "kwargs varargs and varkwargs",
    code: 'def calc(base, *nums, scale=1, **meta):\n    return [base + sum(nums) * scale, meta["tag"]]\ndef f():\n    return calc(10, 2, 3, scale=2, tag="ok")',
    args: [],
    expected: [20, "ok"],
  },
  {
    name: "try except else finally raise",
    code: 'def f(n):\n    log = []\n    try:\n        if n < 0:\n            raise ValueError("neg")\n        res = 10 // n\n    except ValueError as e:\n        log.append(str(e))\n        res = -1\n    except ZeroDivisionError:\n        log.append("zero")\n        res = 0\n    else:\n        log.append("ok")\n    finally:\n        log.append("done")\n    return [res, log]',
    args: [-5],
    expected: [-1, ["neg", "done"]],
  },
  {
    name: "generators iter next yield genexp",
    code: 'def countdown(n):\n    while n > 0:\n        yield n\n        n -= 1\ndef f():\n    g = countdown(3)\n    first = next(g)\n    rest = list(g)\n    sq = sum(x * x for x in range(1, 4))\n    return [first, rest, sq]',
    args: [],
    expected: [3, [2, 1], 14],
  },
  {
    name: "math json random modules",
    code: 'import math\nimport json\nimport random\ndef f():\n    random.seed(7)\n    pick = random.randint(1, 10)\n    obj = json.loads(json.dumps({"root": int(math.sqrt(81))}))\n    return [obj["root"], pick >= 1 and pick <= 10]',
    args: [],
    expected: [9, true],
  },
  {
    name: "classes inheritance and methods",
    code: 'class Animal:\n    kind = "living"\n    def __init__(self, name):\n        self.name = name\n    def speak(self):\n        return self.name\nclass Dog(Animal):\n    @staticmethod\n    def legs():\n        return 4\n    def speak(self):\n        return f"{self.name}: woof"\ndef f():\n    d = Dog("Rex")\n    return [d.speak(), Dog.legs(), d.kind, isinstance(d, Animal)]',
    args: [],
    expected: ["Rex: woof", 4, "living", true],
  },
  {
    name: "multiline triple-quoted string",
    code: 'def f():\n    msg = """a\nb"""\n    return msg.splitlines() if False else msg.split("\\n")',
    args: [],
    expected: ["a", "b"],
  },
];

let featurePass = 0;
for (const check of featureChecks) {
  const result = executePython(check.code, {
    functionName: "f",
    args: check.args,
    collectEvents: false,
  });
  if (!result.ok) {
    console.log(`FEATURE FAIL ${check.name}: ${result.error.message} (line ${result.error.line})`);
    continue;
  }
  if (!deepEqual(result.value, check.expected)) {
    console.log(`FEATURE FAIL ${check.name}: expected ${JSON.stringify(check.expected)} got ${JSON.stringify(result.value)}`);
    continue;
  }
  featurePass++;
}
console.log(`Interpreter features: ${featurePass}/${featureChecks.length} passed`);

let demoPass = 0;
let demoTotal = 0;
for (const track of tracks) {
  for (const topic of track.topics) {
    for (const demo of topic.demos || []) {
      demoTotal += 1;
      const result = executePython(demo.code, { collectEvents: true });
      if (!result.ok) {
        console.log(`DEMO FAIL ${track.id}/${topic.id}/${demo.id}: ${result.error.message} (line ${result.error.line})`);
      } else {
        demoPass++;
        console.log(`DEMO OK ${track.id}/${topic.id}/${demo.id}: events=${result.events.length} output=${JSON.stringify(result.output.trim())}`);
      }
    }
  }
}
console.log(`Demos: ${demoPass}/${demoTotal} passed`);

const arenaProblems = getArenaProblems();
let arenaPass = 0;
let arenaFail = 0;
for (const problem of arenaProblems) {
  if (!getProblem(problem.id)) {
    console.log(`ARENA CATALOG FAIL missing ${problem.id}`);
    arenaFail++;
    continue;
  }
  if (runProblemCase(`arena/${problem.track}/${problem.id}`, problem)) {
    arenaPass++;
  } else {
    arenaFail++;
  }
}
console.log(`Arena Problems: ${arenaPass}/${arenaProblems.length} passed`);

const EXPECTED_PYTHON_SYLLABUS = {
  1: ["What is programming?", "Introduction to Python", "Applications of Python", "Python interpreter", "IDE and development environment", "Writing and running Python programs", "Python syntax", "Indentation", "Comments", "First Python program", "Understanding code execution"],
  2: ["What are variables?", "Creating variables", "Variable naming conventions", "Assignment operator", "Reassignment", "Multiple variable assignment", "Assigning the same value to multiple variables", "Swapping variables", "Variable references", "Understanding variable storage"],
  3: ["Integers", "Floating-point numbers", "Strings", "Booleans", "None type", "type() function", "Dynamic typing", "Type checking", "Mutable and immutable data types", "Type conversion", "Explicit and implicit conversion", "Common type conversion errors"],
  4: ["Arithmetic operators", "Addition, subtraction, multiplication and division", "Floor division", "Modulo", "Exponentiation", "Comparison operators", "Logical operators", "Assignment operators", "Augmented assignment", "Membership operators", "Identity operators", "Operator precedence", "Parentheses and expression evaluation"],
  5: ["print() function", "input() function", "Taking multiple inputs", "User input handling", "Converting input types", "Output formatting", "f-strings", "Escape characters", "Special characters", "Formatting numbers and strings"],
  6: ["Boolean conditions", "if statements", "else statements", "elif statements", "Nested if statements", "Multiple conditions", "Conditional expressions", "Indentation in conditions", "Common conditional errors", "Practical decision-making programs"],
  7: ["and operator", "or operator", "not operator", "Truth tables", "Compound conditions", "Truthy and falsy values", "Short-circuit evaluation", "Membership-based conditions", "Identity-based conditions", "Combining multiple conditions"],
  8: ["Why loops are required", "for loops", "while loops", "range() function", "Iteration variables", "Loop execution flow", "break statement", "continue statement", "pass statement", "Nested loops", "Infinite loops", "Loop control", "Iterating over strings", "Iterating over sequences", "Pattern printing", "Common loop mistakes"],
  9: ["Creating strings", "Single and double quotes", "Multiline strings", "String indexing", "Positive indexing", "Negative indexing", "String slicing", "Slice start, stop and step", "String length", "String immutability", "Iterating through strings", "Checking string membership"],
  10: ["lower()", "upper()", "capitalize()", "title()", "swapcase()", "strip()", "lstrip()", "rstrip()", "replace()", "split()", "join()", "find()", "index()", "count()", "startswith()", "endswith()", "isalpha()", "isdigit()", "isalnum()", "String formatting", "Practical text manipulation"],
  11: ["Introduction to lists", "Creating lists", "Accessing elements", "Positive and negative indexing", "List slicing", "Updating elements", "Adding elements", "append()", "extend()", "insert()", "Removing elements", "remove()", "pop()", "clear()", "sort()", "reverse()", "len()", "Nested lists", "Iterating through lists", "List copying", "List references", "Shallow copy introduction", "Common list operations"],
  12: ["Introduction to tuples", "Creating tuples", "Tuple indexing", "Tuple slicing", "Tuple immutability", "Tuple unpacking", "Nested tuples", "Introduction to sets", "Creating sets", "Unique elements", "Adding and removing elements", "add()", "update()", "discard()", "remove()", "Union", "Intersection", "Difference", "Symmetric difference", "Set membership", "Set operations and use cases"],
  13: ["Introduction to dictionaries", "Key-value pairs", "Creating dictionaries", "Accessing values", "Adding entries", "Updating entries", "Deleting entries", "get()", "keys()", "values()", "items()", "update()", "pop()", "popitem()", "clear()", "Dictionary iteration", "Nested dictionaries", "Dictionary membership", "Dictionary methods", "Practical dictionary applications"],
  14: ["Introduction to functions", "Why functions are needed", "Defining functions", "Calling functions", "Function syntax", "Parameters", "Arguments", "Return statements", "Returning multiple values", "Positional arguments", "Local variables", "Global variables", "Variable scope", "Function reusability", "Function execution flow"],
  15: ["Keyword arguments", "Default arguments", "Positional and keyword arguments", "Variable-length arguments", "*args", "**kwargs", "Lambda functions", "Anonymous functions", "Recursion", "Base cases", "Recursive calls", "Understanding the call stack", "Recursive problem-solving"],
  16: ["Understanding programming errors", "Syntax errors", "Runtime errors", "Logical errors", "Exceptions", "try statement", "except statement", "Handling multiple exceptions", "else statement", "finally statement", "raise statement", "Common Python exceptions", "Debugging techniques", "Reading error messages", "Writing safer programs"],
  17: ["Introduction to modules", "import statement", "from import", "Aliases", "Built-in modules", "math module", "random module", "Creating custom modules", "File paths", "Opening files", "File modes", "Reading files", "Writing files", "Appending files", "Closing files", "with statement", "File exceptions", "Reading and writing JSON", "Working with structured data"],
  18: ["Introduction to comprehensions", "List comprehensions", "Conditional list comprehensions", "Nested list comprehensions", "Dictionary comprehensions", "Set comprehensions", "Iterable objects", "Iterators", "iter() function", "next() function", "Generator functions", "yield keyword", "Lazy evaluation", "Generator expressions"],
  19: ["Introduction to OOP", "Classes", "Objects", "Class attributes", "Instance attributes", "Methods", "__init__() constructor", "self keyword", "Instance variables", "Class variables", "Instance methods", "Class methods", "Static methods", "Encapsulation", "Inheritance", "Single and multilevel inheritance", "Multiple inheritance", "Polymorphism", "Method overriding", "Composition", "Practical OOP applications"],
  20: ["Breaking down programming problems", "Planning solutions", "Combining functions and data structures", "Code organization", "Writing reusable code", "Debugging complete applications", "Testing and validation", "Project structure", "Student Grade Management System", "Personal Expense Tracker", "Library Management System", "Command-Line Task Manager", "Contact Management System"],
};

const syllabusFailures = [];
const pyTrack = getTrack("python");
if (!pyTrack || (pyTrack.levels || []).length !== 20 || (pyTrack.stages || []).length !== 5) {
  syllabusFailures.push("Python track does not expose 5 stages and 20 levels");
} else {
  const seenModuleOrder = new Map();
  pyTrack.topics.forEach((t, idx) => {
    seenModuleOrder.set(t.id, idx);
    if (!t.difficulty || !(t.minutes > 0)) syllabusFailures.push(`${t.id} missing difficulty or duration`);
    for (const pre of t.prerequisites || []) {
      if (!seenModuleOrder.has(pre) || seenModuleOrder.get(pre) >= idx) {
        syllabusFailures.push(`${t.id} prerequisite '${pre}' invalid or out of order`);
      }
    }
  });
  let totalExpectedSubtopics = 0;
  for (const [lvlStr, expectedSubs] of Object.entries(EXPECTED_PYTHON_SYLLABUS)) {
    const lvl = Number(lvlStr);
    totalExpectedSubtopics += expectedSubs.length;
    const lvlSubs = new Set(
      pyTrack.topics.filter((t) => t.level === lvl).flatMap((t) => t.subtopics || [])
    );
    for (const sub of expectedSubs) {
      if (!lvlSubs.has(sub)) syllabusFailures.push(`Level ${lvl} missing subtopic '${sub}'`);
    }
  }
  console.log(`Python Syllabus Audit: ${pyTrack.stages.length} stages, ${pyTrack.levels.length} levels, ${pyTrack.topics.length} modules, ${totalExpectedSubtopics} subtopics+projects (${syllabusFailures.length} gaps)`);
}
for (const gap of syllabusFailures) console.log(`SYLLABUS FAIL ${gap}`);

if (catalogFailures.length || illustrationFailures.length || syllabusFailures.length || fail || arenaFail || featurePass !== featureChecks.length || demoPass !== demoTotal) {
  process.exitCode = 1;
}
