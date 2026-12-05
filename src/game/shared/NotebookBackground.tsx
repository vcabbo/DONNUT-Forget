import { Group, Line as SkLine, Rect, vec } from '@shopify/react-native-skia';
import React from 'react';
import { colors } from '../../lib/theme';

/** A white notebook page with blue lines: every arena is drawn on one. */
export function NotebookBackground({ W, H }: { W: number; H: number }) {
  return (
    <Group>
      <Rect x={0} y={0} width={W} height={H} color={colors.paperWhite} />
      {Array.from({ length: Math.ceil(H / 34) }, (_, i) => (
        <SkLine key={i} p1={vec(0, 20 + i * 34)} p2={vec(W, 20 + i * 34)} color="rgba(120,170,200,0.22)" strokeWidth={1} />
      ))}
    </Group>
  );
}
