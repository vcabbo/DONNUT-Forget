import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { cancel, scheduleAt } from './notifications';
import { initialState, loadState, saveState, uid } from './storage';
import { AppState, Item, Role, Settings, ShoppingList, Store } from './types';
import { listColors } from './theme';

type Ctx = ReturnType<typeof useProvideStore>;
const StoreContext = createContext<Ctx | null>(null);

export function myRole(list: ShoppingList, userId: string): Role {
  return list.members.find((m) => m.id === userId)?.role ?? 'viewer';
}
export const canEdit = (role: Role) => role === 'owner' || role === 'editor';

function useProvideStore() {
  const [state, setState] = useState<AppState>(initialState);
  const [loaded, setLoaded] = useState(false);
  const ref = useRef(state);

  useEffect(() => {
    loadState().then((s) => {
      ref.current = s;
      setState(s);
      setLoaded(true);
    });
  }, []);

  const mutate = useCallback((fn: (s: AppState) => AppState) => {
    const next = fn(ref.current);
    ref.current = next;
    setState(next);
    saveState(next);
  }, []);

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

  const getList = (id: string) => ref.current.lists.find((l) => l.id === id);

  const actions = useMemo(
    () => ({
      createList(name: string, isGrocery: boolean, color?: string) {
        const now = Date.now();
        const { profile, lists } = ref.current;
        const list: ShoppingList = {
          id: uid(),
          name: name.trim() || 'New list',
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
        mutate((s) => touchList(s, listId, (l) => ({ ...l, ...patch })));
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
        await cancel(list.notificationId);
        const notificationId = deadline
          ? await scheduleAt(deadline, `🍩 ${list.name} is due!`, 'Donut forget to finish this list.')
          : undefined;
        mutate((s) => touchList(s, listId, (l) => ({ ...l, deadline, notificationId })));
      },

      addItem(listId: string, text: string) {
        const t = text.trim();
        if (!t) return;
        const now = Date.now();
        const item: Item = { id: uid(), text: t, done: false, createdAt: now, updatedAt: now, updatedBy: ref.current.profile.id };
        mutate((s) => touchList(s, listId, (l) => ({ ...l, items: [...l.items, item] })));
      },

      renameItem(listId: string, itemId: string, text: string) {
        if (!text.trim()) return;
        mutate((s) => touchItem(s, listId, itemId, (i) => ({ ...i, text: text.trim() })));
      },

      async toggleItem(listId: string, itemId: string) {
        const item = getList(listId)?.items.find((i) => i.id === itemId);
        if (!item) return;
        const done = !item.done;
        let notificationId = item.notificationId;
        if (done) {
          await cancel(notificationId);
          notificationId = undefined;
        } else if (item.deadline) {
          notificationId = await scheduleAt(item.deadline, `🍩 Donut forget: ${item.text}`, getList(listId)!.name);
        }
        mutate((s) => touchItem(s, listId, itemId, (i) => ({ ...i, done, notificationId })));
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
        await cancel(item.notificationId);
        const notificationId =
          deadline && !item.done ? await scheduleAt(deadline, `🍩 Donut forget: ${item.text}`, list.name) : undefined;
        mutate((s) => touchItem(s, listId, itemId, (i) => ({ ...i, deadline, notificationId })));
      },

      setProfileName(name: string) {
        const n = name.trim() || 'Me';
        mutate((s) => ({
          ...s,
          profile: { ...s.profile, name: n },
          lists: s.lists.map((l) => ({
            ...l,
            members: l.members.map((m) => (m.id === s.profile.id ? { ...m, name: n } : m)),
          })),
        }));
      },

      updateSettings(patch: Partial<Settings>) {
        mutate((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
      },

      pinStore(store: Omit<Store, 'id' | 'source'>) {
        mutate((s) => ({
          ...s,
          settings: { ...s.settings, pinnedStores: [...s.settings.pinnedStores, { ...store, id: uid(), source: 'pinned' }] },
        }));
      },

      removeStore(storeId: string) {
        mutate((s) => ({
          ...s,
          settings: { ...s.settings, pinnedStores: s.settings.pinnedStores.filter((p) => p.id !== storeId) },
        }));
      },

      /** Throw result for a finished list. hit → into the bin; final miss → streak lost. */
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
            trash: [{ list, trashedAt: Date.now(), ...result }, ...s.trash],
            game: {
              streak,
              best: Math.max(s.game.best, streak),
              throws: s.game.throws + result.tries,
              hits: s.game.hits + (result.hit ? 1 : 0),
              swishes: s.game.swishes + (result.swish ? 1 : 0),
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
          createdAt: now,
          updatedAt: now,
          version: t.list.version + 1,
          items: t.list.items.map((i) => ({ ...i, done: false, deadline: undefined, notificationId: undefined })),
        };
        mutate((s) => ({ ...s, trash: s.trash.filter((x) => x.list.id !== listId), lists: [list, ...s.lists] }));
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
    }),
    [mutate],
  );

  return { state, loaded, ...actions };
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
