import { FilterMode, Fill, Group, Image, ImageShader, MipmapMode, Path, Rect, SkImage, SkPath, useImage } from '@shopify/react-native-skia';
import React from 'react';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';

/** A picture and where it goes: x, y, width, height. */
export interface Art {
  src: number;
  at: readonly [number, number, number, number];
}
const FLAT = { filter: FilterMode.Linear, mipmap: MipmapMode.None }; // for pictures shown at about their own size
const SHARP = { filter: FilterMode.Linear, mipmap: MipmapMode.Linear };

export function Sprite({ art, opacity = 1 }: { art: Art; opacity?: number }) {
  const image = useImage(art.src);
  if (!image) return null;
  const [x, y, width, height] = art.at;
  return <Image image={image} x={x} y={y} width={width} height={height} fit="fill" opacity={opacity} sampling={SHARP} />;
}

/** The level's rendered scenery; on very wide screens it is mirrored at the edges. */
export function Backdrop({ art, color, view }: { art: Art; color: string; view: { x: number; y: number; width: number; height: number } }) {
  const image = useImage(art.src);
  if (!image) return <Fill color={color} />;
  const [x, y, width, height] = art.at;
  return (
    <Rect {...view}>
      <ImageShader image={image} rect={{ x, y, width, height }} fit="fill" tx="mirror" ty="mirror" sampling={FLAT} />
    </Rect>
  );
}

/** A desk fan with turning blades: 8 views side by side. */
export function FanSprite({ image, cell, clock, flip }: { image: SkImage; cell: { x: number; y: number; w: number; h: number }; clock: SharedValue<number>; flip: boolean }) {
  const x = useDerivedValue(() => cell.x - (Math.floor(clock.value * 34) % 8) * cell.w);
  const mid = cell.x + cell.w / 2;
  return (
    <Group origin={{ x: mid, y: 0 }} transform={[{ scaleX: flip ? -1 : 1 }]}>
      <Group clip={{ x: cell.x, y: cell.y, width: cell.w, height: cell.h }}>
        <Image image={image} x={x} y={cell.y} width={cell.w * 8} height={cell.h} fit="fill" sampling={SHARP} />
      </Group>
    </Group>
  );
}

/** The three aiming dots: white with a dark edge, so they show on any wall. */
export function AimDots({ path }: { path: SharedValue<SkPath> }) {
  return (
    <Group>
      <Path path={path} style="stroke" strokeWidth={2.5} color="#22348F" opacity={0.85} />
      <Path path={path} color="white" />
    </Group>
  );
}
