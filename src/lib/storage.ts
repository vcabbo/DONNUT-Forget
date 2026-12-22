import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, GameStats, Item, Member, Settings, ShoppingList, Store, TossProgress, TrashedList } from './types';
import { listColors } from './theme';

const KEY = 'donnut:state:v1';
/** Saved data that can't be understood is copied here before anything new is written. Never deleted by the app. */
const BROKEN_KEY = 'donnut:state:broken:';
/** Changes made while the saved data can't be read go here, so they never overwrite it. Merged at the next start. */
const SIDE_KEY = 'donnut:state:side:v1';

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export function initialState(): AppState {
  return {
    profile: { id: uid(), name: 'Me' },
    lists: [],
    trash: [],
    game: { streak: 0, best: 0, throws: 0, hits: 0, swishes: 0, rounds: 0 },
    tips: { menu: false, room: false, sling: false },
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

// ---- reading saved data: keep everything that is usable, repair the rest, never crash on it

type Raw = Record<string, unknown>;
const isObj = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);
const objs = (x: unknown): Raw[] => (Array.isArray(x) ? x.filter(isObj) : []);
const str = (x: unknown, or: string) => (typeof x === 'string' && x ? x : or);
const num = (x: unknown, or: number) => (typeof x === 'number' && Number.isFinite(x) ? x : or);
const count = (x: unknown) => Math.max(0, Math.floor(num(x, 0)));
const bool = (x: unknown, or: boolean) => (typeof x === 'boolean' ? x : or);
const maybeNum = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined);
const maybeStr = (x: unknown) => (typeof x === 'string' ? x : undefined);

function readItem(r: Raw, now: number): Item {
  const createdAt = num(r.createdAt, now);
  return {
    ...(r as unknown as Item),
    id: str(r.id, uid()),
    text: str(r.text, '?'),
    done: bool(r.done, false),
    deadline: maybeNum(r.deadline),
    notificationId: maybeStr(r.notificationId),
    createdAt,
    updatedAt: num(r.updatedAt, createdAt),
    updatedBy: str(r.updatedBy, ''),
  };
}

function readToss(x: unknown): TossProgress | undefined {
  if (!isObj(x) || (x.arena !== 'room' && x.arena !== 'sling')) return undefined;
  return { arena: x.arena, launched: count(x.launched), paidFor: count(x.paidFor) };
}

function readList(r: Raw, me: Member, now: number): ShoppingList {
  const createdAt = num(r.createdAt, now);
  const members = objs(r.members).filter((m) => typeof m.id === 'string') as unknown as Member[];
  return {
    ...(r as unknown as ShoppingList),
    id: str(r.id, uid()),
    name: str(r.name, 'New list'),
    color: str(r.color, listColors[0]),
    isGrocery: bool(r.isGrocery, true),
    deadline: maybeNum(r.deadline),
    notificationId: maybeStr(r.notificationId),
    members: members.length ? members : [me],
    items: objs(r.items).map((i) => readItem(i, now)),
    createdAt,
    updatedAt: num(r.updatedAt, createdAt),
    version: num(r.version, 1),
    toss: readToss(r.toss),
  };
}

function readStores(x: unknown, source: Store['source']): Store[] {
  return objs(x)
    .filter((s) => maybeNum(s.latitude) !== undefined && maybeNum(s.longitude) !== undefined)
    .map((s) => ({ id: str(s.id, uid()), name: str(s.name, 'My store'), latitude: s.latitude as number, longitude: s.longitude as number, source }));
}

