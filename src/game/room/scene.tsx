/**
 * The 3D room, drawn like a pencil doodle on a notebook page.
 * Everything is projected once with the camera; things that move are shifted
 * on the UI thread by the game clock.
 */
import { Circle, DashPathEffect, Group, Path, SkFont, SkPath, Skia, Text as SkText } from '@shopify/react-native-skia';
import React from 'react';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';
import { smoothPath, wobblyLine } from '../../lib/handdrawn';
import { colors } from '../../lib/theme';
import type { Box, Decor, Fan, LevelDef } from './levels';
import { BALL_CM, binPos, boxPos, Cam, CAM_Y, Motion, offset, project, V3 } from './physics';

type Pt = [number, number];
const INK = colors.ink;

// ---------- small helpers
const P = (cam: Cam, x: number, y: number, z: number): Pt => {
  const p = project(cam, x, y, z);
  return [p.x, p.y];
};
const poly = (pts: Pt[]): SkPath => {
  const b = Skia.PathBuilder.Make();
  pts.forEach(([x, y], i) => (i ? b.lineTo(x, y) : b.moveTo(x, y)));
  return b.close().build();
};
const svg = (d: string): SkPath => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
const sketch = (seed: string, pts: Pt[], closed = true, shake = 0.8): string => {
  const out: string[] = [];
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    out.push(wobblyLine(`${seed}:${i}`, a[0], a[1], b[0], b[1], shake));
  }
  return out.join(' ');
};
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// ---------- the room
export interface RoomArt {
  ceiling: SkPath;
  back: SkPath;
  left: SkPath;
  right: SkPath;
  floor: SkPath;
  boards: SkPath;
  lines: SkPath;
  decor: { fills: { path: SkPath; color: string }[]; ink: SkPath; texts: { x: number; y: number; s: number; text: string }[] };
}

export function buildRoom(level: LevelDef, cam: Cam): RoomArt {
  const { back, half, wallH } = level.room;
  const near = 40;
  const c = (x: number, y: number, z: number) => P(cam, x, y, z);
  const BL = c(-half, 0, back);
  const BR = c(half, 0, back);
  const TR = c(half, wallH, back);
  const TL = c(-half, wallH, back);
  const nBL = c(-half, 0, near);
  const nBR = c(half, 0, near);
  const nTL = c(-half, wallH, near);
  const nTR = c(half, wallH, near);

  const boards: string[] = [];
  for (let x = -half + 34; x < half; x += 34) boards.push(wobblyLine('board' + x, ...c(x, 0, near * 2), ...c(x, 0, back), 0.5));
  for (const z of [back * 0.45, back * 0.7]) boards.push(wobblyLine('seam' + z, ...c(-half, 0, z), ...c(half, 0, z), 0.4));

  const lines = [
    sketch('backwall', [BL, BR, TR, TL], true, 1),
    wobblyLine('edgeBL', ...BL, ...nBL, 1),
    wobblyLine('edgeBR', ...BR, ...nBR, 1),
    wobblyLine('edgeTL', ...TL, ...nTL, 1),
    wobblyLine('edgeTR', ...TR, ...nTR, 1),
    // skirting board
    wobblyLine('skirt', ...c(-half, 10, back), ...c(half, 10, back), 0.5),
  ].join(' ');

  return {
    ceiling: poly([TL, TR, nTR, nTL]),
    back: poly([BL, BR, TR, TL]),
    left: poly([nBL, BL, TL, nTL]),
    right: poly([BR, nBR, nTR, TR]),
    floor: poly([nBL, nBR, BR, BL]),
    boards: svg(boards.join(' ')),
    lines: svg(lines),
    decor: buildDecor(level, cam),
  };
}

