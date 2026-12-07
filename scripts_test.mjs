import { getTracks, getTrack, getTopic, getProblem, getProblemsForTopic } from "./data/catalog.js";
import { getIllustration, getIllustrationTopicIds, ILLUSTRATION_TEMPLATES } from "./data/illustrations/index.js";
import { renderTopicIllustration } from "./assets/js/illustrations/render-illustration.js";
import { executePython, deepEqual, unorderedEqual } from "./core/interpreter.js";

const tracks = getTracks();
const catalogFailures = [];
const requiredTrackFields = [
  "id", "title", "tagline", "color", "icon", "language", "runtime",
  "levels", "topics", "problems", "premiumTopicIds", "githubRepoName",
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

for (const track of tracks) {
  let trackPass = 0;
  for (const problem of track.problems) {
    total += 1;
    let ok = true;
    for (let i = 0; i < problem.tests.length; i++) {
      const test = problem.tests[i];
      const result = executePython(problem.solution, {
        functionName: problem.functionName,
        args: test.args,
        collectEvents: false,
      });
      if (!result.ok) {
        console.log(`FAIL ${track.id}/${problem.id} test ${i}: ${result.error.message} (line ${result.error.line})`);
        console.log(result.output);
        ok = false;
        fail++;
        break;
      }
      const eq = problem.check === "unordered" ? unorderedEqual(result.value, test.expected) : deepEqual(result.value, test.expected);
      if (!eq) {
        console.log(`FAIL ${track.id}/${problem.id} test ${i}: expected ${JSON.stringify(test.expected)} got ${JSON.stringify(result.value)}`);
        ok = false;
        fail++;
        break;
      }
    }
    if (ok) {
      pass++;
      trackPass++;
    }
  }
  console.log(`Track ${track.id}: ${trackPass}/${track.problems.length} reference solutions passed`);
}

console.log(`\nSolutions: ${pass}/${total} passed, ${fail} failed tests`);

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

if (catalogFailures.length || fail || featurePass !== featureChecks.length || demoPass !== demoTotal) {
  process.exitCode = 1;
}
