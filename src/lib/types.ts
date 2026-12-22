/**
 * Data model. Everything lives on the phone (AsyncStorage).
 * Lists already carry members + roles and a version counter so that
 * sharing / syncing between phones can be added later without a migration.
 */

export type Role = 'owner' | 'editor' | 'viewer';

export const ROLE_INFO: Record<Role, { label: string; description: string }> = {
  owner: { label: 'Owner', description: 'Everything: edit, invite people, change roles, delete the list.' },
  editor: { label: 'Editor', description: 'Add, check off and delete items.' },
  viewer: { label: 'Viewer', description: 'Can only look at the list.' },
};

export interface Member {
  id: string;
  name: string;
  role: Role;
}

export interface Item {
  id: string;
  text: string;
  done: boolean;
  deadline?: number; // epoch ms
  notificationId?: string;
  createdAt: number;
  updatedAt: number;
  updatedBy: string;
}

export interface ShoppingList {
  id: string;
  name: string;
  color: string;
  isGrocery: boolean; // grocery lists trigger store reminders
  deadline?: number;
  notificationId?: string;
  members: Member[];
  items: Item[];
  createdAt: number;
  updatedAt: number;
  version: number; // bumped on every change (for future sync)
  /** A throw in progress, saved so leaving the game can't reset your tries. */
  toss?: TossProgress;
}

export interface TossProgress {
  arena: 'room' | 'sling';
  launched: number; // balls thrown at this list so far (all missed, or the last one is flying)
  paidFor: number; // retries already paid for (with breaks)
}

export interface Store {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  source: 'pinned' | 'auto';
}

export interface Profile {
  id: string;
  name: string;
}

export interface Settings {
  sound: boolean;
  storeReminders: boolean;
  autoStores: boolean;
  pinnedStores: Store[];
  autoStoresCache: Store[];
  /** 'mix' | 'room' | 'sling' (see src/game/index.ts) */
  throwStyle: 'mix' | 'room' | 'sling';
}

/** Things the app explained already (each hint goes away once you did it yourself). */
export interface Tips {
  menu: boolean; // held an item to open its menu
  room: boolean; // threw a ball in the 3D room
  sling: boolean; // threw a ball with the slingshot
}

/** A finished list that was crumpled and thrown away. */
export interface TrashedList {
  list: ShoppingList;
  trashedAt: number;
  hit: boolean; // landed in the bin (false = picked up from the floor)
  swish: boolean; // in without touching anything
  tries: number;
}

export interface GameStats {
  streak: number; // consecutive throws that went in
  best: number;
  throws: number;
  hits: number;
  swishes: number;
  rounds: number; // lists thrown (hit or not): "mix" takes turns with this
}

export interface AppState {
  profile: Profile;
  lists: ShoppingList[];
  settings: Settings;
  trash: TrashedList[];
  game: GameStats;
  tips: Tips;
}

export const DAY = 24 * 60 * 60 * 1000;
/** A list must be at least this old before a store reminder fires. */
export const REMINDER_MIN_AGE = 3 * DAY;
