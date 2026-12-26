/**
 * The 3D room. The scenery is rendered once in 3D (scripts/render3d) with the same camera as the
 * game, so one picture fits every screen. Things that move, and things the ball can go behind,
 * are separate pictures that are placed by the physics.
 */
import { BlurMask, DashPathEffect, Group, Oval, Path, SkFont, SkPath, Skia, Text as SkText } from '@shopify/react-native-skia';
import React from 'react';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';
import { wobblyLine } from '../../lib/handdrawn';
import { colors } from '../../lib/theme';
import { useSharedImage } from '../shared/assets';
import { FAN_STAND, ROOM_ART } from '../shared/gameArt';
import { Art, FanSprite, Sprite } from '../shared/Sprite';
import { Still, WindLines } from '../shared/Still';
import type { Box, Fan, LevelDef } from './levels';
import { BALL_CM, binPos, boxPos, Cam, CAM_Y, Motion, offset, project, V3 } from './physics';

type Pt = [number, number];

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

// ---------- the rendered pictures
/** Rooms 6–10 come back after level 10: they keep their pictures. */
const artOf = (level: LevelDef) => ROOM_ART[level.n <= 10 ? level.n - 1 : 5 + ((level.n - 1) % 5)];

/** Pictures are stored for a camera with F = 1 looking at 0,0: put them on this screen. */
const place = (cam: Cam, art: Art): Art => ({
  src: art.src,
  at: [cam.W / 2 + art.at[0] * cam.F, cam.hor + art.at[1] * cam.F, art.at[2] * cam.F, art.at[3] * cam.F],
});
export const roomArt = (level: LevelDef, cam: Cam): Art => place(cam, artOf(level).bg);

const FACES: { n: V3; c: [number, number, number][] }[] = [
  { n: { x: 0, y: 0, z: -1 }, c: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]] }, // front
  { n: { x: 0, y: 1, z: 0 }, c: [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]] }, // top
  { n: { x: 0, y: -1, z: 0 }, c: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] }, // bottom
  { n: { x: -1, y: 0, z: 0 }, c: [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]] }, // left
  { n: { x: 1, y: 0, z: 0 }, c: [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]] }, // right
];

function worldNormal(b: Box, n: V3): V3 {
  const cos = Math.cos(b.tilt ?? 0);
  const sin = Math.sin(b.tilt ?? 0);
  return { x: cos * n.x - sin * n.y, y: sin * n.x + cos * n.y, z: n.z };
}
const camSees = (n: V3, p: V3) => n.x * -p.x + n.y * (CAM_Y - p.y) + n.z * -p.z > 0;

// ---------- the bin's outline (for the marker)
export interface BinOutline {
  inside: SkPath;
  body: SkPath;
}
export function binOutline(level: LevelDef, cam: Cam): BinOutline {
  const { x, z, baseY, r, h } = level.bin;
  const N = 32;
  const ring = (y: number, rr: number, from: number, to: number) =>
    Array.from({ length: N + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / N;
      return P(cam, x + Math.cos(a) * rr, y, z + Math.sin(a) * rr);
    });
  // angles: π (left) → 3π/2 (closest to you) → 2π (right) is the front half
  const topFront = ring(baseY + h, r + 1.5, Math.PI, Math.PI * 2);
  const botFront = ring(baseY, r * 0.82, Math.PI, Math.PI * 2);
  return { inside: poly(ring(baseY + h, r + 1.5, 0, Math.PI * 2)), body: poly([...topFront, ...botFront.slice().reverse()]) };
}

// ---------- depth sorting: which things is the ball in front of?
export type Layer = { kind: 'box'; key: number; box: Box; art: Art } | { kind: 'binBack'; key: number; art: Art } | { kind: 'binFront'; key: number; art: Art };