/** Turn whatever was saved (also by older versions) into a complete, safe state. */
export function readState(parsed: Raw): AppState {
  const base = initialState();
  const now = Date.now();
  const p = isObj(parsed.profile) ? parsed.profile : {};
  const profile = { id: str(p.id, base.profile.id), name: str(p.name, base.profile.name) };
  const me: Member = { ...profile, role: 'owner' };
  const g = isObj(parsed.game) ? parsed.game : {};
  const streak = count(g.streak);
  const game: GameStats = {
    streak,
    best: Math.max(streak, count(g.best)),
    throws: count(g.throws),
    hits: count(g.hits),
    swishes: count(g.swishes),
    rounds: count(g.rounds),
  };
  const s = isObj(parsed.settings) ? parsed.settings : {};
  const settings: Settings = {
    sound: bool(s.sound, true),
    storeReminders: bool(s.storeReminders, false),
    autoStores: bool(s.autoStores, true),
    pinnedStores: readStores(s.pinnedStores, 'pinned'),
    autoStoresCache: readStores(s.autoStoresCache, 'auto'),
    throwStyle: s.throwStyle === 'room' || s.throwStyle === 'sling' ? s.throwStyle : 'mix',
  };
  const trash: TrashedList[] = objs(parsed.trash)
    .filter((t) => isObj(t.list))
    .map((t) => ({
      list: readList(t.list as Raw, me, now),
      trashedAt: num(t.trashedAt, now),
      hit: bool(t.hit, false),
      swish: bool(t.swish, false),
      tries: Math.max(1, count(t.tries)),
    }));
  const t = isObj(parsed.tips) ? parsed.tips : {};
  const tips = { menu: bool(t.menu, false), room: bool(t.room, false), sling: bool(t.sling, false) };
  return { profile, lists: objs(parsed.lists).map((l) => readList(l, me, now)), settings, trash, game, tips };
}

/** Is a whole part of the saved data (or one of its lists) unusable? Then a copy of the original is kept. */
function losesSomething(parsed: Raw, s: AppState) {
  const size = (x: unknown) => (x === undefined || x === null ? 0 : Array.isArray(x) ? x.length : -1);
  return size(parsed.lists) !== s.lists.length || size(parsed.trash) !== s.trash.length;
}

function parse(raw: string): Raw | null {
  try {
    const x: unknown = JSON.parse(raw);
    return isObj(x) ? x : null;
  } catch {
    return null;
  }
}

/** Read a key; a read that fails gets a few more chances. Throws when it keeps failing. */
async function read(key: string): Promise<string | null> {
  for (const wait of [80, 250, 600]) {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  return AsyncStorage.getItem(key);
}

/** Add the lists that were made while the main data couldn't be read. */
function merge(main: AppState, side: AppState): AppState {
  const mine = (l: ShoppingList): ShoppingList => ({
    ...l,
    members: l.members.map((m) => (m.id === side.profile.id ? { ...m, id: main.profile.id, name: main.profile.name } : m)),
  });
  const known = new Set([...main.lists.map((l) => l.id), ...main.trash.map((t) => t.list.id)]);
  return {
    ...main,
    lists: [...side.lists.filter((l) => !known.has(l.id)).map(mine), ...main.lists],
    trash: [...side.trash.filter((t) => !known.has(t.list.id)).map((t) => ({ ...t, list: mine(t.list) })), ...main.trash],
  };
}

let saveKey = KEY;

/** The app's own load, once at startup. Decides where saves go: never over data that couldn't be read. */
export async function loadState(): Promise<AppState> {
  let state = initialState();
  try {
    const raw = await read(KEY);
    if (raw) {
      const parsed = parse(raw);
      if (parsed) state = readState(parsed);
      if (!parsed || losesSomething(parsed, state)) {
        await AsyncStorage.setItem(BROKEN_KEY + Date.now(), raw);
        await AsyncStorage.setItem(KEY, JSON.stringify(state));
      }
    }
    saveKey = KEY;
  } catch {
    saveKey = SIDE_KEY;
  }
  try {
    const raw = await AsyncStorage.getItem(SIDE_KEY);
    const parsed = raw && parse(raw);
    if (!parsed) return state;
    const side = readState(parsed);
    if (saveKey === SIDE_KEY) return side;
    state = merge(state, side);
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
    await AsyncStorage.removeItem(SIDE_KEY);
  } catch {
    // tried again at the next start
  }
  return state;
}

/** Only look at the saved data (used by the background store reminder, which never writes it). */
export async function peekState(): Promise<AppState> {
  const raw = await AsyncStorage.getItem(KEY);
  return readState((raw && parse(raw)) || {});
}

export async function saveState(state: AppState) {
  await AsyncStorage.setItem(saveKey, JSON.stringify(state));
}
