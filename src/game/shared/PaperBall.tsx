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

/** Where the ball picture has to be so that the view for this angle shows. */
export function useBallView(angle: SharedValue<number>) {
  // only changes when the view does, so a ball at rest costs nothing
  const view = useDerivedValue(() => ((Math.round((angle.value / (Math.PI * 2)) * VIEWS) % VIEWS) + VIEWS) % VIEWS);
  return useDerivedValue(() => ({
    x: -CELL / 2 - (view.value % COLS) * CELL,
    y: -CELL / 2 - Math.floor(view.value / COLS) * CELL,
    width: CELL * COLS,
    height: CELL * COLS,
  }));
}
export type BallView = ReturnType<typeof useBallView>;

/**
 * A photo-real crumpled ball, in the colour of the list. It tumbles in 3D: the angle
 * picks one of 36 views, so the light always comes from the same side.
 */
export function PaperBall({ image, view, color }: { image: SkImage; view: BallView; color: string }) {
  return (
    <Group clip={rect(-CELL / 2 + 0.3, -CELL / 2 + 0.3, CELL - 0.6, CELL - 0.6)}>
      <Image image={image} rect={view} fit="fill" sampling={SHARP}>
        <BlendColor color={color} mode="modulate" />
      </Image>
    </Group>
  );
}
