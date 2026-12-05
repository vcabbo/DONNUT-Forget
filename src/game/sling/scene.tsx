/**
 * Drawing the slingshot levels: simple doodled shapes on the notebook page.
 * Everything is drawn in world units inside one scaled group.
 */
import { Circle, DashPathEffect, Group, Path, SkPath, Skia } from '@shopify/react-native-skia';
import React from 'react';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';
import { smoothPath, wobblyLine } from '../../lib/handdrawn';
import { colors } from '../../lib/theme';
import { offset } from '../shared/motion';
import type { Bumper, Fan, Portal, SlingLevel, Wall } from './levels';
import { FLOOR, WORLD_H, WORLD_W } from './physics';

const svg = (d: string): SkPath => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
const INK = colors.ink;

/** Screen ↔ world: the 400 × 720 world fits the bottom of the screen. */
export function fit(W: number, H: number) {
  const k = Math.min(W / WORLD_W, (H - 70) / WORLD_H);
  return { k, ox: (W - WORLD_W * k) / 2, oy: H - WORLD_H * k };
}

// ---------- static pieces
export function Ground() {
  const hatch: string[] = [];
  for (let x = -10; x < WORLD_W + 20; x += 18) hatch.push(wobblyLine('h' + x, x, FLOOR + 4, x - 14, FLOOR + 26, 0.4));
  return (
    <Group>
      <Path path={svg(hatch.join(' '))} style="stroke" strokeWidth={1.2} color={colors.pencil} opacity={0.5} />
      <Path path={svg(wobblyLine('floor', -10, FLOOR, WORLD_W + 10, FLOOR, 1.2))} style="stroke" strokeWidth={3} color={colors.pencil} strokeCap="round" />
    </Group>
  );
}

/** The slingshot: a Y on the floor, rubber bands to the ball while you pull. Returns the parts behind and in front of the ball. */
export function useSlingshot(x: number, y: number, ballX: SharedValue<number>, ballY: SharedValue<number>, pulling: SharedValue<number>) {
  const forkL = { x: x - 14, y: y - 6 };
  const forkR = { x: x + 14, y: y - 6 };
  const body = svg(
    [
      wobblyLine('slg1', x, FLOOR, x, y + 30, 0.6),
      smoothPath([
        [forkL.x, forkL.y],
        [x - 6, y + 22],
        [x, y + 30],
        [x + 6, y + 22],
        [forkR.x, forkR.y],
      ]),
    ].join(' '),
  );
  const back = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (pulling.value > 0) p.moveTo(forkL.x, forkL.y).lineTo(ballX.value, ballY.value);
    return p.build();
  });
  const front = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (pulling.value > 0) p.moveTo(forkR.x, forkR.y).lineTo(ballX.value, ballY.value);
    return p.build();
  });
  return {
    back: (
      <Group>
        <Path path={body} style="stroke" strokeWidth={7} color="#9C6B3E" strokeCap="round" strokeJoin="round" />
        <Path path={body} style="stroke" strokeWidth={2} color={INK} strokeCap="round" opacity={0.6} />
        <Path path={back} style="stroke" strokeWidth={3} color={colors.danger} strokeCap="round" />
      </Group>
    ),
    front: <Path path={front} style="stroke" strokeWidth={3} color={colors.danger} strokeCap="round" />,
  };
}

// ---------- walls, springs, spinners
export function WallView({ w, i, clock }: { w: Wall; i: number; clock: SharedValue<number> }) {
  const spring = (w.bounce ?? 0) > 1;
  const mx = (w.a.x + w.b.x) / 2;
  const my = (w.a.y + w.b.y) / 2;
  const transform = useDerivedValue(() => {
    const o = offset(w.move, clock.value);
    return [{ translateX: mx + o.x }, { translateY: my + o.y }, { rotate: (w.spin ?? 0) * clock.value }];
  });
  // drawn around its middle
  const ax = w.a.x - mx;
  const ay = w.a.y - my;
  const bx = w.b.x - mx;
  const by = w.b.y - my;
  const line = svg(wobblyLine('wall' + i, ax, ay, bx, by, 0.8));
  let extra: React.ReactNode = null;
  if (spring) {
    // a zigzag spring under the board
    const len = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    const nx = uy;
    const ny = -ux;
    const pts: [number, number][] = [];
    for (let k = 0; k <= 8; k++) {
      const f = 0.15 + (0.7 * k) / 8;
      const d = k % 2 ? 12 : 3;
      pts.push([ax + (bx - ax) * f - nx * d, ay + (by - ay) * f - ny * d]);
    }
    extra = <Path path={svg(smoothPath(pts))} style="stroke" strokeWidth={2} color={INK} />;
  }
  const color = spring ? colors.frosting : w.spin ? '#8FB8DE' : '#E8D2A6';
  return (
    <Group transform={transform}>
      {extra}
      <Path path={line} style="stroke" strokeWidth={13} color={INK} strokeCap="round" />
      <Path path={line} style="stroke" strokeWidth={8} color={color} strokeCap="round" />
      {w.spin ? <Circle cx={0} cy={0} r={5} color={INK} /> : null}
    </Group>
  );
}

