import { DEFAULT_TRACK_ID, getPublicTracks, getTrack } from "../../data/catalog.js";

export const ACTIVE_TRACK_KEY = "algoverse:active-track";

function resolvePublicTrack(trackId) {
  const publicTracks = getPublicTracks();
  return publicTracks.find((track) => track.id === trackId) || null;
}

export function selectedTrackId() {
  try {
    const stored = localStorage.getItem(ACTIVE_TRACK_KEY);
    return resolvePublicTrack(stored)?.id || DEFAULT_TRACK_ID;
  } catch {
    return DEFAULT_TRACK_ID;
  }
}

export function setSelectedTrackId(trackId) {
  const target = resolvePublicTrack(trackId) || getTrack(DEFAULT_TRACK_ID);
  if (!target) return false;
  try {
    localStorage.setItem(ACTIVE_TRACK_KEY, target.id);
  } catch {
    return false;
  }
  return true;
}

export function activeTrack() {
  return resolvePublicTrack(selectedTrackId()) || getTrack(DEFAULT_TRACK_ID);
}

export function activeTrackForProfile(profile) {
  const fromProfile = profile?.onboarding?.activeTrack;
  if (resolvePublicTrack(fromProfile)) return getTrack(fromProfile);
  return activeTrack();
}

export function syncActiveTrackFromProfile(profile) {
  const fromProfile = profile?.onboarding?.activeTrack;
  const targetId = resolvePublicTrack(fromProfile)?.id || DEFAULT_TRACK_ID;
  return setSelectedTrackId(targetId);
}
