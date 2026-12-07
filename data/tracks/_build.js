export function practiceMinutes(problem) {
  if (!problem) return 15;
  if (problem.difficulty === "hard") return 30;
  if (problem.difficulty === "medium") return 22;
  return 14;
}

export function buildLessonSteps(topic, problemIndex) {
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

export function wrapTopic(topic, trackId, problemIndex) {
  return {
    ...topic,
    track: trackId,
    lessonSteps: buildLessonSteps(topic, problemIndex),
  };
}

export function wrapProblem(problem, trackId) {
  return { ...problem, track: trackId };
}

export function prepareTrack(track) {
  const problemIndex = new Map(track.problems.map((problem) => [problem.id, problem]));
  const topics = track.topics.map((topic) => wrapTopic(topic, track.id, problemIndex));
  const problems = track.problems.map((problem) => wrapProblem(problem, track.id));
  const premiumTopicIds = track.freeLevels
    ? topics.filter((topic) => topic.level > track.freeLevels).map((topic) => topic.id)
    : track.premiumTopicIds || [];
  return { ...track, topics, problems, premiumTopicIds };
}