function buildDecor(level: LevelDef, cam: Cam): RoomArt['decor'] {
  const back = level.room.back - 1;
  const fills: { path: SkPath; color: string }[] = [];
  const ink: string[] = [];
  const texts: { x: number; y: number; s: number; text: string }[] = [];
  const wallRect = (seed: string, x: number, y: number, w: number, h: number, fill: string) => {
    const pts: Pt[] = [P(cam, x - w / 2, y - h / 2, back), P(cam, x + w / 2, y - h / 2, back), P(cam, x + w / 2, y + h / 2, back), P(cam, x - w / 2, y + h / 2, back)];
    fills.push({ path: poly(pts), color: fill });
    ink.push(sketch(seed, pts, true, 0.6));
    return pts;
  };
  const circle = (cx: number, cy: number, z: number, r: number, flat = false): Pt[] =>
    Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return flat ? P(cam, cx + Math.cos(a) * r, cy, z + Math.sin(a) * r) : P(cam, cx + Math.cos(a) * r, cy + Math.sin(a) * r, z);
    });

  level.decor.forEach((d: Decor, i) => {
    const seed = `decor${level.n}:${i}`;
    if (d.kind === 'window') {
      const w = d.w ?? 80;
      const h = w * 0.75;
      wallRect(seed, d.x, d.y, w, h, '#CFE8F7');
      ink.push(wobblyLine(seed + 'v', ...P(cam, d.x, d.y - h / 2, back), ...P(cam, d.x, d.y + h / 2, back), 0.5));
      ink.push(wobblyLine(seed + 'h', ...P(cam, d.x - w / 2, d.y, back), ...P(cam, d.x + w / 2, d.y, back), 0.5));
      // a cloud
      const cl = circle(d.x - w * 0.22, d.y + h * 0.2, back, w * 0.08);
      fills.push({ path: poly(cl), color: '#FFFFFF' });
    } else if (d.kind === 'clock') {
      const pts = circle(d.x, d.y, back, 16);
      fills.push({ path: poly(pts), color: '#FFFFFF' });
      ink.push(smoothPath([...pts, pts[0]]));
      ink.push(wobblyLine(seed + 'a', ...P(cam, d.x, d.y, back), ...P(cam, d.x, d.y + 11, back), 0.3));
      ink.push(wobblyLine(seed + 'b', ...P(cam, d.x, d.y, back), ...P(cam, d.x + 8, d.y - 3, back), 0.3));
    } else if (d.kind === 'frame') {
      const w = d.w ?? 60;
      const h = w * 0.8;
      wallRect(seed, d.x, d.y, w, h, '#FFF6D6');
      // a little mountain + sun doodle
      ink.push(
        sketch(seed + 'm', [P(cam, d.x - w * 0.4, d.y - h * 0.3, back), P(cam, d.x - w * 0.1, d.y + h * 0.15, back), P(cam, d.x + w * 0.05, d.y - h * 0.05, back), P(cam, d.x + w * 0.2, d.y + h * 0.1, back), P(cam, d.x + w * 0.4, d.y - h * 0.3, back)], false, 0.4),
      );
      fills.push({ path: poly(circle(d.x + w * 0.25, d.y + h * 0.25, back, w * 0.08)), color: '#F4CF8E' });
    } else if (d.kind === 'poster') {
      const w = d.w ?? 70;
      const h = w * 1.25;
      wallRect(seed, d.x, d.y, w, h, '#FCE3EC');
      const p = project(cam, d.x, d.y, back);
      if (d.text) texts.push({ x: p.x, y: p.y, s: p.s, text: d.text });
    } else if (d.kind === 'plant') {
      const z = d.z ?? back - 40;
      const pot: Pt[] = [P(cam, d.x - 14, 0, z), P(cam, d.x + 14, 0, z), P(cam, d.x + 18, 30, z), P(cam, d.x - 18, 30, z)];
      fills.push({ path: poly(pot), color: '#D9824B' });
      ink.push(sketch(seed + 'pot', pot, true, 0.5));
      for (let k = 0; k < 5; k++) {
        const lx = d.x + (k - 2) * 10;
        const ly = 72 - Math.abs(k - 2) * 9;
        const base = P(cam, d.x, 30, z);
        const tip = P(cam, lx, ly, z);
        ink.push(wobblyLine(seed + 'leaf' + k, base[0], base[1], tip[0], tip[1], 0.8));
        fills.push({ path: poly(circle(lx, ly, z, 8)), color: '#7CC08A' });
      }
    } else if (d.kind === 'lamp') {
      const z = d.z ?? back - 40;
      ink.push(wobblyLine(seed + 'pole', ...P(cam, d.x, 0, z), ...P(cam, d.x, 140, z), 0.6));
      const shadeP: Pt[] = [P(cam, d.x - 14, 140, z), P(cam, d.x + 14, 140, z), P(cam, d.x + 9, 165, z), P(cam, d.x - 9, 165, z)];
      fills.push({ path: poly(shadeP), color: '#FFE9A8' });
      ink.push(sketch(seed + 'shade', shadeP, true, 0.4));
    } else if (d.kind === 'rug') {
      const pts = circle(d.x, 0.5, d.z ?? back / 2, d.w ?? 120, true);
      fills.push({ path: poly(pts), color: 'rgba(238,111,164,0.18)' });
      ink.push(smoothPath([...pts, pts[0]]));
    }
  });
  return { fills, ink: svg(ink.join(' ')), texts };
}

