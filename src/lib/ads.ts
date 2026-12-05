/**
 * Rewarded video ads — PLACEHOLDER.
 *
 * Retrying a missed throw costs videos: 1st retry → 1 video, 2nd → 1 video, 3rd (last) → 3 videos.
 * Right now each "video" is a short countdown screen (see src/game/AdBreak.tsx).
 * Later: replace showRewardedVideo() with Google AdMob rewarded ads
 * (e.g. react-native-google-mobile-ads, which needs a development build).
 */

export const RETRY_COSTS = [1, 1, 3];
export const MAX_RETRIES = RETRY_COSTS.length;

/** Seconds a placeholder "video" lasts. */
export const PLACEHOLDER_SECONDS = 5;

/** Videos needed for the next retry, or null when no retries are left. */
export function retryCost(missesSoFar: number): number | null {
  return missesSoFar >= 1 && missesSoFar <= MAX_RETRIES ? RETRY_COSTS[missesSoFar - 1] : null;
}
