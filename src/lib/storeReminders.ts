/**
 * "You're near a grocery store" reminders.
 *
 * Grocery lists that are 3+ days old and still have unchecked items trigger a
 * notification when the phone enters a geofence around a grocery store.
 * Stores come from two places: stores the user pinned, and supermarkets found
 * automatically around them via OpenStreetMap (Overpass API).
 *
 * Only runs when the user turned it on AND gave location permission.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Alert, Platform } from 'react-native';
import { ensureNotifications, notifyNow } from './notifications';
import { peekState, uid } from './storage';
import { REMINDER_MIN_AGE, Settings, Store } from './types';

export const GEOFENCE_TASK = 'donnut-store-geofence';
const REMINDED_KEY = 'donnut:reminded:v1';
const REMIND_EVERY = 12 * 60 * 60 * 1000; // at most one reminder per list per 12h
const MAX_REGIONS = 20; // iOS limit for monitored regions
const RADIUS_M = 150;

type GeofenceBody = { eventType: Location.LocationGeofencingEventType; region: Location.LocationRegion };

if (Platform.OS !== 'web') {
  TaskManager.defineTask<GeofenceBody>(GEOFENCE_TASK, async ({ data, error }) => {
    if (error || !data) return;
    if (data.eventType !== Location.LocationGeofencingEventType.Enter) return;
    await remindAtStore(data.region.identifier);
  });
}

async function remindAtStore(storeId?: string) {
  const state = await peekState().catch(() => null);
  if (!state) return;
  if (!state.settings.storeReminders) return;
  const stores = [...state.settings.pinnedStores, ...state.settings.autoStoresCache];
  const storeName = stores.find((s) => s.id === storeId)?.name ?? 'a grocery store';

  let reminded: Record<string, number> = {};
  try {
    reminded = JSON.parse((await AsyncStorage.getItem(REMINDED_KEY)) ?? '{}') ?? {};
  } catch {
    // damaged: at worst one reminder comes twice
  }
  const now = Date.now();

  const due = state.lists.filter(
    (l) =>
      l.isGrocery && now - l.createdAt >= REMINDER_MIN_AGE && l.items.some((i) => !i.done) && now - (reminded[l.id] ?? 0) >= REMIND_EVERY,
  );
  if (due.length === 0) return;

  const names = due.map((l) => `${l.name} (${l.items.filter((i) => !i.done).length} left)`).join(', ');
  await notifyNow(`🍩 You're near ${storeName}!`, `Donut forget: ${names}`);
  due.forEach((l) => (reminded[l.id] = now));
  await AsyncStorage.setItem(REMINDED_KEY, JSON.stringify(reminded));
}

/**
 * Google Play's "prominent disclosure": before the system asks for background location,
 * say in the app what it is used for. Resolves true when the person wants to go on.
 */
export const LOCATION_DISCLOSURE =
  'DONNUT FORGET uses your location in the background, even when the app is closed or not in use, ' +
  'to notice when you are near a grocery store and remind you about unfinished grocery lists.\n\n' +
  'Your location stays on your phone. To find grocery stores near you, your position is sent to ' +
  'OpenStreetMap, without your name or any ID. You can turn store reminders off at any time in Settings.';

function confirmBackgroundLocation(): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(
      'Store reminders use your location',
      LOCATION_DISCLOSURE,
      [
        { text: 'No thanks', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Continue', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

/** Ask for foreground + background location. Returns a user-facing problem, or null if OK. */
export async function requestLocationAccess(): Promise<string | null> {
  if (Platform.OS === 'web') return 'Store reminders only work in the phone app.';
  const already = await Location.getBackgroundPermissionsAsync().catch(() => null);
  if (!already?.granted && !(await confirmBackgroundLocation())) return 'Store reminders stay off.';
  const fg = await Location.requestForegroundPermissionsAsync();
  if (!fg.granted) return 'Location permission was not given, so store reminders stay off.';
  try {
    const bg = await Location.requestBackgroundPermissionsAsync();
    if (!bg.granted) return 'Please allow location "Always" so the app can remind you when you pass a store.';
  } catch {
    return 'Background location is not available in Expo Go. Use a development build to get store reminders.';
  }
  await ensureNotifications();
  return null;
}

export async function hasLocationAccess() {
  if (Platform.OS === 'web') return false;
  const fg = await Location.getForegroundPermissionsAsync();
  return fg.granted;
}

export async function currentPosition() {
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => {
    throw new Error("Can't find where you are. Check that location is on and try again.");
  });
  return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
}

function distanceM(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Find grocery stores around a point using OpenStreetMap. */
export async function findNearbyStores(at: { latitude: number; longitude: number }, limit: number): Promise<Store[]> {
  const shops = 'supermarket|grocery|greengrocer';
  const around = `around:3000,${at.latitude},${at.longitude}`;
  const query = `[out:json][timeout:20];(node["shop"~"${shops}"](${around});way["shop"~"${shops}"](${around}););out center 80;`;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 25000);
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    signal: stop.signal,
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(query),
  })
    .catch(() => {
      throw new Error("Can't look for stores right now. Check your internet and try again.");
    })
    .finally(() => clearTimeout(timer));
  if (!res.ok) throw new Error('The store map is busy right now. Try again in a few minutes.');
  const json = (await res.json()) as {
    elements: { lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[];
  };
  return json.elements
    .map((e) => ({
      id: uid(),
      name: e.tags?.name ?? e.tags?.brand ?? 'Grocery store',
      latitude: e.lat ?? e.center?.lat ?? 0,
      longitude: e.lon ?? e.center?.lon ?? 0,
      source: 'auto' as const,
    }))
    .filter((s) => s.latitude && s.longitude)
    .sort((a, b) => distanceM(at, a) - distanceM(at, b))
    .slice(0, limit);
}

/** Start/stop/refresh the store geofences to match the settings. */
export async function syncGeofences(settings: Settings) {
  if (Platform.OS === 'web') return;
  const running = await Location.hasStartedGeofencingAsync(GEOFENCE_TASK).catch(() => false);
  const stores = [...settings.pinnedStores, ...(settings.autoStores ? settings.autoStoresCache : [])].slice(0, MAX_REGIONS);

  if (!settings.storeReminders || stores.length === 0) {
    if (running) await Location.stopGeofencingAsync(GEOFENCE_TASK);
    return;
  }
  await Location.startGeofencingAsync(
    GEOFENCE_TASK,
    stores.map((s) => ({
      identifier: s.id,
      latitude: s.latitude,
      longitude: s.longitude,
      radius: RADIUS_M,
      notifyOnEnter: true,
      notifyOnExit: false,
    })),
  );
}

export const MAX_AUTO_STORES = (pinnedCount: number) => Math.max(0, MAX_REGIONS - pinnedCount);
