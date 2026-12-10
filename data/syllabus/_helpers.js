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

/**
 * Build a verified Python coding challenge plus its computational approach walkthrough.
 */
export function makePyProblem({
  id,
  topicId,
  level,
  title,
  difficulty = "easy",
  fnName,
  params = ["x"],
  guide = [],
  prompt,
  rules = [],
  solution,
  tests = [],
  compareMode = "deep",
  hints: hintTuple,
  approach,
}) {
  const normalizedTests = (tests || []).map((t) => ({
    args: Array.isArray(t.args) ? t.args : Array.isArray(t.input) ? t.input : [],
    expected: t.expected,
    ...(t.note ? { note: t.note } : {}),
  }));
  const starter = makeStarter(fnName, params, guide);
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
  };
  return { problem, approach: approach || null };
}