export function BumperView({ b, clock }: { b: Bumper; clock: SharedValue<number> }) {
  const transform = useDerivedValue(() => {
    const o = offset(b.move, clock.value);
    return [{ translateX: b.c.x + o.x }, { translateY: b.c.y + o.y }];
  });
  return (
    <Group transform={transform}>
      <Circle cx={0} cy={0} r={b.r} color="#FFE066" />
      <Circle cx={0} cy={0} r={b.r * 0.55} color="#F4A261" />
      <Path path={ring(b.r)} style="stroke" strokeWidth={2.4} color={INK} />
      <Circle cx={0} cy={0} r={b.r * 0.55} style="stroke" strokeWidth={1.5} color={INK} />
    </Group>
  );
}

export function FanView({ f, clock }: { f: Fan; clock: SharedValue<number> }) {
  const dir = Math.sign(f.ax) || 1;
  const phase = useDerivedValue(() => -dir * clock.value * 120);
  const box = svg(
    [
      wobblyLine('fz1', f.x, f.y, f.x + f.w, f.y, 0.6),
      wobblyLine('fz2', f.x + f.w, f.y, f.x + f.w, f.y + f.h, 0.6),
      wobblyLine('fz3', f.x + f.w, f.y + f.h, f.x, f.y + f.h, 0.6),
      wobblyLine('fz4', f.x, f.y + f.h, f.x, f.y, 0.6),
    ].join(' '),
  );
  const streaks: string[] = [];
  const heads: string[] = [];
  for (let y = f.y + 30; y < f.y + f.h - 10; y += 60) {
    streaks.push(wobblyLine('fs' + y, f.x + 8, y, f.x + f.w - 8, y, 1.4));
    const hx = dir < 0 ? f.x + 14 : f.x + f.w - 14;
    heads.push(wobblyLine('fh1' + y, hx + dir * -10, y - 7, hx, y, 0.3), wobblyLine('fh2' + y, hx + dir * -10, y + 7, hx, y, 0.3));
  }
  return (
    <Group>
      <Path path={box} color="rgba(143,184,222,0.12)" />
      <Path path={box} style="stroke" strokeWidth={1.6} color={colors.inkSoft} opacity={0.6}>
        <DashPathEffect intervals={[8, 8]} />
      </Path>
      <Path path={svg(streaks.join(' '))} style="stroke" strokeWidth={2} color={colors.inkSoft} opacity={0.5} strokeCap="round">
        <DashPathEffect intervals={[16, 22]} phase={phase} />
      </Path>
      <Path path={svg(heads.join(' '))} style="stroke" strokeWidth={2} color={colors.inkSoft} opacity={0.7} strokeCap="round" />
    </Group>
  );
}

const ring = (r: number) => svg(smoothPath(Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * 6.283) * r, Math.sin((i / 24) * 6.283) * r])));

function PortalRing({ at, r, color, dir, clock }: { at: { x: number; y: number }; r: number; color: string; dir: number; clock: SharedValue<number> }) {
  const transform = useDerivedValue(() => [{ translateX: at.x }, { translateY: at.y }, { rotate: dir * clock.value * 2 }]);
  return (
    <Group transform={transform}>
      <Circle cx={0} cy={0} r={r} color={color} opacity={0.25} />
      <Path path={ring(r)} style="stroke" strokeWidth={4} color={color}>
        <DashPathEffect intervals={[10, 6]} />
      </Path>
      <Path path={ring(r * 0.55)} style="stroke" strokeWidth={2} color={color} />
    </Group>
  );
}

/** Blue = in, orange = out. */
export function PortalView({ p, clock }: { p: Portal; clock: SharedValue<number> }) {
  return (
    <Group>
      <PortalRing at={p.a} r={p.r} color="#3D7DD8" dir={1} clock={clock} />
      <PortalRing at={p.b} r={p.r} color="#F28C28" dir={-1} clock={clock} />
    </Group>
  );
}

// ---------- the bin (side view)
export function makeBinPaths(topW: number, botW: number, h: number) {
  const tl = -topW / 2;
  const tr = topW / 2;
  const bl = -botW / 2;
  const br = botW / 2;
  const rimRy = 7;
  const ellipse = (from: number, to: number) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 20; i++) {
      const a = from + ((to - from) * i) / 20;
      pts.push([Math.cos(a) * (topW / 2 + 2), Math.sin(a) * rimRy]);
    }
    return smoothPath(pts);
  };
  const ribs: string[] = [];
  for (let i = 1; i < 5; i++) {
    const f = i / 5;
    ribs.push(wobblyLine('srib' + i, tl + (tr - tl) * f, rimRy + 6, bl + (br - bl) * f, h - 5, 0.6));
  }
  return {
    inside: Skia.PathBuilder.Make().addOval(Skia.XYWHRect(tl - 2, -rimRy, topW + 4, rimRy * 2)).build(),
    rimBack: svg(ellipse(Math.PI, Math.PI * 2)),
    body: Skia.PathBuilder.Make().moveTo(tl, 0).lineTo(tr, 0).lineTo(br, h).lineTo(bl, h).close().build(),
    ribs: svg(ribs.join(' ')),
    outline: svg([wobblyLine('sbL', tl, 0, bl, h, 0.9), wobblyLine('sbR', tr, 0, br, h, 0.9), wobblyLine('sbB', bl - 2, h, br + 2, h, 0.7)].join(' ')),
    rimFront: svg(ellipse(0, Math.PI)),
  };
}

export function useBinTransform(level: SlingLevel, clock: SharedValue<number>) {
  const bin = level.bin;
  return useDerivedValue(() => {
    const o = offset(bin.move, clock.value);
    return [{ translateX: bin.x + o.x }, { translateY: bin.floorY - bin.h + o.y }];
  });
}
