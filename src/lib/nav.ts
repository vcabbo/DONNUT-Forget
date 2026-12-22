import { Href, router } from 'expo-router';

/** Back, or to a safe screen when there is nothing to go back to (opened from a link or reloaded). */
export function goBack(fallback: Href = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
