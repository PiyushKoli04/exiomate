import { LEVELS, TOPICS } from "../topics.js";
import { PROBLEMS } from "../problems.js";

export const DSA_TRACK_ID = "dsa";

const problemIndex = new Map(PROBLEMS.map((problem) => [problem.id, problem]));

function practiceMinutes(problem) {
  if (!problem) return 15;
  if (problem.difficulty === "hard") return 30;
  if (problem.difficulty === "medium") return 20;
  return 12;
}

function buildLessonSteps(topic) {
  const steps = [];
  const explanation = topic.explanation || [];
  const studyMinutes = Math.max(2, Math.floor((topic.minutes || 15) / Math.max(1, explanation.length + 2)));

  explanation.forEach((block, index) => {
    steps.push({
      id: `${topic.id}-study-${index + 1}`,
      mode: "study",
      title: block.title,
      minutes: studyMinutes,
      card: index,
    });
  });

  const demo = (topic.demos || [])[0];
  if (demo) {
    steps.push({
      id: `${topic.id}-interact`,
      mode: "interact",
      title: demo.title,
      minutes: 5,
      demoId: demo.id,
    });
  }

  (topic.problems || []).forEach((problemId) => {
    const problem = problemIndex.get(problemId);
    steps.push({
      id: `${topic.id}-practice-${problemId}`,
      mode: "practice",
      title: problem ? problem.title : problemId,
      minutes: practiceMinutes(problem),
      problemId,
    });
  });

  steps.push({
    id: `${topic.id}-done`,
    mode: "done",
    title: "Topic complete",
    minutes: 0,
  });

  return steps;
}

const topics = TOPICS.map((topic) => ({
  ...topic,
  track: DSA_TRACK_ID,
  lessonSteps: buildLessonSteps(topic),
}));

const problems = PROBLEMS.map((problem) => ({
  ...problem,
  track: DSA_TRACK_ID,
}));

export const DSA_TRACK = {
  id: DSA_TRACK_ID,
  title: "DSA for Interviews",
  tagline: "Master data structures and algorithms through visual practice.",
  color: "#E8591C",
  icon: "layers",
  language: "Python",
  runtime: "interpreter",
  levels: LEVELS,
  topics,
  problems,
  premiumTopicIds: topics.filter((topic) => topic.level > 8).map((topic) => topic.id),
  githubRepoName: "algoverse-dsa",
};
