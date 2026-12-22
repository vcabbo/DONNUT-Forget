/**
 * The 10 slingshot levels (side view). One new idea each, then mixed:
 *  1 first fling · 2 up on the shelf · 3 the wall · 4 springboard · 5 headwind
 *  6 bumpers · 7 elevator · 8 spinner · 9 portals · 10 everything
 * After level 10 they come back faster, windier and with a smaller bin.
 * World: 400 × 720, floor at y = 690, y grows downward.
 */
import type { Motion } from '../shared/motion';

export interface Wall {
  a: { x: number; y: number };
  b: { x: number; y: number };
  bounce?: number; // > 1 = springboard
  move?: Motion;
  spin?: number; // radians per second, around its middle
}
export interface Bumper {
  c: { x: number; y: number };
  r: number;
  kick: number; // speed it pushes you away with
  move?: Motion;
}
export interface Fan {
  x: number;
  y: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
  pulse?: number;
}
export interface Portal {
  a: { x: number; y: number }; // go in here…
  b: { x: number; y: number }; // …come out here
  r: number;
  keep?: number; // how much speed you keep coming out (default 0.6)
}
export interface SlingLevel {
  n: number;
  name: string;
  tint: string; // paper tint of the level
  sling: { x: number; y: number };
  bin: { x: number; floorY: number; topW: number; botW: number; h: number; move?: Motion };
  walls: Wall[];
  bumpers: Bumper[];
  fans: Fan[];
  portals: Portal[];
}

const SLING = { x: 70, y: 630 };
const BIN = { topW: 66, botW: 52, h: 78 };
const F = 690; // floor

const level = (l: Partial<SlingLevel> & Pick<SlingLevel, 'n' | 'name' | 'bin'>): SlingLevel => ({
  tint: '#FBFAF4',
  sling: SLING,
  walls: [],
  bumpers: [],
  fans: [],
  portals: [],
  ...l,
});
const shelf = (x1: number, x2: number, y: number): Wall => ({ a: { x: x1, y }, b: { x: x2, y } });

export const SLING_LEVELS: SlingLevel[] = [
  level({ n: 1, name: 'First fling', bin: { x: 300, floorY: F, ...BIN, topW: 74, botW: 58 } }),
  level({
    n: 2,
    name: 'Up on the shelf',
    tint: '#F3F8FB',
    bin: { x: 320, floorY: 526, ...BIN, topW: 74, botW: 58 },
    walls: [shelf(265, 380, 530)],
  }),
  level({
    n: 3,
    name: 'The wall',
    tint: '#FBF6EE',
    bin: { x: 320, floorY: F, ...BIN },
    walls: [{ a: { x: 215, y: F }, b: { x: 215, y: 470 } }],
  }),
  level({
    n: 4,
    name: 'Springboard',
    tint: '#FDF1F5',
    // the bin is too high to reach: bounce off the springboard
    bin: { x: 344, floorY: 420, ...BIN, topW: 100, botW: 78 },
    walls: [shelf(290, 398, 424), { a: { x: 145, y: F - 8 }, b: { x: 290, y: F - 8 }, bounce: 1.5 }],
  }),
  level({
    n: 5,
    name: 'Headwind',
    tint: '#F0F7F2',
    bin: { x: 325, floorY: F, ...BIN, topW: 62, botW: 48 },
    fans: [{ x: 140, y: 60, w: 130, h: 630, ax: -1250, ay: 0 }],
  }),
  level({
    n: 6,
    name: 'Bumpers',
    tint: '#FFF8E6',
    bin: { x: 330, floorY: F, ...BIN },
    bumpers: [
      { c: { x: 190, y: 435 }, r: 25, kick: 380 },
      { c: { x: 264, y: 312 }, r: 21, kick: 380 },
      { c: { x: 242, y: 570 }, r: 23, kick: 380 },
    ],
  }),
  level({
    n: 7,
    name: 'Elevator',
    tint: '#F5F1FA',
    bin: { x: 330, floorY: 560, ...BIN, move: { axis: 'y', amp: 75, period: 3.8 } },
    walls: [{ ...shelf(275, 385, 564), move: { axis: 'y', amp: 75, period: 3.8 } }],
  }),
  level({
    n: 8,
    name: 'Spinner',
    tint: '#EEF5FB',
    bin: { x: 320, floorY: F, ...BIN, topW: 72, botW: 56 },
    walls: [{ a: { x: 245, y: 520 }, b: { x: 315, y: 520 }, spin: 2.6 }],
  }),
  level({
    n: 9,
    name: 'Portals',
    tint: '#F6F0FB',
    // the bin is locked in a box: go through the blue portal
    bin: { x: 335, floorY: F, ...BIN },
    walls: [
      { a: { x: 270, y: 540 }, b: { x: 270, y: F } },
      { a: { x: 396, y: 540 }, b: { x: 396, y: F } },
      shelf(270, 396, 540),
    ],
    portals: [{ a: { x: 190, y: 430 }, b: { x: 333, y: 578 }, r: 22 }],
  }),
  level({
    n: 10,
    name: 'The boss',
    tint: '#FBEFE6',
    bin: { x: 315, floorY: F, ...BIN, topW: 50, botW: 39, move: { axis: 'x', amp: 55, period: 2.6 } },
    walls: [{ a: { x: 185, y: 470 }, b: { x: 275, y: 470 }, spin: -2.6 }],
    bumpers: [{ c: { x: 240, y: 300 }, r: 22, kick: 400, move: { axis: 'x', amp: 50, period: 2.2 } }],
    fans: [{ x: 120, y: 60, w: 170, h: 630, ax: -520, ay: 0, pulse: 3 }],
  }),
];

/** Streak 0 → level 1 … after level 10, harder remixes of 6–10. */
export function slingLevelFor(streak: number): SlingLevel {
  const s = Math.max(0, Math.floor(streak));
  if (s < SLING_LEVELS.length) return SLING_LEVELS[s];
  const extra = s - SLING_LEVELS.length + 1;
  const base = SLING_LEVELS[5 + (s % 5)];
  const faster = Math.max(0.7, 1 - 0.04 * extra);
  const speedUp = (m?: Motion): Motion | undefined => (m ? { ...m, period: m.period * faster } : undefined);
  const shrink = Math.min(6, extra);
  return {
    ...base,
    n: s + 1,
    name: base.name + ' +' + extra,
    bin: { ...base.bin, topW: base.bin.topW - shrink, botW: base.bin.botW - shrink * 0.8, move: speedUp(base.bin.move) },
    walls: base.walls.map((w) => ({ ...w, move: speedUp(w.move), spin: w.spin ? w.spin / faster : undefined })),
    bumpers: base.bumpers.map((b) => ({ ...b, move: speedUp(b.move) })),
    fans: base.fans.length
      ? base.fans.map((f) => ({ ...f, ax: f.ax * (1 + 0.05 * Math.min(extra, 6)) }))
      : [{ x: 130, y: 100, w: 150, h: 590, ax: (s % 2 ? -1 : 1) * (200 + 20 * Math.min(extra, 8)), ay: 0, pulse: 3 }],
  };
}
