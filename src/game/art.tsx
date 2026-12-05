/** Skia drawings for the game: the page texture, the can, confetti. */
import {
  drawAsImage,
  Group,
  Line as SkLine,
  Path,
  Rect,
  Skia,
  SkFont,
  SkImage,
  SkPath,
  Text as SkText,
  vec,
} from '@shopify/react-native-skia';
import React from 'react';
import { strikeStrokes, wobblyLine, smoothPath } from '../lib/handdrawn';
import { range, seeded } from '../lib/random';
import { colors } from '../lib/theme';
import { ShoppingList } from '../lib/types';

export const TEX_SCALE = 2;

export const svgPath = (d: string): SkPath => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

/** The list page exactly as it looked, drawn for use as a texture (2x). */
export function PageArt({
  list,
  pw,
  ph,
  titleFont,
  itemFont,
}: {
  list: ShoppingList;
  pw: number;
  ph: number;
  titleFont: SkFont;
  itemFont: SkFont;
}) {
  const gap = 30;
  const top = 66;
  const marginX = 34;
  const lines = Math.floor((ph - top) / gap) + 1;
  const items = list.items.slice(0, Math.max(0, lines - 1));
  return (
    <Group transform={[{ scale: TEX_SCALE }]}>
      <Rect x={0} y={0} width={pw} height={ph} color={list.color} />
      {Array.from({ length: lines }, (_, i) => (
        <SkLine key={i} p1={vec(0, top + i * gap)} p2={vec(pw, top + i * gap)} color={colors.rule} strokeWidth={1} />
      ))}
      <SkLine p1={vec(marginX, 0)} p2={vec(marginX, ph)} color={colors.margin} strokeWidth={1} />
      <SkLine p1={vec(marginX + 3, 0)} p2={vec(marginX + 3, ph)} color={colors.margin} strokeWidth={1} />
      <SkText x={marginX + 12} y={top - 16} text={list.name} font={titleFont} color={colors.ink} />
      {items.map((item, i) => {
        const baseline = top + (i + 1) * gap - 7;
        const w = Math.min(pw - marginX - 30, itemFont.getTextWidth(item.text));
        const x = marginX + 12;
        return (
          <Group key={item.id}>
            <SkText x={x} y={baseline} text={item.text} font={itemFont} color={colors.ink} />
            {item.done && (
              <Group transform={[{ translateX: x }, { translateY: baseline - 20 }]}>
                {strikeStrokes(item.id, w, 24).map((s, k) => (
                  <Path key={k} path={svgPath(s.d)} style="stroke" strokeWidth={s.width} strokeCap="round" strokeJoin="round" color={colors.ink} />
                ))}
              </Group>
            )}
          </Group>
        );
      })}
    </Group>
  );
}

/** Paint a list page into an image that any canvas can use. */
export async function renderPage(list: ShoppingList, pw: number, ph: number, titleFont: SkFont, itemFont: SkFont): Promise<SkImage | null> {
  const img = await drawAsImage(<PageArt list={list} pw={pw} ph={ph} titleFont={titleFont} itemFont={itemFont} />, {
    width: pw * TEX_SCALE,
    height: ph * TEX_SCALE,
  });
  return img;
}