// ---------- boxes, shelves, cushions…
interface Face {
  path: SkPath;
  color: string;
}
export interface BoxArt {
  faces: Face[];
  outline: SkPath;
  extra: SkPath; // details in ink
  extraFills: Face[];
  label?: { x: number; y: number; s: number; text: string };
  z: number;
}

const FACES: { n: V3; c: [number, number, number][] }[] = [
  { n: { x: 0, y: 0, z: -1 }, c: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]] }, // front
  { n: { x: 0, y: 1, z: 0 }, c: [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]] }, // top
  { n: { x: 0, y: -1, z: 0 }, c: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] }, // bottom
  { n: { x: -1, y: 0, z: 0 }, c: [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]] }, // left
  { n: { x: 1, y: 0, z: 0 }, c: [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]] }, // right
];
const FACE_LIGHT = [1, 1.18, 0.6, 0.82, 0.78];

/** Box corner in the world (base position). */
function corner(b: Box, sx: number, sy: number, sz: number): V3 {
  const lx = sx * b.half.x;
  const ly = sy * b.half.y;
  const cos = Math.cos(b.tilt ?? 0);
  const sin = Math.sin(b.tilt ?? 0);
  return { x: b.c.x + cos * lx - sin * ly, y: b.c.y + sin * lx + cos * ly, z: b.c.z + sz * b.half.z };
}
function worldNormal(b: Box, n: V3): V3 {
  const cos = Math.cos(b.tilt ?? 0);
  const sin = Math.sin(b.tilt ?? 0);
  return { x: cos * n.x - sin * n.y, y: sin * n.x + cos * n.y, z: n.z };
}
const camSees = (n: V3, p: V3) => n.x * -p.x + n.y * (CAM_Y - p.y) + n.z * -p.z > 0;

