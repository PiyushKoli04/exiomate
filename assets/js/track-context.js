import { DEFAULT_TRACK_ID, getTrack } from "../../data/catalog.js";

export const ACTIVE_TRACK_KEY = "algoverse:active-track";

export function selectedTrackId() {
  try {
    const stored = localStorage.getItem(ACTIVE_TRACK_KEY);
    return getTrack(stored) ? stored : DEFAULT_TRACK_ID;
  } catch {
    return DEFAULT_TRACK_ID;
  }
}

export function setSelectedTrackId(trackId) {
  if (!getTrack(trackId)) return false;
  try {
    localStorage.setItem(ACTIVE_TRACK_KEY, trackId);
  } catch {
    return false;
  }
  return true;
}

export function activeTrack() {
  return getTrack(selectedTrackId()) || getTrack(DEFAULT_TRACK_ID);
}

export function activeTrackForProfile(profile) {
  const fromProfile = profile?.onboarding?.activeTrack;
  if (getTrack(fromProfile)) return getTrack(fromProfile);
  return activeTrack();
}

export function syncActiveTrackFromProfile(profile) {
  const fromProfile = profile?.onboarding?.activeTrack;
  if (!getTrack(fromProfile)) return false;
  return setSelectedTrackId(fromProfile);
}
