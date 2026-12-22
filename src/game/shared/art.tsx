/** Skia drawings for the game: the page texture, the can, confetti. */
import {
  drawAsImage,
  drawAsPicture,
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
import { Platform } from 'react-native';
import { strikeStrokes } from '../../lib/handdrawn';
import { range, seeded } from '../../lib/random';
import { colors } from '../../lib/theme';
import { ShoppingList } from '../../lib/types';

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
  const page = <PageArt list={list} pw={pw} ph={ph} titleFont={titleFont} itemFont={itemFont} />;
  const width = pw * TEX_SCALE;
  const height = ph * TEX_SCALE;
  if (Platform.OS !== 'web') return drawAsImage(page, { width, height });
  // web: browsers allow only ~16 graphics contexts and drawAsImage takes one each time, so paint without one
  const picture = await drawAsPicture(page);
  const surface = Skia.Surface.Make(width, height);
  if (!surface) return null;
  surface.getCanvas().drawPicture(picture);
  surface.flush();
  return surface.makeImageSnapshot();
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