export function buildBox(b: Box, cam: Cam, wallZ: number, wallH: number): BoxArt {
  const faces: Face[] = [];
  const edges: string[] = [];
  const extra: string[] = [];
  const extraFills: Face[] = [];
  const pr = (v: V3) => P(cam, v.x, v.y, v.z);
  FACES.forEach((f, fi) => {
    const pts3 = f.c.map(([sx, sy, sz]) => corner(b, sx, sy, sz));
    const mid = pts3.reduce((a, p) => ({ x: a.x + p.x / 4, y: a.y + p.y / 4, z: a.z + p.z / 4 }), { x: 0, y: 0, z: 0 });
    if (!camSees(worldNormal(b, f.n), mid)) return;
    const pts = pts3.map(pr);
    faces.push({ path: poly(pts), color: shade(b.color, FACE_LIGHT[fi]) });
    edges.push(sketch(`${b.id}:f${fi}`, pts, true, 0.7));
  });

  const front = (u: number, v: number): Pt => pr(corner(b, u, v, -1));
  const top = (u: number, w: number): Pt => pr(corner(b, u, 1, w));
  if (b.kind === 'box') {
    // packing tape over the top and down the front
    extra.push(wobblyLine(b.id + 'tape', ...top(0, 1), ...top(0, -1), 0.5));
    extra.push(wobblyLine(b.id + 'tape2', ...front(0, 1), ...front(0, 0.55), 0.5));
  } else if (b.kind === 'books') {
    const bandColors = ['#E07A5F', '#81B29A', '#F2CC8F', '#6C8EBF', '#C97BB6', '#F4A261'];
    const n = Math.max(3, Math.round((b.half.y * 2) / 13));
    for (let i = 0; i < n; i++) {
      const v0 = -1 + (2 * i) / n;
      const v1 = -1 + (2 * (i + 1)) / n;
      const inset = ((i * 37) % 5) / 30;
      const pts: Pt[] = [front(-1 + inset, v0), front(1 - inset * 0.5, v0), front(1 - inset * 0.5, v1), front(-1 + inset, v1)];
      extraFills.push({ path: poly(pts), color: bandColors[i % bandColors.length] });
      extra.push(wobblyLine(`${b.id}:band${i}`, ...pts[0], ...pts[1], 0.4));
    }
  } else if (b.kind === 'shelf' && !b.move) {
    // brackets to the wall
    for (const u of [-0.7, 0.7]) {
      const under = corner(b, u, -1, 0.6);
      extra.push(wobblyLine(`${b.id}:br${u}`, ...pr(under), ...pr({ x: under.x, y: under.y - 22, z: wallZ - 1 }), 0.4));
    }
  } else if (b.kind === 'cushion') {
    for (const u of [-0.5, 0, 0.5]) extraFills.push({ path: poly(dot(cam, corner(b, u, 1, 0), 2.2)), color: shade(b.color, 0.7) });
  } else if (b.kind === 'cabinet') {
    extra.push(wobblyLine(b.id + 'door', ...front(0, -0.9), ...front(0, 0.9), 0.4));
    extraFills.push({ path: poly(dot(cam, corner(b, -0.15, 0.1, -1.05), 2.5)), color: INK });
    extraFills.push({ path: poly(dot(cam, corner(b, 0.15, 0.1, -1.05), 2.5)), color: INK });
  } else if (b.kind === 'sign') {
    // strings up to the ceiling
    for (const u of [-0.8, 0.8]) {
      const a = corner(b, u, 1, 0);
      extra.push(wobblyLine(`${b.id}:str${u}`, ...pr(a), ...pr({ x: a.x, y: wallH, z: a.z }), 0.3));
    }
  } else if (b.kind === 'board') {
    for (const u of [-0.7, 0.7]) extraFills.push({ path: poly(dot(cam, corner(b, u, -1, -1), 3.5)), color: '#444' });
  }

  let label: BoxArt['label'];
  if (b.label) {
    const p = project(cam, b.c.x, b.c.y + (b.kind === 'box' ? -b.half.y * 0.1 : 0), b.c.z - b.half.z - 0.5);
    label = { x: p.x, y: p.y, s: p.s, text: b.label };
  }
  return { faces, outline: svg(edges.join(' ')), extra: svg(extra.join(' ')), extraFills, label, z: b.c.z };
}

function dot(cam: Cam, c: V3, r: number): Pt[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return P(cam, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, c.z);
  });
}

// ---------- the bin
export interface BinArt {
  inside: SkPath;
  rimBack: SkPath;
  body: SkPath;
  ribs: SkPath;
  outline: SkPath;
  rimFront: SkPath;
  z: number;
}
export function buildBin(level: LevelDef, cam: Cam): BinArt {
  const { x, z, baseY, r, h } = level.bin;
  const N = 32;
  const ring = (y: number, rr: number, from: number, to: number) =>
    Array.from({ length: N + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / N;
      return P(cam, x + Math.cos(a) * rr, y, z + Math.sin(a) * rr);
    });
  const topY = baseY + h;
  const rb = r * 0.82;
  // angles: π (left) → 3π/2 (closest to you) → 2π (right) is the front half
  const topFront = ring(topY, r + 1.5, Math.PI, Math.PI * 2);
  const topBack = ring(topY, r + 1.5, 0, Math.PI);
  const botFront = ring(baseY, rb, Math.PI, Math.PI * 2);
  const ribs: string[] = [];
  for (let i = 1; i < 7; i++) {
    const a = Math.PI + (Math.PI * i) / 7;
    ribs.push(
      wobblyLine(
        'rib' + i,
        ...P(cam, x + Math.cos(a) * r * 0.97, topY - 5, z + Math.sin(a) * r * 0.97),
        ...P(cam, x + Math.cos(a) * rb, baseY + 3, z + Math.sin(a) * rb),
        0.5,
      ),
    );
  }
  const L = (pts: Pt[]) => smoothPath(pts);
  return {
    inside: poly(ring(topY, r + 1.5, 0, Math.PI * 2)),
    rimBack: svg(L(topBack)),
    body: poly([...topFront, ...botFront.slice().reverse()]),
    ribs: svg(ribs.join(' ')),
    outline: svg(
      [
        wobblyLine('binL', ...topFront[0], ...botFront[0], 0.8),
        wobblyLine('binR', ...topFront[N], ...botFront[N], 0.8),
        L(botFront),
      ].join(' '),
    ),
    rimFront: svg(L(topFront)),
    z,
  };
}

