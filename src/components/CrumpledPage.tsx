import { Canvas, Group, SkImage, useFont, vec } from '@shopify/react-native-skia';
import React, { useEffect, useMemo, useState } from 'react';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { Platform, View } from 'react-native';
import { renderPage, TEX_SCALE } from '../game/shared/art';
import { makeMesh, openedFrame } from '../game/shared/crumple';
import { MeshView } from '../game/shared/MeshView';
import { BALL_R } from '../game/shared/ball';
import { ShoppingList } from '../lib/types';

// web: these pages don't move, so give the browser its graphics context back after drawing (it only has ~16)
const stillPicture = Platform.OS === 'web' ? { __destroyWebGLContextAfterRender: true } : {};

const PW = 320;
const PH = Math.round(PW * 1.3);

/** A list page that was crumpled into a ball and opened again: creases everywhere. */
export function CrumpledPage({ list, width }: { list: ShoppingList; width: number }) {
  const titleFont = useFont(require('@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'), 32);
  const itemFont = useFont(require('@expo-google-fonts/caveat/400Regular/Caveat_400Regular.ttf'), 25);
  const [tex, setTex] = useState<SkImage | null>(null);
  const mesh = useMemo(() => makeMesh(list.id, PW, PH, BALL_R * 1.12, TEX_SCALE), [list.id]);
  const textures = useMemo(() => mesh.texX.map((x, i) => vec(x, mesh.texY[i])), [mesh]);

  useEffect(() => {
    if (!titleFont || !itemFont) return;
    let alive = true;
    renderPage(list, PW, PH, titleFont, itemFont).then((img) => alive && setTex(img));
    return () => {
      alive = false;
    };
  }, [titleFont, itemFont, list]);

  // Skia (web) only paints textured meshes once a value animates, so give it a tiny nudge
  const nudge = useSharedValue(0);
  useEffect(() => {
    if (tex) nudge.value = withTiming(1, { duration: 60 });
  }, [tex, nudge]);
  // built on the UI thread like the game's mesh (that is what Skia web paints reliably)
  const frame = useDerivedValue(() => openedFrame(mesh, nudge.value), [mesh]);
  const verts = useDerivedValue(() => frame.value.vertices);
  const cols = useDerivedValue(() => frame.value.colors);

  const scale = width / PW;
  const height = PH * scale;
  return (
    <View style={{ width, height }}>
      <Canvas style={{ width, height }} {...stillPicture}>
        {tex && (
          <Group transform={[{ scale }, { translateX: PW / 2 }, { translateY: PH / 2 }]}>
            <MeshView vertices={verts} colors={cols} textures={textures} image={tex} />
          </Group>
        )}
      </Canvas>
    </View>
  );
}
