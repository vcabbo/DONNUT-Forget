/**
 * The slingshot levels: a sunny wall and a wooden table, rendered once in 3D (scripts/render3d).
 * Everything is placed in world units inside one scaled group. Fixed things are part of the
 * scenery; moving things are separate pictures, each with its own soft shadow on the wall.
 */
import { BlurMask, Circle, DashPathEffect, Group, Path, RadialGradient, Rect, SkPath, Skia, vec } from '@shopify/react-native-skia';
import React from 'react';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';
import { smoothPath, wobblyLine } from '../../lib/handdrawn';
import { useSharedImage } from '../shared/assets';
import { FAN_WALL, SLING_ART } from '../shared/gameArt';
import { offset } from '../shared/motion';
import { Art, FanSprite, Sprite } from '../shared/Sprite';
import { Still, WindLines } from '../shared/Still';
import type { Bumper, Fan, Portal, SlingLevel, Wall } from './levels';
import { FLOOR, WORLD_H, WORLD_W } from './physics';

const svg = (d: string): SkPath => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

/** Levels 6–10 come back after level 10: they keep their pictures. */
export const slingArt = (level: SlingLevel) => SLING_ART[level.n <= 10 ? level.n - 1 : 5 + ((level.n - 1) % 5)];

/** Screen ↔ world: the 400 × 720 world fits the bottom of the screen. */
export function fit(W: number, H: number) {
  const k = Math.min(W / WORLD_W, (H - 70) / WORLD_H);
  return { k, ox: (W - WORLD_W * k) / 2, oy: H - WORLD_H * k };
}

/** Does anything in this level move by itself? If not, the screen can rest while you aim. */
export const isAlive = (level: SlingLevel) =>
  level.fans.length > 0 || level.portals.length > 0 || !!level.bin.move || level.walls.some((w) => !!w.move || !!w.spin) || level.bumpers.some((b) => !!b.move);

/** Where the sun throws the shadow of something that hangs in front of the wall. */
export const SUN = { x: 36, y: 49 };

/** The rubber bands, only while you pull. Returns the parts behind and in front of the ball. */
export function useSlingshot(x: number, y: number, ballX: SharedValue<number>, ballY: SharedValue<number>, pulling: SharedValue<number>) {
  // (written out twice: a derived value only follows the shared values it uses directly)
  const back = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (pulling.value > 0) p.moveTo(x - 14.6, y - 5).lineTo(ballX.value - 5, ballY.value + 2);
    return p.build();
  });
  const front = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (pulling.value > 0) p.moveTo(x + 14.6, y - 5).lineTo(ballX.value + 5, ballY.value + 2);
    return p.build();
  });
  const rubber = (path: SharedValue<SkPath>) => (
    <Group>
      <Path path={path} style="stroke" strokeWidth={5} color="#6E1A18" strokeCap="round" />
      <Path path={path} style="stroke" strokeWidth={3.2} color="#C23A33" strokeCap="round" />
      <Path path={path} style="stroke" strokeWidth={0.9} color="#F0958C" strokeCap="round" />
    </Group>
  );
  return { back: rubber(back), front: rubber(front) };
}

// ---------- moving shelves, spinners and bumpers
/** The soft shadow of a moving thing, already blurred, shifted by the sun. */
function Shadow({ art }: { art?: Art }) {
  return art ? <Sprite art={art} opacity={0.4} /> : null;
}

export function WallView({ w, i, level, clock }: { w: Wall; i: number; level: SlingLevel; clock: SharedValue<number> }) {
  const mx = (w.a.x + w.b.x) / 2;
  const my = (w.a.y + w.b.y) / 2;
  const slide = useDerivedValue(() => {
    const o = offset(w.move, clock.value);
    return [{ translateX: o.x }, { translateY: o.y }];
  });
  const turn = useDerivedValue(() => [{ rotate: (w.spin ?? 0) * clock.value }]);
  const art = slingArt(level);
  const picture = art.sprites['wall' + i];
  if (!picture) return null; // a fixed wall: part of the scenery
  const [x, y, width] = picture.at;
  return (
    <Group transform={slide}>
      <Group origin={{ x: mx + SUN.x, y: my + SUN.y }} transform={turn}>
        <Shadow art={art.shadows['wall' + i]} />
      </Group>
      {w.move && (
        // more cable, for tall screens
        <Group clip={{ x: x - 5, y: y - 100, width: width + 10, height: 100.5 }}>
          <Group transform={[{ translateY: -100 }]}>
            <Sprite art={picture} />
          </Group>
        </Group>
      )}
      <Group origin={{ x: mx, y: my }} transform={turn}>
        <Sprite art={picture} />
      </Group>
    </Group>
  );
}

export function BumperView({ b, i, level, clock }: { b: Bumper; i: number; level: SlingLevel; clock: SharedValue<number> }) {
  const transform = useDerivedValue(() => {
    const o = offset(b.move, clock.value);
    return [{ translateX: o.x }, { translateY: o.y }];
  });
  const art = slingArt(level);
  const picture = art.sprites['bumper' + i];
  if (!picture) return null; // a fixed bumper: part of the scenery
  return (
    <Group transform={transform}>
      <Shadow art={art.shadows['bumper' + i]} />
      <Sprite art={picture} />
    </Group>
  );
}

