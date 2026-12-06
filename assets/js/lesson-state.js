export const MODE_META = Object.freeze({
  study: {
    mode: "study",
    label: "Study",
    name: "Study",
    icon: "book",
    action: "Next",
    accent: "study",
    blurb: "Read one short card, then move on.",
  },
  interact: {
    mode: "interact",
    label: "Hands-on",
    name: "Interact",
    icon: "play",
    action: "Try it",
    accent: "interact",
    blurb: "Run the visualizer once and follow the trace.",
  },
  practice: {
    mode: "practice",
    label: "Practice",
    name: "Practice",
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

export function modeMeta(mode) {
  return MODE_META[mode] || MODE_META.study;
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

  const modeTotals = { study: 0, interact: 0, practice: 0 };
  for (const step of steps) {
    if (step.mode in modeTotals) modeTotals[step.mode] += 1;
  }
  const modeSeen = { study: 0, interact: 0, practice: 0 };

  const decorated = steps.map((step, index) => {
    const meta = modeMeta(step.mode);
    const modeIndex = step.mode in modeSeen ? (modeSeen[step.mode] += 1) : 0;
    const solvedPractice = step.mode === "practice" && solved.has(step.problemId);
    const markedDone = step.mode === "study" || step.mode === "interact" ? Boolean(storedCompleted[step.id]) : false;
    return {
      ...step,
      index,
      meta,
      modeIndex,
      modeTotal: modeTotals[step.mode] || 0,
      label: step.mode === "practice" || step.mode === "study" ? `${meta.label} ${modeIndex}` : meta.label,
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
  const counts = { study: { done: 0, total: modeTotals.study }, interact: { done: 0, total: modeTotals.interact }, practice: { done: 0, total: modeTotals.practice } };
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
    started: Boolean(progress.startedAt || progress.currentStepId || Object.keys(storedCompleted).length || solved.size),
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