export function buildLayers(level: LevelDef, cam: Cam): Layer[] {
  const art = artOf(level);
  const layers: Layer[] = [
    ...level.boxes.map((b) => ({ kind: 'box' as const, key: b.c.z + b.half.z, box: b, art: place(cam, art.boxes[b.id]) })),
    { kind: 'binBack', key: level.bin.z + level.bin.r * 0.5, art: place(cam, art.binBack) },
    { kind: 'binFront', key: level.bin.z - level.bin.r * 0.5, art: place(cam, art.binFront) },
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

/** Does anything in this level move by itself? If not, the screen can rest while you aim. */
export const isAlive = (level: LevelDef) => level.fans.length > 0 || !!level.binHidden || !!level.bin.move || level.boxes.some((b) => !!b.move);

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

/** Soft shadow on the ground under something round. */
function GroundShadow({ cam, x, y, z, r, depth = r, opacity }: { cam: Cam; x: number; y: number; z: number; r: number; depth?: number; opacity: number }) {
  const c = project(cam, x, y, z);
  const w = r * 2 * c.s;
  const h = Math.max(3, ((cam.F * (CAM_Y - y)) / (z - depth) - (cam.F * (CAM_Y - y)) / (z + depth)));
  const soft = 4.5 * c.s;
  const air = soft * 3;
  return (
    <Still sharp={1.5} area={{ x: c.x - w / 2 - air, y: c.y - h / 2 - air, width: w + 2 * air, height: h + 2 * air }}>
      <Oval x={c.x - w / 2} y={c.y - h / 2} width={w} height={h} color="#1C1208" opacity={opacity}>
        <BlurMask blur={soft} style="normal" />
      </Oval>
    </Still>
  );
}

export function BinBackView({ art, level, cam }: { art: Art; level: LevelDef; cam: Cam }) {
  const { x, z, baseY, r } = level.bin;
  return (
    <Group>
      <GroundShadow cam={cam} x={x + 7} y={baseY} z={z} r={r * 1.18} opacity={0.42} />
      <GroundShadow cam={cam} x={x} y={baseY} z={z} r={r * 0.88} opacity={0.5} />
      <BinPicture art={art} level={level} cam={cam} />
    </Group>
  );
}
/** One half of the bin; in the remixes the bin is a bit narrower. */
export function BinPicture({ art, level, cam }: { art: Art; level: LevelDef; cam: Cam }) {
  const cx = project(cam, level.bin.x, 0, level.bin.z).x;
  return (
    <Group origin={{ x: cx, y: 0 }} transform={[{ scaleX: level.bin.r / artOf(level).binR }]}>
      <Sprite art={art} />
    </Group>
  );
}

export function BoxView({ art, box, cam }: { art: Art; box: Box; cam: Cam }) {
  return (
    <Group>
      {box.kind === 'board' && <GroundShadow cam={cam} x={box.c.x} y={0} z={box.c.z} r={box.half.x * 1.05} depth={box.half.z} opacity={0.5} />}
      <Sprite art={art} />
    </Group>
  );
}
/** Cables end at the ceiling, wherever the thing on them is. */
export const ceilingClip = (box: Box, level: LevelDef, cam: Cam) => ({ x: -cam.W, y: project(cam, 0, level.room.wallH, box.c.z).y, width: cam.W * 3, height: cam.H * 3 });

const ROOM_WIND = { dash: 34, gap: 52, thick: 2.4, soft: 1 };
export function FanView({ fan, level, cam, clock }: { fan: Fan; level: LevelDef; cam: Cam; clock: SharedValue<number> }) {
  const image = useSharedImage(FAN_STAND);
  const { half } = level.room;
  const dir = Math.sign(fan.ax);
  const x = (fan.side === 'left' ? -1 : 1) * (half - 16);
  const z = fan.z2 - 30; // near the back, so it stays on screen
  const c = project(cam, x, 49, z); // the middle of the picture (62 × 105 cm)
  const lines: { x1: number; x2: number; y: number }[] = [];
  [0.25, 0.5, 0.75].forEach((u, i) => {
    const zz = fan.z1 + (fan.z2 - fan.z1) * u;
    for (const yy of [60 + i * 25, 130 + i * 15]) {
      const [x1, y] = P(cam, -half + 30, yy, zz);
      lines.push({ x1, x2: P(cam, half - 30, yy, zz)[0], y });
    }
  });
  const shift = useDerivedValue(() => dir * clock.value * 190);
  return (
    <Group>
      <GroundShadow cam={cam} x={x} y={0} z={z} r={21} opacity={0.45} />
      {image && (
        <FanSprite image={image} clock={clock} flip={fan.side === 'right'} cell={{ x: c.x - 31 * c.s, y: c.y - 52.5 * c.s, w: 62 * c.s, h: 105 * c.s }} />
      )}
      <WindLines lines={lines} wind={ROOM_WIND} shift={shift} opacity={0.6} />
    </Group>
  );
}

/** "The bin is here!": a dashed x-ray outline of the bin and a bobbing arrow above it. */
export function BinMarker({ art, clock, font }: { art: BinOutline; clock: SharedValue<number>; font: SkFont | null }) {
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
  const body = art.body.getBounds();
  return (
    <Group>
      <Still area={{ x: b.x - 6, y: top - 6, width: b.width + 12, height: body.y + body.height - top + 12 }}>
        <Group>
          <Path path={art.body} style="stroke" strokeWidth={4} color="white" opacity={0.45} />
          <Path path={art.inside} style="stroke" strokeWidth={4} color="white" opacity={0.45} />
          <Path path={art.body} style="stroke" strokeWidth={2} color={colors.danger} opacity={0.9}>
            <DashPathEffect intervals={[6, 6]} />
          </Path>
          <Path path={art.inside} style="stroke" strokeWidth={2} color={colors.danger} opacity={0.9}>
            <DashPathEffect intervals={[6, 6]} />
          </Path>
        </Group>
      </Still>
      <Group transform={bob}>
        <Still key={font ? 'word' : 'arrow'} area={{ x: cx - 30, y: top - 92, width: 60, height: 90 }}>
          <Group>
            <Path path={arrow} style="stroke" strokeWidth={7} color="white" opacity={0.7} strokeCap="round" />
            <Path path={arrow} style="stroke" strokeWidth={3} color={colors.danger} strokeCap="round" />
            {font && <SkText x={cx - font.getTextWidth('bin') / 2} y={top - 58} text="bin" font={font} color={colors.danger} />}
          </Group>
        </Still>
      </Group>
    </Group>
  );
}
