import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from './types';

const KEY = 'donnut:state:v1';

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export function initialState(): AppState {
  return {
    profile: { id: uid(), name: 'Me' },
    lists: [],
    trash: [],
    game: { streak: 0, best: 0, throws: 0, hits: 0, swishes: 0, rounds: 0 },
    settings: {
      sound: true,
      storeReminders: false,
      autoStores: true,
      pinnedStores: [],
      autoStoresCache: [],
      throwStyle: 'mix',
    },
  };
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = initialState();
    return {
      profile: parsed.profile ?? base.profile,
      lists: parsed.lists ?? [],
      settings: { ...base.settings, ...parsed.settings },
      trash: parsed.trash ?? [],
      game: { ...base.game, ...parsed.game },
    };
  } catch {
    return initialState();
  }
}

export async function saveState(state: AppState) {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}