/** Trash can doodle. Local coords: x=0 is the centre, y=0 the rim, y=h the floor. */
export function makeBinPaths(topW: number, botW: number, h: number) {
  const tl = -topW / 2;
  const tr = topW / 2;
  const bl = -botW / 2;
  const br = botW / 2;
  const rimRy = 9;
  const body = Skia.PathBuilder.Make().moveTo(tl, 0).lineTo(tr, 0).lineTo(br, h).lineTo(bl, h).close().build();

  const outline = [
    wobblyLine('binL', tl, 0, bl, h, 1),
    wobblyLine('binR', tr, 0, br, h, 1),
    wobblyLine('binB', bl - 2, h, br + 2, h, 0.8),
  ].join(' ');

  // vertical ribs
  const ribs: string[] = [];
  for (let i = 1; i < 6; i++) {
    const f = i / 6;
    ribs.push(wobblyLine('rib' + i, tl + (tr - tl) * f, rimRy + 8, bl + (br - bl) * f, h - 6, 0.7));
  }

  const ellipse = (from: number, to: number, ry: number) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 20; i++) {
      const a = from + ((to - from) * i) / 20;
      pts.push([Math.cos(a) * (topW / 2 + 2), Math.sin(a) * ry]);
    }
    return smoothPath(pts);
  };

  return {
    body,
    outline: svgPath(outline),
    ribs: svgPath(ribs.join(' ')),
    rimBack: svgPath(ellipse(Math.PI, Math.PI * 2, rimRy)),
    rimFront: svgPath(ellipse(0, Math.PI, rimRy)),
    inside: Skia.PathBuilder.Make().addOval(Skia.XYWHRect(tl - 2, -rimRy, topW + 4, rimRy * 2)).build(),
  };
}

/** Confetti: analytic motion (light paper with air drag), so it can run on the UI thread. */
export const CONFETTI_COLORS = ['#EE6FA4', '#F4CF8E', '#6FC3EE', '#9BE3B5', '#B79BFF', '#FFE066'];
export interface Confetto {
  vx: number;
  vy: number;
  spin: number;
  flip: number;
  w: number;
  h: number;
  phase: number;
  color: number;
}
export function makeConfetti(seed: string, n = 90): Confetto[] {
  const rnd = seeded(seed + ':confetti');
  return Array.from({ length: n }, () => {
    const a = -Math.PI / 2 + range(rnd, -0.75, 0.75);
    const sp = range(rnd, 500, 1200);
    return {
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      spin: range(rnd, -9, 9),
      flip: range(rnd, 4, 12),
      w: range(rnd, 6, 11),
      h: range(rnd, 4, 7),
      phase: range(rnd, 0, 6.28),
      color: Math.floor(rnd() * CONFETTI_COLORS.length),
    };
  });
}

export function confettiPaths(conf: Confetto[], t: number, ox: number, oy: number, colorIdx: number): SkPath {
  'worklet';
  const p = Skia.PathBuilder.Make();
  if (t <= 0) return p.build();
  const k = 1.7;
  const g = 950;
  const decay = (1 - Math.exp(-k * t)) / k;
  for (let i = 0; i < conf.length; i++) {
    const c = conf[i];
    if (c.color !== colorIdx) continue;
    const x = ox + c.vx * decay + Math.sin(t * 3 + c.phase) * 14 * t;
    const y = oy + (c.vy + g / k) * decay - (g / k) * t;
    const a = c.spin * t + c.phase;
    const sx = Math.abs(Math.cos(c.flip * t + c.phase)) * c.w * 0.5 + 0.6;
    const sy = c.h * 0.5;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    p.moveTo(x + (-sx * ca - -sy * sa), y + (-sx * sa + -sy * ca));
    p.lineTo(x + (sx * ca - -sy * sa), y + (sx * sa + -sy * ca));
    p.lineTo(x + (sx * ca - sy * sa), y + (sx * sa + sy * ca));
    p.lineTo(x + (-sx * ca - sy * sa), y + (-sx * sa + sy * ca));
    p.close();
  }
  return p.build();
}

/** Hand-drawn wind arrow pointing right (flip with scaleX for left). */
export function windArrow(len: number) {
  return svgPath(
    wobblyLine('windShaft', 0, 0, len, 0, 1.2) +
      ' ' +
      wobblyLine('windHead1', len - 12, -8, len + 1, 0, 0.6) +
      ' ' +
      wobblyLine('windHead2', len - 12, 8, len + 1, 0, 0.6),
  );
}

/** Pencil floor line across the scene. */
export function floorLine(W: number) {
  return svgPath(wobblyLine('floor', -10, 0, W + 10, 0, 1.6));
}
