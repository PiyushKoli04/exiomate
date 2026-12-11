import { getProfile, getSolvedIds, saveProfile } from "../../firebase/firestore.js?v=20261211d";
import { can as canFeature } from "../../firebase/premium.js?v=20261211d";
import {
  buildLessonState,
  firstContinueInTrack,
  lessonStepHref,
  nextTopicInTrack,
  previousTopicInTrack,
  trackLessonStates,
} from "./lesson-state.js";

export {
  MODE_META,
  buildLessonState,
  firstContinueInTrack,
  lessonStepHref,
  modeMeta,
  nextTopicInTrack,
  practiceStepId,
  previousTopicInTrack,
  trackLessonStates,
} from "./lesson-state.js";

function now() {
  return new Date().toISOString();
}

export function lessonProgressFor(topicId) {
  return getProfile()?.lessonProgress?.[topicId] || {};
}

export function getLessonState(topic) {
  const profile = getProfile() || {};
  return buildLessonState(topic, {
    lessonProgress: profile.lessonProgress || {},
    solvedIds: getSolvedIds(),
  });
}

export function getTrackLessonStates(track) {
  const profile = getProfile() || {};
  return trackLessonStates(track, {
    lessonProgress: profile.lessonProgress || {},
    solvedIds: getSolvedIds(),
  });
}

export function isPremiumTopic(track, topic) {
  return Boolean(topic && Array.isArray(track?.premiumTopicIds) && track.premiumTopicIds.includes(topic.id));
}

export function hasPremiumEntitlement(profile = getProfile()) {
  if (canFeature("premiumModules")) return true;
  return Boolean(
    profile?.premium === true ||
      profile?.isPremium === true ||
      profile?.entitlements?.premium === true ||
      profile?.entitlements?.dsa === true
  );
}

export function isTopicLocked(track, topic, { state = null, profile = null, solvedIds = null } = {}) {
  if (!topic || !isPremiumTopic(track, topic)) return false;
  const resolvedProfile = profile || getProfile() || {};
  if (hasPremiumEntitlement(resolvedProfile)) return false;

  const progress = resolvedProfile.lessonProgress?.[topic.id] || {};
  const solved = solvedIds || getSolvedIds();
  const hasStarted = Boolean(progress.startedAt || progress.currentStepId || Object.keys(progress.completed || {}).length);
  const hasSolved = (topic.problems || []).some((problemId) => solved.includes?.(problemId) || solved.has?.(problemId));
  if (hasStarted || hasSolved) return false;

  if (state?.started) return false;
  return true;
}

export function getContinueTarget(track) {
  const profile = getProfile() || {};
  const solvedIds = getSolvedIds();
  const progress = profile.lessonProgress || {};
  const rows = trackLessonStates(track, { lessonProgress: progress, solvedIds });
  const firstIncomplete = rows.find((row) => !row.state.complete) || rows[rows.length - 1] || null;
  if (!firstIncomplete) return null;
  const locked = isTopicLocked(track, firstIncomplete.topic, {
    state: firstIncomplete.state,
    profile,
    solvedIds,
  });
  return {
    ...firstIncomplete,
    locked,
    step: firstIncomplete.state.continueStep,
    href: locked ? premiumHref(firstIncomplete.topic) : lessonStepHref(firstIncomplete.topic, firstIncomplete.state.continueStep),
  };
}

export function premiumHref(topic = null) {
  return topic ? `premium.html?topic=${encodeURIComponent(topic.id)}` : "premium.html";
}

export function getFreeTopicForPlan(track, target = null) {
  const rows = getTrackLessonStates(track);
  if (target && !target.locked) return target;
  const freeRows = rows.filter((row) => !isPremiumTopic(track, row.topic));
  return freeRows.find((row) => !row.state.complete) || freeRows[freeRows.length - 1] || rows[0] || null;
}

export function stepHref(topic, step) {
  return lessonStepHref(topic, step);
}

export function nextTopic(track, topicId) {
  return nextTopicInTrack(track, topicId);
}

function updateProgress(topicId, updater) {
  const profile = getProfile();
  if (!profile) return null;
  const allProgress = { ...(profile.lessonProgress || {}) };
  const previous = allProgress[topicId] || {};
  const completed = { ...(previous.completed || {}) };
  const next = {
    ...previous,
    startedAt: previous.startedAt || now(),
    completed,
    updatedAt: now(),
  };
  updater(next, completed);
  allProgress[topicId] = next;
  return saveProfile({ lessonProgress: allProgress });
}

export function saveLessonCurrent(topicId, stepId) {
  if (!topicId || !stepId) return null;
  return updateProgress(topicId, (next) => {
    next.currentStepId = stepId;
  });
}

export function completeLessonStep(topicId, stepId, nextStepId = null) {
  if (!topicId || !stepId) return null;
  return updateProgress(topicId, (next, completed) => {
    completed[stepId] = completed[stepId] || now();
    next.currentStepId = nextStepId || stepId;
  });
}

export function completeInteractStep(topicId, stepId) {
  return completeLessonStep(topicId, stepId);
}

export function resumeHrefForTopic(track, topic) {
  const state = getLessonState(topic);
  if (isTopicLocked(track, topic, { state })) return premiumHref(topic);
  return lessonStepHref(topic, state.continueStep);
}