// ---------- fans
export interface FanArt {
  body: SkPath;
  blades: SkPath;
  streaks: SkPath;
  dir: number;
  scale: number;
}
export function buildFan(f: Fan, level: LevelDef, cam: Cam): FanArt {
  const half = level.room.half;
  const x = (f.side === 'left' ? -1 : 1) * (half - 16);
  const z = f.z2 - 30; // near the back, so it stays on screen
  const c = project(cam, x, 70, z);
  const R = 26 * c.s;
  const ink: string[] = [];
  // stand
  ink.push(wobblyLine('fanpole' + f.side, c.x, c.y, ...P(cam, x, 0, z), 0.6));
  ink.push(wobblyLine('fanfoot' + f.side, ...P(cam, x, 0, z - 16), ...P(cam, x, 0, z + 16), 0.6));
  const blades: string[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    blades.push(smoothPath([[c.x, c.y], [c.x + Math.cos(a + 0.5) * R * 0.85, c.y + Math.sin(a + 0.5) * R * 0.85], [c.x + Math.cos(a) * R * 0.9, c.y + Math.sin(a) * R * 0.9], [c.x, c.y]]));
  }
  const streaks: string[] = [];
  const rows = [0.25, 0.5, 0.75];
  rows.forEach((u, i) => {
    const zz = f.z1 + (f.z2 - f.z1) * u;
    for (const yy of [60 + i * 25, 130 + i * 15]) {
      streaks.push(wobblyLine(`wind${i}:${yy}`, ...P(cam, -half + 30, yy, zz), ...P(cam, half - 30, yy, zz), 1.6));
    }
  });
  return {
    body: svg(ink.join(' ') + ' ' + smoothPath(Array.from({ length: 25 }, (_, i) => [c.x + Math.cos((i / 24) * Math.PI * 2) * R, c.y + Math.sin((i / 24) * Math.PI * 2) * R]))),
    blades: svg(blades.join(' ')),
    streaks: svg(streaks.join(' ')),
    dir: Math.sign(f.ax),
    scale: c.s,
  };
}

// ---------- depth sorting: which things is the ball in front of?
export type Layer =
  | { kind: 'box'; key: number; box: Box; art: BoxArt }
  | { kind: 'binBack'; key: number; art: BinArt }
  | { kind: 'binFront'; key: number; art: BinArt };

export function buildLayers(level: LevelDef, cam: Cam): Layer[] {
  const bin = buildBin(level, cam);
  const layers: Layer[] = [
    ...level.boxes.map((b) => ({ kind: 'box' as const, key: b.c.z + b.half.z, box: b, art: buildBox(b, cam, level.room.back, level.room.wallH) })),
    { kind: 'binBack', key: level.bin.z + level.bin.r * 0.5, art: bin },
    { kind: 'binFront', key: level.bin.z - level.bin.r * 0.5, art: bin },
  ];
  return layers.sort((a, b) => b.key - a.key); // far first
}