const WIND = { dash: 26, gap: 34, thick: 3, soft: 0.8 };
export function FanView({ f, clock }: { f: Fan; clock: SharedValue<number> }) {
  const image = useSharedImage(FAN_WALL);
  const dir = Math.sign(f.ax) || 1;
  const shift = useDerivedValue(() => dir * clock.value * 150);
  const lines: { x1: number; x2: number; y: number }[] = [];
  const heads: string[] = [];
  for (let y = f.y + 30; y < f.y + f.h - 10; y += 60) {
    lines.push({ x1: f.x + 8, x2: f.x + f.w - 8, y });
    const hx = dir < 0 ? f.x + 12 : f.x + f.w - 12;
    heads.push(wobblyLine('fh1' + y, hx + dir * -9, y - 7, hx, y, 0.3), wobblyLine('fh2' + y, hx + dir * -9, y + 7, hx, y, 0.3));
  }
  // the fan hangs where the wind comes from
  const fx = dir < 0 ? f.x + f.w + 14 : f.x - 14;
  const fy = f.y + 62;
  return (
    <Group>
      <Still area={{ x: f.x - 74, y: f.y - 30, width: f.w + 148, height: f.h + 46 }}>
        <Group>
          <Rect x={f.x + 8} y={f.y} width={f.w - 16} height={f.h - 14} color="white" opacity={0.16}>
            <BlurMask blur={9} style="normal" />
          </Rect>
          <Path path={svg(heads.join(' '))} style="stroke" strokeWidth={3} color="white" opacity={0.95} strokeCap="round" />
          <Circle cx={fx + SUN.x * 0.6} cy={fy + SUN.y * 0.6} r={25} color="#1C1208" opacity={0.28}>
            <BlurMask blur={5} style="normal" />
          </Circle>
        </Group>
      </Still>
      <WindLines lines={lines} wind={WIND} shift={shift} opacity={0.85} />
      {image && <FanSprite image={image} clock={clock} flip={dir < 0} cell={{ x: fx - 33, y: fy - 33, w: 66, h: 66 }} />}
    </Group>
  );
}

const ring = (r: number) => svg(smoothPath(Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * 6.283) * r, Math.sin((i / 24) * 6.283) * r])));

/** The rings themselves are part of the scenery; this is the light swirling inside. */
function PortalSwirl({ at, r, color, dir, clock }: { at: { x: number; y: number }; r: number; color: string; dir: number; clock: SharedValue<number> }) {
  const transform = useDerivedValue(() => [{ translateX: at.x }, { translateY: at.y }, { rotate: dir * clock.value * 2.4 }]);
  return (
    <Group transform={transform}>
      <Still sharp={3} area={{ x: -r - 2, y: -r - 2, width: 2 * r + 4, height: 2 * r + 4 }}>
        <Group>
          <Circle cx={0} cy={0} r={r - 1}>
            <RadialGradient c={vec(0, 0)} r={r} colors={['rgba(255,255,255,0.75)', color + 'AA', color + '66']} />
          </Circle>
          <Path path={ring(r * 0.68)} style="stroke" strokeWidth={3} color="white" opacity={0.75} strokeCap="round">
            <DashPathEffect intervals={[r * 0.9, r * 0.52]} />
            <BlurMask blur={1.2} style="normal" />
          </Path>
          <Path path={ring(r * 0.36)} style="stroke" strokeWidth={2.4} color="white" opacity={0.8} strokeCap="round">
            <DashPathEffect intervals={[r * 0.5, r * 0.25]} />
            <BlurMask blur={1} style="normal" />
          </Path>
        </Group>
      </Still>
    </Group>
  );
}

/** Blue = in, orange = out. */
export function PortalView({ p, clock }: { p: Portal; clock: SharedValue<number> }) {
  return (
    <Group>
      <PortalSwirl at={p.a} r={p.r} color="#2E7BFF" dir={1} clock={clock} />
      <PortalSwirl at={p.b} r={p.r} color="#FF8A1E" dir={-1} clock={clock} />
    </Group>
  );
}

// ---------- the bin
/** One half of the bin; in the remixes the bin is a bit narrower. */
export function BinHalf({ level, side }: { level: SlingLevel; side: 'binBack' | 'binFront' }) {
  const art = slingArt(level);
  const { x, topW } = level.bin;
  return (
    <Group origin={{ x, y: 0 }} transform={[{ scaleX: topW / art.binW }]}>
      {side === 'binBack' && (
        // the shadow falls on the wall, not on the table
        <Group clip={{ x: -400, y: -400, width: 1200, height: (level.bin.floorY === FLOOR ? FLOOR - 5 : FLOOR + 400) + 400 }}>
          <Shadow art={art.shadows.binFront} />
        </Group>
      )}
      {side === 'binBack' && level.bin.floorY === FLOOR && (
        <Still area={{ x: x - level.bin.botW / 2 - 15, y: FLOOR - 15, width: level.bin.botW + 38, height: 31 }}>
          <Rect x={x - level.bin.botW / 2 - 3} y={FLOOR - 3} width={level.bin.botW + 14} height={7} color="#1C1208" opacity={0.45}>
            <BlurMask blur={3} style="normal" />
          </Rect>
        </Still>
      )}
      <Sprite art={art.sprites[side]} />
    </Group>
  );
}

export function useBinTransform(level: SlingLevel, clock: SharedValue<number>) {
  const bin = level.bin;
  return useDerivedValue(() => {
    const o = offset(bin.move, clock.value);
    return [{ translateX: o.x }, { translateY: o.y }];
  });
}
