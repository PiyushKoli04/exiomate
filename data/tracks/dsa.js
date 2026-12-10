import { LEVELS, TOPICS } from "../topics.js";
import { PROBLEMS } from "../problems.js";
import { lessonChecks, lessonWatch } from "../lessons.js";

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
  const media = lessonWatch(topic.id);
  const checkCount = lessonChecks(topic.id).length;
  const watchSeconds = (media?.scenes || []).reduce((sum, scene) => sum + scene.duration, 0);
  const watchMinutes = Math.max(1, Math.ceil(watchSeconds / 60));
  const primaryProblemId = (topic.problems || [])[0] || null;
  const primaryProblem = primaryProblemId ? problemIndex.get(primaryProblemId) : null;

  steps.push({
    id: `${topic.id}-watch`,
    mode: "watch",
    title: media?.title || `Watch: ${topic.title}`,
    minutes: watchMinutes,
    sceneCount: media?.scenes?.length || 0,
  });

  steps.push({
    id: `${topic.id}-check`,
    mode: "check",
    title: "Check your understanding",
    minutes: Math.max(2, checkCount),
    questionCount: checkCount,
  });

  if (primaryProblem) {
    steps.push({
      id: `${topic.id}-practice-${primaryProblem.id}`,
      mode: "practice",
      title: primaryProblem.title,
      minutes: practiceMinutes(primaryProblem),
      problemId: primaryProblem.id,
    });
  }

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
  solveProblemId: (topic.problems || [])[0] || null,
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
  githubRepoName: "exiomate-dsa",
  placementQuestions: [
    {
      question: "Which operation is O(1) on a Python list?",
      options: ["Insert at the front", "Read by index", "Delete by value", "Find the maximum"],
      answer: 1,
    },
    {
      question: "Which structure removes the most recently added item first?",
      options: ["Queue", "Stack", "Heap", "Graph"],
      answer: 1,
    },
    {
      question: "Binary search needs the input to be…",
      options: ["Sorted", "Unique", "Even length", "Made of integers"],
      answer: 0,
    },
    {
      question: "What is the average lookup cost of a hash map?",
      options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
      answer: 0,
    },
    {
      question: "What does a recursive function need to stop?",
      options: ["A loop", "A base case", "A global variable", "A second function"],
      answer: 1,
    },
  ],
};
