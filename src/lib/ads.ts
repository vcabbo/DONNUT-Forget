/**
 * The price of a retry.
 *
 * Retrying a missed throw costs a short break: 1st retry → 1 break, 2nd → 1, 3rd (last) → 3.
 * Version 1 (store release): each break is a 5-second "catch your breath" countdown with the donut
 * (src/game/shared/AdBreak.tsx). No ads, no tracking.
 * Later, each break can become a Google AdMob rewarded video (react-native-google-mobile-ads);
 * that also needs the App Tracking Transparency prompt and updated privacy answers in both stores
 * (see docs/publish/GUIDE.md, "Adding ads later").
 */

export const RETRY_COSTS = [1, 1, 3];
export const MAX_RETRIES = RETRY_COSTS.length;

/** Seconds one break lasts. */
export const PLACEHOLDER_SECONDS = 5;

/** Videos needed for the next retry, or null when no retries are left. */
export function retryCost(missesSoFar: number): number | null {
  return missesSoFar >= 1 && missesSoFar <= MAX_RETRIES ? RETRY_COSTS[missesSoFar - 1] : null;
}

/** How long the breaks for a retry last in total, in seconds. */
export const retrySeconds = (breaks: number) => breaks * PLACEHOLDER_SECONDS;
