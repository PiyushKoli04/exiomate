import { examplesFrom, hints, makeStarter } from "../problems/_helpers.js";

/**
 * Normalize a subtopic Watch scene with animation, narration cues, and highlighted codeLines.
 */
export function makeScene({
  subtopic,
  heading,
  caption,
  visual = { type: "story-carton", label: "x", from: "0", to: "5", code: "" },
  codeLines = [],
}) {
  const normalizedLines = codeLines.map((entry, idx, arr) => {
    if (typeof entry === "string") {
      return {
        text: entry,
        at: arr.length <= 1 ? 0 : Number((idx / arr.length).toFixed(2)),
        note: "",
        vars: null,
      };
    }
    return {
      text: String(entry.text ?? ""),
      at: typeof entry.at === "number" ? entry.at : (arr.length <= 1 ? 0 : Number((idx / arr.length).toFixed(2))),
      note: entry.note ? String(entry.note) : "",
      vars: entry.vars || null,
    };
  });
  return {
    subtopic,
    heading,
    caption,
    visual,
    codeLines: normalizedLines,
  };
}

/**
 * Build a complete syllabus module (mapped onto a track topic + watch/check lesson).
 */
export function makeModule({
  id,
  stage,
  stageTitle,
  level,
  levelTitle,
  moduleIndex = 1,
  title,
  tagline,
  difficulty = "Beginner",
  minutes = 18,
  prerequisites = [],
  pattern,
  engine = "flow",
  engineLabel = "Execution flow",
  icon = "code",
  summary,
  explanation = [],
  complexity = [],
  keyPoints = [],
  demos = [],
  problems = [],
  lessonTitle,
  scenes = [],
  checks = [],
}) {
  const subtopics = scenes.map((s) => s.subtopic).filter(Boolean);
  const autoExplanation = explanation.length
    ? explanation
    : scenes.slice(0, 4).map((scene) => ({
        title: scene.subtopic || scene.heading,
        body: scene.caption,
      }));
  const autoKeyPoints = keyPoints.length
    ? keyPoints
    : scenes.slice(0, 4).map((scene) => {
        const firstLine = scene.codeLines?.[0]?.text || scene.visual?.code || "";
        return firstLine ? `${scene.subtopic}: \`${firstLine}\`` : scene.subtopic;
      });
  return {
    topic: {
      id,
      stage,
      stageTitle,
      level,
      levelTitle,
      moduleIndex,
      title,
      tagline,
      difficulty,
      minutes,
      prerequisites,
      pattern: pattern || levelTitle,
      subtopics,
      engine,
      engineLabel,
      icon,
      summary,
      explanation: autoExplanation,
      complexity: complexity.length ? complexity : [{ operation: title, cost: "O(1)" }],
      keyPoints: autoKeyPoints,
      demos,
      problems,
    },
    lesson: {
      title: lessonTitle || title,
      scenes,
      checks,
    },
  };
}

function normalizeTests(tests = []) {
  return (tests || []).map((t) => ({
    args: Array.isArray(t.args) ? t.args : Array.isArray(t.input) ? t.input : [],
    expected: t.expected,
    ...(t.note ? { note: t.note } : {}),
  }));
}

function buildStarterCode(fnName, params, guide, compareMode) {
  if (!fnName || compareMode === "stdout") {
    const lines = (guide || []).filter(Boolean);
    return lines.length ? `${lines.join("\n")}\n` : "# Write your Python code below\n";
  }
  return makeStarter(fnName, params, guide);
}

/**
 * Build a verified Python coding challenge plus optional similar follow-up variation.
 */
export function makePyProblem({
  id,
  topicId,
  level,
  title,
  difficulty = "easy",
  fnName = null,
  params = ["x"],
  guide = [],
  prompt,
  rules = [],
  solution,
  tests = [],
  compareMode = "deep",
  hints: hintTuple,
  approach,
  followUp = null,
}) {
  const normalizedTests = normalizeTests(tests);
  const starter = buildStarterCode(fnName, params, guide, compareMode);
  let normalizedFollowUp = null;
  if (followUp && typeof followUp === "object") {
    const fFn = followUp.fnName === undefined ? fnName : followUp.fnName;
    const fMode = followUp.compareMode || compareMode;
    const fParams = followUp.params || params;
    const fTests = normalizeTests(followUp.tests || []);
    const fGuide = followUp.guide || guide;
    const fHints = Array.isArray(followUp.hints) ? hints(...followUp.hints) : hints(...hintTuple);
    normalizedFollowUp = {
      id: followUp.id || `${id}-similar`,
      title: followUp.title || `${title} — Practice Variation`,
      difficulty: followUp.difficulty || difficulty,
      prompt: followUp.prompt,
      rules: followUp.rules || rules,
      twistNote: followUp.twistNote || "Same logic you just practiced — look closely at the small twist!",
      examples: examplesFrom(fTests),
      starter: buildStarterCode(fFn, fParams, fGuide, fMode),
      functionName: fFn,
      supportedLanguages: ["python"],
      defaultLanguage: "python",
      compareMode: fMode,
      tests: fTests,
      hints: fHints,
      solution: followUp.solution,
    };
  }
  const problem = {
    id,
    topicId,
    level,
    title,
    difficulty,
    prompt,
    rules,
    examples: examplesFrom(normalizedTests),
    starter,
    functionName: fnName,
    supportedLanguages: ["python"],
    defaultLanguage: "python",
    compareMode,
    tests: normalizedTests,
    hints: hints(...hintTuple),
    solution,
    ...(normalizedFollowUp ? { followUp: normalizedFollowUp } : {}),
  };
  return { problem, approach: approach || null };
}
