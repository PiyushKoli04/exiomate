import { part1 } from "./problems/part1.js";
import { part2 } from "./problems/part2.js";
import { part3 } from "./problems/part3.js";
import { part4 } from "./problems/part4.js";
import { TOPICS, getTopic } from "./topics.js";

const all = [...part1, ...part2, ...part3, ...part4];

export const PROBLEMS = all.map((problem) => {
  const topic = getTopic(problem.topicId);
  return {
    ...problem,
    topicTitle: topic ? topic.title : problem.topicId,
    level: topic ? topic.level : 0,
    examples:
      problem.examples ||
      problem.tests.slice(0, 3).map((test) => ({
        input: test.args.map((arg) => JSON.stringify(arg)).join(", "),
        output: JSON.stringify(test.expected),
        note: test.note || "",
      })),
  };
});

const problemIndex = new Map(PROBLEMS.map((problem) => [problem.id, problem]));

export function getProblem(id) {
  return problemIndex.get(id) || null;
}

export function getProblemsForTopic(topicId) {
  const topic = getTopic(topicId);
  const ids = topic ? topic.problems : [];
  return ids.map((id) => problemIndex.get(id)).filter(Boolean);
}

export function getProblemNeighbours(topicId, problemId) {
  const list = getProblemsForTopic(topicId);
  const index = list.findIndex((problem) => problem.id === problemId);
  return {
    previous: index > 0 ? list[index - 1] : null,
    next: index >= 0 && index < list.length - 1 ? list[index + 1] : null,
    index,
    total: list.length,
  };
}

export function getDifficultyStats(problemList = PROBLEMS) {
  const stats = { easy: 0, medium: 0, hard: 0 };
  for (const problem of problemList) {
    stats[problem.difficulty] += 1;
  }
  return stats;
}

export { TOPICS };