export function ballInFront(layer: Layer, level: LevelDef, p: V3, t: number): boolean {
  const r = BALL_CM;
  if (layer.kind === 'binBack') {
    const b = binPos(level, t);
    return p.z < b.z + level.bin.r + r;
  }
  if (layer.kind === 'binFront') {
    const b = binPos(level, t);
    const top = b.y + level.bin.h;
    if (p.y - r * 0.5 > top) return true;
    if (p.z < b.z - level.bin.r - r) return true;
    return Math.abs(p.x - b.x) > level.bin.r + r && p.z < b.z;
  }
  const b = layer.box;
  const c = boxPos(b, t);
  const cos = Math.cos(b.tilt ?? 0);
  const sin = Math.sin(b.tilt ?? 0);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const lp = { x: cos * dx + sin * dy, y: -sin * dx + cos * dy, z: p.z - c.z };
  for (const f of FACES) {
    const h = { x: f.n.x * b.half.x, y: f.n.y * b.half.y, z: f.n.z * b.half.z };
    const wn = worldNormal(b, f.n);
    const wc = { x: c.x + cos * h.x - sin * h.y, y: c.y + sin * h.x + cos * h.y, z: c.z + h.z };
    if (!camSees(wn, wc)) continue;
    const out = (lp.x - h.x) * f.n.x + (lp.y - h.y) * f.n.y + (lp.z - h.z) * f.n.z;
    if (out > -r * 0.5) return true;
  }
  return false;
}

/** Height of whatever is under the ball (for its shadow). */
export function groundUnder(level: LevelDef, p: V3, t: number): number {
  let g = 0;
  for (const b of level.boxes) {
    if (b.tilt) continue;
    const c = boxPos(b, t);
    const top = c.y + b.half.y;
    if (Math.abs(p.x - c.x) < b.half.x && Math.abs(p.z - c.z) < b.half.z && p.y >= top - 1) g = Math.max(g, top);
  }
  const bin = binPos(level, t);
  if (Math.hypot(p.x - bin.x, p.z - bin.z) < level.bin.r && p.y >= bin.y) g = Math.max(g, bin.y);
  return g;
}

// ---------- React pieces
/** Shifts its children with a moving thing (projected at depth z). */
export function Moving({ motion, z, clock, cam, children }: { motion?: Motion; z: number; clock: SharedValue<number>; cam: Cam; children: React.ReactNode }) {
  const transform = useDerivedValue(() => {
    const o = offset(motion, clock.value);
    return [{ translateX: (cam.F * o.x) / z }, { translateY: (-cam.F * o.y) / z }];
  });
  if (!motion) return <Group>{children}</Group>;
  return <Group transform={transform}>{children}</Group>;
}

export function RoomView({ art, level, font }: { art: RoomArt; level: LevelDef; font: SkFont | null }) {
  const wall = level.room.wall;
  return (
    <Group>
      <Path path={art.ceiling} color={shade(wall, 1.25)} opacity={0.85} />
      <Path path={art.left} color={shade(wall, 0.93)} opacity={0.9} />
      <Path path={art.right} color={shade(wall, 0.9)} opacity={0.9} />
      <Path path={art.back} color={wall} opacity={0.9} />
      <Path path={art.floor} color={level.room.floor} opacity={0.9} />
      <Path path={art.boards} style="stroke" strokeWidth={1} color="rgba(120,90,50,0.35)" strokeCap="round" />
      {art.decor.fills.map((f, i) => (
        <Path key={i} path={f.path} color={f.color} />
      ))}
      <Path path={art.decor.ink} style="stroke" strokeWidth={1.6} color={colors.pencil} strokeCap="round" strokeJoin="round" />
      {font &&
        art.decor.texts.map((t, i) => (
          <Group key={i} transform={[{ translateX: t.x }, { translateY: t.y }, { scale: Math.min(1.2, t.s * 0.75) }, { rotate: -0.05 }]}>
            <SkText x={-font.getTextWidth(t.text) / 2} y={7} text={t.text} font={font} color={colors.frostingDark} />
          </Group>
        ))}
      <Path path={art.lines} style="stroke" strokeWidth={2} color={colors.pencil} strokeCap="round" />
    </Group>
  );
}

