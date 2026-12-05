/**
 * The 10 rooms. Each one adds one new idea, then later rooms mix them:
 *  1 warm-up · 2 far & to the side · 3 over a box · 4 a fan · 5 a rolling bin
 *  6 roll it off a shelf · 7 a bouncy cushion · 8 bank shot off the wall
 *  9 a swinging sign + gusty fan · 10 everything at once
 * After level 10 the rooms come back faster and windier.
 */
import type { Motion } from '../shared/motion';

export interface Box {
  id: string;
  kind: 'box' | 'books' | 'shelf' | 'cushion' | 'cabinet' | 'sign' | 'board';
  c: { x: number; y: number; z: number }; // centre
  half: { x: number; y: number; z: number };
  tilt?: number; // rotation around the z axis (radians, + lifts the right end)
  bounce?: number;
  move?: Motion;
  color: string;
  label?: string;
}

export interface Fan {
  side: 'left' | 'right';
  z1: number;
  z2: number;
  yTop: number;
  ax: number; // cm/s², + blows to the right
  pulse?: number; // seconds per gust
}

export interface Decor {
  kind: 'window' | 'clock' | 'frame' | 'plant' | 'poster' | 'rug' | 'lamp';
  x: number;
  y: number;
  z?: number;
  w?: number;
  text?: string;
}

export interface LevelDef {
  n: number;
  name: string;
  room: { back: number; half: number; wallH: number; wall: string; floor: string };
  bin: { x: number; z: number; baseY: number; r: number; h: number; move?: Motion };
  boxes: Box[];
  fans: Fan[];
  elevation: number; // throwing angle (degrees)
  /** The bin is behind something: show a marker so you know where it is. */
  binHidden?: boolean;
  decor: Decor[];
}

const room = (wall: string, floor: string, back = 700) => ({ back, half: 170, wallH: 260, wall, floor });
const BIN_H = 46;

