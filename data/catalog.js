import { CYBERSECURITY_TRACK } from "./tracks/cybersecurity.js";
import { DSA_TRACK, DSA_TRACK_ID } from "./tracks/dsa.js";
import { PYTHON_TRACK, PYTHON_TRACK_ID } from "./tracks/python.js";

import { ARENA_PROBLEMS } from "./arena-problems.js";

export const DEFAULT_TRACK_ID = PYTHON_TRACK_ID;
export const TRACKS = [DSA_TRACK, PYTHON_TRACK, CYBERSECURITY_TRACK];
export const PUBLIC_TRACKS = [PYTHON_TRACK];

const trackIndex = new Map(TRACKS.map((track) => [track.id, track]));
const topicIndex = new Map();
const problemIndex = new Map();

for (const track of TRACKS) {
  for (const topic of track.topics) {
    if (!topicIndex.has(topic.id)) topicIndex.set(topic.id, topic);
  }
  for (const problem of track.problems) {
    if (!problemIndex.has(problem.id)) problemIndex.set(problem.id, problem);
  }
}
for (const problem of ARENA_PROBLEMS) {
  if (!problemIndex.has(problem.id)) problemIndex.set(problem.id, problem);
}

export function getTracks() {
  return TRACKS.slice();
}

export function getPublicTracks() {
  return PUBLIC_TRACKS.slice();
}

export function getTrack(trackId) {
  return trackIndex.get(trackId) || null;
}

export function getActiveTrack(trackId = DEFAULT_TRACK_ID) {
  return getTrack(trackId) || trackIndex.get(DEFAULT_TRACK_ID);
}

export function getTopic(topicId) {
  return topicIndex.get(topicId) || null;
}

export function getProblem(problemId) {
  return problemIndex.get(problemId) || null;
}

export function getProblemsForTopic(topicId) {
  const topic = getTopic(topicId);
  if (!topic) return [];
  return (topic.problems || []).map((problemId) => problemIndex.get(problemId)).filter(Boolean);
}

export function getTopics(trackId = DEFAULT_TRACK_ID) {
  return getActiveTrack(trackId).topics.slice();
}

export function getLevels(trackId = DEFAULT_TRACK_ID) {
  return getActiveTrack(trackId).levels.slice();
}

export function getProblems(trackId = DEFAULT_TRACK_ID) {
  return getActiveTrack(trackId).problems.slice();
}

export function getArenaProblems(trackId = "") {
  if (!trackId) return ARENA_PROBLEMS.slice();
  return ARENA_PROBLEMS.filter((problem) => problem.track === trackId);
}

export function getTrackProblemCatalog(trackId = DEFAULT_TRACK_ID, { includeSyllabus = true } = {}) {
  const track = getTrack(trackId);
  const arena = getArenaProblems(trackId);
  if (!includeSyllabus || !track) return arena;
  const seen = new Set(arena.map((item) => item.id));
  const syllabus = (track.problems || []).filter((item) => !seen.has(item.id));
  return [...arena, ...syllabus];
}

export function getArenaNeighbours(trackId, problemId, { includeSyllabus = false } = {}) {
  const list = includeSyllabus
    ? getTrackProblemCatalog(trackId, { includeSyllabus: true })
    : getArenaProblems(trackId);
  const index = list.findIndex((problem) => problem.id === problemId);
  return {
    previous: index > 0 ? list[index - 1] : null,
    next: index >= 0 && index < list.length - 1 ? list[index + 1] : null,
    index,
    total: list.length,
  };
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

export function getDifficultyStats(problemList = getProblems()) {
  const stats = { easy: 0, medium: 0, hard: 0 };
  for (const problem of problemList) {
    const difficulty = String(problem.difficulty || "easy");
    if (difficulty in stats) stats[difficulty] += 1;
  }
  return stats;
}
