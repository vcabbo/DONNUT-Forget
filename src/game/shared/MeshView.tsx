import { Group, ImageShader, SkImage, SkPoint, Vertices } from '@shopify/react-native-skia';
import React from 'react';
import { SharedValue } from 'react-native-reanimated';

type Pts = SkPoint[] | SharedValue<SkPoint[]>;

/**
 * Paper mesh: the page texture, then the crease shading multiplied on top.
 * (Two layers keep the paper colour true; white shading = no change.)
 */
export function MeshView({ vertices, colors, textures, image }: { vertices: Pts; colors: string[] | SharedValue<string[]>; textures: SkPoint[]; image: SkImage }) {
  return (
    <Group>
      <Vertices vertices={vertices} textures={textures} mode="triangles">
        <ImageShader image={image} />
      </Vertices>
      <Group blendMode="multiply">
        <Vertices vertices={vertices} colors={colors} mode="triangles" />
      </Group>
    </Group>
  );
}