export const LEVELS: LevelDef[] = [
  {
    n: 1,
    name: 'Warm-up',
    room: room('#F3EEDC', '#E8DCC2'),
    bin: { x: 0, z: 380, baseY: 0, r: 30, h: BIN_H },
    boxes: [],
    fans: [],
    elevation: 50,
    decor: [
      { kind: 'window', x: -70, y: 165, w: 80 },
      { kind: 'clock', x: 75, y: 190 },
    ],
  },
  {
    n: 2,
    name: 'Over there',
    room: room('#E9F1F3', '#DCCDB0'),
    bin: { x: 85, z: 480, baseY: 0, r: 25, h: BIN_H },
    boxes: [],
    fans: [],
    elevation: 50,
    decor: [
      { kind: 'frame', x: -40, y: 170, w: 70, text: '☺' },
      { kind: 'plant', x: -135, y: 0, z: 560 },
      { kind: 'rug', x: -40, y: 0, z: 470, w: 85 },
    ],
  },
  {
    n: 3,
    name: 'The box',
    binHidden: true,
    room: room('#F5EAE0', '#DED2BA'),
    bin: { x: -15, z: 490, baseY: 0, r: 25, h: BIN_H },
    boxes: [{ id: 'box', kind: 'box', c: { x: -15, y: 42, z: 380 }, half: { x: 60, y: 42, z: 28 }, color: '#D9B27C', label: 'FRAGILE' }],
    fans: [],
    elevation: 58,
    decor: [
      { kind: 'poster', x: 60, y: 175, w: 70, text: 'MOVING DAY' },
      { kind: 'lamp', x: -120, y: 0, z: 600 },
    ],
  },
  {
    n: 4,
    name: 'Fan on',
    room: room('#EAF3EA', '#E2D6BF'),
    bin: { x: -40, z: 470, baseY: 0, r: 24, h: BIN_H },
    boxes: [],
    fans: [{ side: 'left', z1: 180, z2: 620, yTop: 400, ax: 330 }],
    elevation: 52,
    decor: [
      { kind: 'window', x: 55, y: 165, w: 90 },
      { kind: 'plant', x: 135, y: 0, z: 600 },
    ],
  },
  {
    n: 5,
    name: 'Rolling bin',
    room: room('#F1ECF6', '#DACBAF'),
    bin: { x: 0, z: 450, baseY: 9, r: 24, h: BIN_H, move: { axis: 'x', amp: 75, period: 3.4 } },
    boxes: [
      {
        id: 'skate',
        kind: 'board',
        c: { x: 0, y: 4.5, z: 450 },
        half: { x: 34, y: 4.5, z: 20 },
        color: '#E07A5F',
        move: { axis: 'x', amp: 75, period: 3.4 },
      },
    ],
    fans: [],
    elevation: 52,
    decor: [
      { kind: 'clock', x: -80, y: 190 },
      { kind: 'frame', x: 60, y: 170, w: 60, text: '🛹' },
    ],
  },
  {
    n: 6,
    name: 'Bookshelf',
    binHidden: true,
    room: room('#F4EFE4', '#D9C7A6'),
    bin: { x: 95, z: 645, baseY: 0, r: 24, h: BIN_H },
    boxes: [
      // slanted shelf on the back wall: land on it, roll off into the bin
      { id: 'shelf', kind: 'shelf', c: { x: 15, y: 118, z: 645 }, half: { x: 62, y: 3, z: 28 }, tilt: -0.2, color: '#B07D4F' },
      // a tall pile of books hides the bin
      { id: 'books', kind: 'books', c: { x: 62, y: 52, z: 575 }, half: { x: 30, y: 52, z: 14 }, color: '#6C8EBF' },
    ],
    fans: [],
    elevation: 55,
    decor: [
      { kind: 'frame', x: -100, y: 190, w: 50, text: '★' },
      { kind: 'lamp', x: -130, y: 0, z: 520 },
    ],
  },
  {
    n: 7,
    name: 'Bouncy cushion',
    binHidden: true,
    room: room('#FBEFEF', '#E0D0B5'),
    bin: { x: 0, z: 610, baseY: 0, r: 24, h: BIN_H },
    boxes: [
      { id: 'cushion', kind: 'cushion', c: { x: 0, y: 14, z: 320 }, half: { x: 62, y: 14, z: 50 }, bounce: 1.15, color: '#EE6FA4' },
      { id: 'wall', kind: 'box', c: { x: 0, y: 50, z: 490 }, half: { x: 110, y: 50, z: 18 }, color: '#D9B27C', label: 'DO NOT STACK' },
    ],
    fans: [],
    elevation: 44,
    decor: [
      { kind: 'window', x: 0, y: 180, w: 110 },
      { kind: 'plant', x: -140, y: 0, z: 650 },
    ],
  },
  {
    n: 8,
    name: 'Bank shot',
    binHidden: true,
    room: room('#EDEFF5', '#D5C3A3', 560),
    bin: { x: -38, z: 530, baseY: 0, r: 22, h: BIN_H },
    boxes: [{ id: 'fridge', kind: 'cabinet', c: { x: -80, y: 72, z: 466 }, half: { x: 46, y: 72, z: 16 }, color: '#C9CED8' }],
    fans: [],
    elevation: 47,
    decor: [
      { kind: 'poster', x: 70, y: 175, w: 66, text: 'BANK IT!' },
      { kind: 'clock', x: -55, y: 205 },
    ],
  },
  {
    n: 9,
    name: 'Swinging sign',
    room: room('#F2F4E6', '#DDCDB0'),
    bin: { x: 35, z: 530, baseY: 0, r: 23, h: BIN_H },
    boxes: [
      {
        id: 'sign',
        kind: 'sign',
        c: { x: 0, y: 150, z: 390 },
        half: { x: 42, y: 26, z: 3 },
        color: '#FFE066',
        label: 'SALE',
        move: { axis: 'x', amp: 95, period: 2.4 },
      },
    ],
    fans: [{ side: 'right', z1: 160, z2: 640, yTop: 400, ax: -340, pulse: 2.8 }],
    elevation: 52,
    decor: [
      { kind: 'window', x: -75, y: 165, w: 80 },
      { kind: 'plant', x: -140, y: 0, z: 620 },
    ],
  },
  {
    n: 10,
    name: 'The boss',
    room: room('#F6EBDD', '#D2BE9C'),
    bin: { x: 0, z: 600, baseY: 80, r: 22, h: BIN_H, move: { axis: 'x', amp: 32, period: 2.8 } },
    boxes: [
      { id: 'cabinet', kind: 'cabinet', c: { x: 0, y: 40, z: 600 }, half: { x: 62, y: 40, z: 40 }, color: '#B07D4F' },
      {
        id: 'lift',
        kind: 'shelf',
        c: { x: 0, y: 115, z: 420 },
        half: { x: 52, y: 4, z: 24 },
        color: '#8FB8DE',
        move: { axis: 'y', amp: 55, period: 2.2 },
      },
    ],
    fans: [{ side: 'left', z1: 180, z2: 660, yTop: 400, ax: 260, pulse: 3.3 }],
    elevation: 55,
    decor: [
      { kind: 'poster', x: -100, y: 185, w: 60, text: 'BOSS' },
      { kind: 'clock', x: 100, y: 200 },
    ],
  },
];

/** Streak 0 → level 1 … streak 9 → level 10; after that, harder remixes. */
export function levelFor(streak: number): LevelDef {
  const s = Math.max(0, Math.floor(streak));
  if (s < LEVELS.length) return LEVELS[s];
  const extra = s - LEVELS.length + 1; // 1, 2, 3…
  const base = LEVELS[5 + (s % 5)]; // remix rooms 6–10
  const faster = Math.max(0.55, 1 - 0.06 * extra);
  const speedUp = (m?: Motion): Motion | undefined => (m ? { ...m, period: m.period * faster } : undefined);
  return {
    ...base,
    n: s + 1,
    name: base.name + ' +' + extra,
    bin: {
      ...base.bin,
      r: Math.max(20, base.bin.r - Math.min(3, extra)),
      move: speedUp(base.bin.move) ?? (extra >= 2 ? { axis: 'x', amp: 22 + 3 * Math.min(extra, 6), period: 3 * faster } : undefined),
    },
    boxes: base.boxes.map((b) => ({ ...b, move: speedUp(b.move) })),
    fans: base.fans.length
      ? base.fans.map((f) => ({ ...f, ax: f.ax * (1 + 0.05 * Math.min(extra, 6)) }))
      : [{ side: s % 2 ? 'left' : 'right', z1: 180, z2: 660, yTop: 400, ax: (s % 2 ? 1 : -1) * (150 + 15 * Math.min(extra, 8)), pulse: 3 }],
  };
}
