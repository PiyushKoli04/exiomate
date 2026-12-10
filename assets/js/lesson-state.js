export const MODE_META = Object.freeze({
  watch: {
    mode: "watch",
    label: "Watch",
    name: "Watch",
    icon: "play",
    action: "Continue",
    accent: "watch",
    blurb: "Watch one short motion lesson with narration.",
  },
  check: {
    mode: "check",
    label: "Check",
    name: "Check",
    icon: "target",
    action: "Continue",
    accent: "check",
    blurb: "Answer a couple of quick questions to confirm it landed.",
  },
  practice: {
    mode: "practice",
    label: "Solve",
    name: "Solve",
    icon: "code",
    action: "Start problem",
    accent: "practice",
    blurb: "Write code until every test passes.",
  },
  done: {
    mode: "done",
    label: "Done",
    name: "Done",
    icon: "check-circle",
    action: "Next lesson",
    accent: "done",
    blurb: "Lock in what you learned.",
  },
});

function normalizeMode(mode) {
  if (mode === "study") return "watch";
  if (mode === "interact") return "check";
  return mode;
}

export function modeMeta(mode) {
  const key = normalizeMode(mode);
  return MODE_META[key] || MODE_META.watch;
}

function normalizeProgress(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function normalizeSolvedIds(value) {
  if (value instanceof Set) return new Set(value);
  if (!Array.isArray(value)) return new Set();
  return new Set(value.filter((item) => typeof item === "string"));
}

export function practiceStepId(topicId, problemId) {
  return `${topicId}-practice-${problemId}`;
}

export function buildLessonState(topic, { lessonProgress = {}, solvedIds = [] } = {}) {
  const steps = Array.isArray(topic?.lessonSteps) ? topic.lessonSteps : [];
  const progress = normalizeProgress(normalizeProgress(lessonProgress)[topic?.id]);
  const storedCompleted = normalizeProgress(progress.completed);
  const solved = normalizeSolvedIds(solvedIds);

  const modeTotals = { watch: 0, check: 0, practice: 0 };
  for (const step of steps) {
    const mode = normalizeMode(step.mode);
    if (mode in modeTotals) modeTotals[mode] += 1;
  }
  const modeSeen = { watch: 0, check: 0, practice: 0 };

  const decorated = steps.map((step, index) => {
    const mode = normalizeMode(step.mode);
    const meta = modeMeta(mode);
    const modeIndex = mode in modeSeen ? (modeSeen[mode] += 1) : 0;
    const solvedPractice = mode === "practice" && solved.has(step.problemId);
    const markedDone = mode === "watch" || mode === "check" ? Boolean(storedCompleted[step.id]) : false;
    return {
      ...step,
      mode,
      index,
      meta,
      modeIndex,
      modeTotal: modeTotals[mode] || 0,
      label: meta.label,
      done: solvedPractice || markedDone,
      solvedPractice,
      markedDone,
    };
  });

  const meaningful = decorated.filter((step) => step.mode !== "done");
  const allDone = meaningful.length > 0 && meaningful.every((step) => step.done);
  const firstIncomplete = meaningful.findIndex((step) => !step.done);
  const doneIndex = decorated.findIndex((step) => step.mode === "done");
  const maxUnlocked = firstIncomplete >= 0 ? firstIncomplete : Math.max(0, doneIndex >= 0 ? doneIndex : decorated.length - 1);
  const savedIndex = decorated.findIndex((step) => step.id === progress.currentStepId);
  const currentIndex = savedIndex >= 0 ? Math.min(savedIndex, maxUnlocked) : Math.max(0, firstIncomplete >= 0 ? firstIncomplete : maxUnlocked);
  const continueIndex = firstIncomplete >= 0 ? firstIncomplete : Math.max(0, doneIndex >= 0 ? doneIndex : decorated.length - 1);

  const finalSteps = decorated.map((step, index) => ({
    ...step,
    done: step.mode === "done" ? allDone : step.done,
    unlocked: index <= maxUnlocked,
    current: index === currentIndex,
  }));

  const completedSteps = finalSteps.filter((step) => step.mode !== "done" && step.done).length;
  const totalSteps = meaningful.length;
  const topicSolved = decorated.some((step) => step.solvedPractice);
  const counts = { watch: { done: 0, total: modeTotals.watch }, check: { done: 0, total: modeTotals.check }, practice: { done: 0, total: modeTotals.practice } };
  for (const step of finalSteps) {
    if (step.mode in counts && step.done) counts[step.mode].done += 1;
  }

  return {
    topicId: topic?.id || "",
    steps: finalSteps,
    currentIndex,
    currentStep: finalSteps[currentIndex] || null,
    continueIndex,
    continueStep: finalSteps[continueIndex] || null,
    doneStep: doneIndex >= 0 ? finalSteps[doneIndex] : null,
    completedSteps,
    totalSteps,
    percent: totalSteps ? Math.round((completedSteps / totalSteps) * 100) : 0,
    complete: allDone,
    counts,
    started: Boolean(progress.startedAt || progress.currentStepId || Object.keys(storedCompleted).length || topicSolved),
    startedAt: progress.startedAt || null,
    updatedAt: progress.updatedAt || null,
  };
}

export function trackLessonStates(track, { lessonProgress = {}, solvedIds = [] } = {}) {
  return (track?.topics || []).map((topic) => ({
    topic,
    state: buildLessonState(topic, { lessonProgress, solvedIds }),
  }));
}

export function firstContinueInTrack(track, { lessonProgress = {}, solvedIds = [], skipTopicIds = [] } = {}) {
  const skip = new Set(skipTopicIds);
  const rows = trackLessonStates(track, { lessonProgress, solvedIds });
  return rows.find((row) => !row.state.complete && !skip.has(row.topic.id)) || rows[rows.length - 1] || null;
}

export function nextTopicInTrack(track, topicId) {
  const topics = track?.topics || [];
  const index = topics.findIndex((topic) => topic.id === topicId);
  return index >= 0 ? topics[index + 1] || null : null;
}

export function previousTopicInTrack(track, topicId) {
  const topics = track?.topics || [];
  const index = topics.findIndex((topic) => topic.id === topicId);
  return index > 0 ? topics[index - 1] || null : null;
}

export function lessonStepHref(topic, step) {
  if (!topic || !step) return "roadmap.html";
  if (step.mode === "practice" && step.problemId) {
    const query = new URLSearchParams({
      problem: step.problemId,
      topic: topic.id,
      step: step.id,
    });
    return `practice.html?${query.toString()}`;
  }
  const query = new URLSearchParams({ topic: topic.id, step: step.id });
  return `topic.html?${query.toString()}`;
}

export function nextLessonHref(track, topicId) {
  const topic = nextTopicInTrack(track, topicId);
  if (!topic) return "roadmap.html";
  const state = buildLessonState(topic, {});
  return lessonStepHref(topic, state.continueStep);
}
