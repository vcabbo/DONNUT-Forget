import { BlendColor, FilterMode, Group, Image, MipmapMode, rect, SkImage } from '@shopify/react-native-skia';
import React from 'react';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';
import { BALL_R } from './ball';

export const BALL_SHEET = require('../../../assets/game/paper/ball.webp');
const COLS = 6;
const VIEWS = 36; // one full tumble
const FILL = 0.8; // the ball's width in its cell (rendered: radius 1 in a 2.5-wide view)
const CELL = (BALL_R * 1.05 * 2) / FILL;
const SHARP = { filter: FilterMode.Linear, mipmap: MipmapMode.Linear };

/**
 * A photo-real crumpled ball, in the colour of the list. It tumbles in 3D: `angle` (radians)
 * picks one of 36 views, so the light always comes from the same side.
 */
export function PaperBall({ image, angle, color }: { image: SkImage; angle: SharedValue<number>; color: string }) {
  const view = useDerivedValue(() => ((Math.round((angle.value / (Math.PI * 2)) * VIEWS) % VIEWS) + VIEWS) % VIEWS);
  const x = useDerivedValue(() => -CELL / 2 - (view.value % COLS) * CELL);
  const y = useDerivedValue(() => -CELL / 2 - Math.floor(view.value / COLS) * CELL);
  return (
    <Group clip={rect(-CELL / 2 + 0.3, -CELL / 2 + 0.3, CELL - 0.6, CELL - 0.6)}>
      <Image image={image} x={x} y={y} width={CELL * COLS} height={CELL * COLS} fit="fill" sampling={SHARP}>
        <BlendColor color={color} mode="modulate" />
      </Image>
    </Group>
  );
}
