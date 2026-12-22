import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { cancel, scheduleAt } from './notifications';
import { initialState, loadState, saveState, uid } from './storage';
import { AppState, Item, Role, Settings, ShoppingList, Store, Tips, TossProgress } from './types';
import { listColors } from './theme';

type Ctx = ReturnType<typeof useProvideStore>;
const StoreContext = createContext<Ctx | null>(null);

export function myRole(list: ShoppingList, userId: string): Role {
  return list.members.find((m) => m.id === userId)?.role ?? 'viewer';
}
export const canEdit = (role: Role) => role === 'owner' || role === 'editor';
export const MAX_NAME = 40;
export const MAX_ITEM = 80;

/** Trim and shorten text, without cutting an emoji in half. */
const clip = (text: string, max: number) => {
  const t = text.trim().slice(0, max);
  return /[\uD800-\uDBFF]$/.test(t) ? t.slice(0, -1) : t;
};

let warned = false;
/** Saving failed (usually: the phone is full). Say so once, instead of losing changes in silence. */
function warnNotSaved() {
  if (warned) return;
  warned = true;
  const title = 'Not saved!';
  const msg = 'Your last change could not be saved. Your phone may be full: free up some space, then change something in the app to save again.';
  if (Platform.OS === 'web') globalThis.alert?.(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

/** Change one list (bumps its version). */
const touchList = (s: AppState, listId: string, fn: (l: ShoppingList) => ShoppingList): AppState => ({
  ...s,
  lists: s.lists.map((l) =>
    l.id === listId ? { ...fn(l), updatedAt: Date.now(), version: l.version + 1 } : l,
  ),
});

const touchItem = (s: AppState, listId: string, itemId: string, fn: (i: Item) => Item) =>
  touchList(s, listId, (l) => ({
    ...l,
    items: l.items.map((i) =>
      i.id === itemId ? { ...fn(i), updatedAt: Date.now(), updatedBy: s.profile.id } : i,
    ),
  }));

function useProvideStore() {
  const [state, setState] = useState<AppState>(initialState);
  const [loaded, setLoaded] = useState(false);
  const ref = useRef(state);
  const loadedRef = useRef(false);
  const early = useRef<((s: AppState) => AppState)[]>([]);

  // Saves run one at a time and always write the newest state (never an older one last).
  const saving = useRef<{ busy: boolean; next: AppState | null }>({ busy: false, next: null });
  const persist = useCallback((s: AppState) => {
    const q = saving.current;
    q.next = s;
    if (q.busy) return;
    q.busy = true;
    (async () => {
      while (q.next) {
        const snapshot = q.next;
        q.next = null;
        await saveState(snapshot).catch(warnNotSaved);
      }
      q.busy = false;
    })();
  }, []);

  useEffect(() => {
    loadState().then((s) => {
      // changes made before the saved data was read are applied on top of it (not lost, not overwriting it)
      const queued = early.current;
      early.current = [];
      const next = queued.reduce((acc, fn) => fn(acc), s);
      ref.current = next;
      loadedRef.current = true;
      setState(next);
      setLoaded(true);
      if (queued.length) persist(next);
    });
  }, [persist]);

  const mutate = useCallback(
    (fn: (s: AppState) => AppState) => {
      if (!loadedRef.current) {
        early.current.push(fn);
        return;
      }
      const next = fn(ref.current);
      if (next === ref.current) return;
      ref.current = next;
      setState(next);
      persist(next);
    },
    [persist],
  );

  const getList = (id: string) => ref.current.lists.find((l) => l.id === id);

  const actions = useMemo(() => {
    const a = {
      createList(name: string, isGrocery: boolean, color?: string) {
        const now = Date.now();
        const { profile, lists } = ref.current;
        const list: ShoppingList = {
          id: uid(),
          name: clip(name, MAX_NAME) || 'New list',
          color: color ?? listColors[lists.length % listColors.length],
          isGrocery,
          members: [{ id: profile.id, name: profile.name, role: 'owner' }],
          items: [],
          createdAt: now,
          updatedAt: now,
          version: 1,
        };
        mutate((s) => ({ ...s, lists: [list, ...s.lists] }));
        return list.id;
      },

      updateList(listId: string, patch: Partial<Pick<ShoppingList, 'name' | 'color' | 'isGrocery'>>) {
        const p = { ...patch };
        if (p.name !== undefined) p.name = clip(p.name, MAX_NAME) || getList(listId)?.name || 'New list';
        const list = getList(listId);
        mutate((s) => touchList(s, listId, (l) => ({ ...l, ...p })));
        if (list?.notificationId && p.name !== undefined && p.name !== list.name) a.setListDeadline(listId, list.deadline); // same for the reminder
      },

      deleteList(listId: string) {
        const list = getList(listId);
        if (!list) return;
        cancel(list.notificationId);
        list.items.forEach((i) => cancel(i.notificationId));
        mutate((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== listId) }));
      },

      async setListDeadline(listId: string, deadline?: number) {
        const list = getList(listId);
        if (!list) return;
        // the deadline shows right away; the reminder is set up after
        mutate((s) => touchList(s, listId, (l) => ({ ...l, deadline, notificationId: undefined })));
        await cancel(list.notificationId);
        const notificationId = deadline
          ? await scheduleAt(deadline, `🍩 ${list.name} is due!`, 'Donut forget to finish this list.')
          : undefined;
        if (!notificationId) return;
        if (getList(listId)?.deadline !== deadline) return void cancel(notificationId); // changed again meanwhile
        mutate((s) => ({ ...s, lists: s.lists.map((l) => (l.id === listId ? { ...l, notificationId } : l)) }));
      },

      addItem(listId: string, text: string) {
        const t = clip(text, MAX_ITEM);
        if (!t) return;
        const now = Date.now();
        const item: Item = { id: uid(), text: t, done: false, createdAt: now, updatedAt: now, updatedBy: ref.current.profile.id };
        mutate((s) => touchList(s, listId, (l) => ({ ...l, items: [...l.items, item] })));
      },

      renameItem(listId: string, itemId: string, text: string) {
        const t = clip(text, MAX_ITEM);
        const item = getList(listId)?.items.find((i) => i.id === itemId);
        if (!t || !item || item.text === t) return;
        mutate((s) => touchItem(s, listId, itemId, (i) => ({ ...i, text: t })));
        if (item.notificationId) a.setItemDeadline(listId, itemId, item.deadline); // the reminder says the new text
      },

      /** Cross out / un-cross an item. Returns true when every item of the list is now crossed out. */
      toggleItem(listId: string, itemId: string): boolean {
        const list = getList(listId);
        const item = list?.items.find((i) => i.id === itemId);
        if (!list || !item) return false;
        const done = !item.done;
        // update right away, from the latest state, so fast double taps work
        mutate((s) => touchItem(s, listId, itemId, (i) => ({ ...i, done, notificationId: undefined })));
        const old = item.notificationId;
        (async () => {
          await cancel(old);
          if (done || !item.deadline || item.deadline < Date.now()) return;
          const notificationId = await scheduleAt(item.deadline, `🍩 Donut forget: ${item.text}`, list.name);
          const now = getList(listId)?.items.find((i) => i.id === itemId);
          if (!notificationId) return;
          if (!now || now.done) return void cancel(notificationId); // crossed out again meanwhile
          mutate((s) => touchItem(s, listId, itemId, (i) => ({ ...i, notificationId })));
        })();
        const after = getList(listId);
        return !!after && after.items.length > 0 && after.items.every((i) => i.done);
      },

      deleteItem(listId: string, itemId: string) {
        const item = getList(listId)?.items.find((i) => i.id === itemId);
        cancel(item?.notificationId);
        mutate((s) => touchList(s, listId, (l) => ({ ...l, items: l.items.filter((i) => i.id !== itemId) })));
      },

      clearDone(listId: string) {
        getList(listId)?.items.filter((i) => i.done).forEach((i) => cancel(i.notificationId));
        mutate((s) => touchList(s, listId, (l) => ({ ...l, items: l.items.filter((i) => !i.done) })));
      },

      async setItemDeadline(listId: string, itemId: string, deadline?: number) {
        const list = getList(listId);
        const item = list?.items.find((i) => i.id === itemId);
        if (!list || !item) return;
        mutate((s) => touchItem(s, listId, itemId, (i) => ({ ...i, deadline, notificationId: undefined })));
        await cancel(item.notificationId);
        const notificationId =
          deadline && !item.done ? await scheduleAt(deadline, `🍩 Donut forget: ${item.text}`, list.name) : undefined;
        if (!notificationId) return;
        const now = getList(listId)?.items.find((i) => i.id === itemId);
        if (!now || now.done || now.deadline !== deadline) return void cancel(notificationId);
        mutate((s) => touchItem(s, listId, itemId, (i) => ({ ...i, notificationId })));
      },

      setProfileName(name: string): string {
        const n = clip(name, MAX_NAME) || 'Me';
        if (n === ref.current.profile.name) return n;
        mutate((s) => ({
          ...s,
          profile: { ...s.profile, name: n },
          lists: s.lists.map((l) => ({
            ...l,
            members: l.members.map((m) => (m.id === s.profile.id ? { ...m, name: n } : m)),
          })),
        }));
        return n;
      },

      updateSettings(patch: Partial<Settings>) {
        mutate((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
      },

      /** The person did it themselves: that hint isn't needed any more. */
      tipDone(tip: keyof Tips) {
        mutate((s) => (s.tips[tip] ? s : { ...s, tips: { ...s.tips, [tip]: true } }));
      },

      pinStore(store: Omit<Store, 'id' | 'source'>) {
        mutate((s) => ({
          ...s,
          settings: { ...s.settings, pinnedStores: [...s.settings.pinnedStores, { ...store, name: clip(store.name, MAX_NAME), id: uid(), source: 'pinned' }] },
        }));
      },

      removeStore(storeId: string) {
        mutate((s) => ({
          ...s,
          settings: { ...s.settings, pinnedStores: s.settings.pinnedStores.filter((p) => p.id !== storeId) },
        }));
      },

      /** Save how far a throw got (balls thrown, retries paid), so leaving can't reset it. */
      saveToss(listId: string, toss: TossProgress) {
        mutate((s) => ({ ...s, lists: s.lists.map((l) => (l.id === listId ? { ...l, toss } : l)) }));
      },

      /** Throw result for a finished list. hit → into the bin; final miss → streak lost. Only counts once. */
      finishThrow(listId: string, result: { hit: boolean; swish: boolean; tries: number }) {
        const list = getList(listId);
        if (!list) return;
        cancel(list.notificationId);
        list.items.forEach((i) => cancel(i.notificationId));
        mutate((s) => {
          const streak = result.hit ? s.game.streak + 1 : 0;
          return {
            ...s,
            lists: s.lists.filter((l) => l.id !== listId),
            trash: [{ list: { ...list, toss: undefined }, trashedAt: Date.now(), ...result }, ...s.trash.filter((t) => t.list.id !== listId)],
            game: {
              streak,
              best: Math.max(s.game.best, streak),
              throws: s.game.throws + result.tries,
              hits: s.game.hits + (result.hit ? 1 : 0),
              swishes: s.game.swishes + (result.swish ? 1 : 0),
              rounds: (s.game.rounds ?? 0) + 1,
            },
          };
        });
      },

      /** Take a list out of the trash and use it again (all items unchecked). */
      reuseFromTrash(listId: string) {
        const t = ref.current.trash.find((x) => x.list.id === listId);
        if (!t) return;
        const now = Date.now();
        const list = {
          ...t.list,
          deadline: undefined,
          notificationId: undefined,
          toss: undefined,
          createdAt: now,
          updatedAt: now,
          version: t.list.version + 1,
          items: t.list.items.map((i) => ({ ...i, done: false, deadline: undefined, notificationId: undefined })),
        };
        mutate((s) => ({
          ...s,
          trash: s.trash.filter((x) => x.list.id !== listId),
          lists: [list, ...s.lists.filter((l) => l.id !== listId)],
        }));
      },

      deleteFromTrash(listId: string) {
        mutate((s) => ({ ...s, trash: s.trash.filter((x) => x.list.id !== listId) }));
      },

      emptyTrash() {
        mutate((s) => ({ ...s, trash: [] }));
      },

      /** Reload from disk (the background store task may have written to it). */
      async reload() {
        const s = await loadState();
        ref.current = s;
        setState(s);
      },
    };
    return a;
  }, [mutate]);

  return { state, loaded, getList, ...actions };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const value = useProvideStore();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