export function FanView({ art, clock }: { art: FanArt; clock: SharedValue<number> }) {
  const phase = useDerivedValue(() => -art.dir * clock.value * 160);
  const spin = useDerivedValue(() => [{ rotate: clock.value * 14 }]);
  // spin the blades around their own centre
  const b = art.blades.getBounds();
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  return (
    <Group>
      <Path path={art.streaks} style="stroke" strokeWidth={1.8} color={colors.inkSoft} opacity={0.45} strokeCap="round">
        <DashPathEffect intervals={[18, 30]} phase={phase} />
      </Path>
      <Path path={art.body} style="stroke" strokeWidth={2.2} color={colors.ink} strokeCap="round" />
      <Group origin={{ x: cx, y: cy }} transform={spin}>
        <Path path={art.blades} color="#8FB8DE" />
        <Path path={art.blades} style="stroke" strokeWidth={1.4} color={colors.ink} />
      </Group>
      <Circle cx={cx} cy={cy} r={3} color={colors.ink} />
    </Group>
  );
}

export function BoxView({ art, font }: { art: BoxArt; font: SkFont | null }) {
  return (
    <Group>
      {art.faces.map((f, i) => (
        <Path key={i} path={f.path} color={f.color} />
      ))}
      {art.extraFills.map((f, i) => (
        <Path key={'x' + i} path={f.path} color={f.color} />
      ))}
      <Path path={art.extra} style="stroke" strokeWidth={1.4} color={INK} opacity={0.7} strokeCap="round" />
      <Path path={art.outline} style="stroke" strokeWidth={2.2} color={INK} strokeCap="round" strokeJoin="round" />
      {font && art.label && (
        <Group transform={[{ translateX: art.label.x }, { translateY: art.label.y }, { scale: Math.min(1, art.label.s * 0.55) }]}>
          <SkText x={-font.getTextWidth(art.label.text) / 2} y={7} text={art.label.text} font={font} color={colors.danger} />
        </Group>
      )}
    </Group>
  );
}

export function BinBackView({ art }: { art: BinArt }) {
  return (
    <Group>
      <Path path={art.inside} color="#5E6170" />
      <Path path={art.rimBack} style="stroke" strokeWidth={2.6} color={INK} strokeCap="round" />
    </Group>
  );
}
export function BinFrontView({ art }: { art: BinArt }) {
  return (
    <Group>
      <Path path={art.body} color="#C9CED8" />
      <Path path={art.ribs} style="stroke" strokeWidth={1.2} color="rgba(34,52,143,0.45)" strokeCap="round" />
      <Path path={art.outline} style="stroke" strokeWidth={2.4} color={INK} strokeCap="round" />
      <Path path={art.rimFront} style="stroke" strokeWidth={3.2} color={INK} strokeCap="round" />
    </Group>
  );
}

/** "The bin is here!": a dashed x-ray outline of the bin and a bobbing arrow above it. */
export function BinMarker({ art, clock, font }: { art: BinArt; clock: SharedValue<number>; font: SkFont | null }) {
  const b = art.inside.getBounds();
  const cx = b.x + b.width / 2;
  const top = b.y;
  const bob = useDerivedValue(() => [{ translateY: Math.sin(clock.value * 5) * 5 }]);
  const arrow = svg(
    [
      wobblyLine('mk1', cx, top - 52, cx, top - 12, 0.6),
      wobblyLine('mk2', cx - 9, top - 22, cx, top - 10, 0.4),
      wobblyLine('mk3', cx + 9, top - 22, cx, top - 10, 0.4),
    ].join(' '),
  );
  return (
    <Group>
      <Path path={art.body} style="stroke" strokeWidth={2} color={colors.danger} opacity={0.75}>
        <DashPathEffect intervals={[6, 6]} />
      </Path>
      <Path path={art.inside} style="stroke" strokeWidth={2} color={colors.danger} opacity={0.75}>
        <DashPathEffect intervals={[6, 6]} />
      </Path>
      <Group transform={bob}>
        <Path path={arrow} style="stroke" strokeWidth={3} color={colors.danger} strokeCap="round" />
        {font && <SkText x={cx - font.getTextWidth('bin') / 2} y={top - 58} text="bin" font={font} color={colors.danger} />}
      </Group>
    </Group>
  );
}
