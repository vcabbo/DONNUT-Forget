import { Canvas, Fill, Group, ImageShader, Shader, Skia, SkImage, useFont, useImage } from '@shopify/react-native-skia';
import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { renderPage } from '../game/shared/art';
import { SHEET_AIR, SHEET_H, SHEET_W, sheetFor } from '../game/shared/paper';
import { ShoppingList } from '../lib/types';

// web: these pages don't move, so give the browser its graphics context back after drawing (it only has ~16)
const stillPicture = Platform.OS === 'web' ? { __destroyWebGLContextAfterRender: true } : {};

const PW = SHEET_W / 2; // the page is painted at 2x
const PH = SHEET_H / 2;

// the page × the light and shadow of a real crumpled sheet, with its torn outline and worn-off ink
const CRUMPLED = Skia.RuntimeEffect.Make(`
uniform shader page;
uniform shader sheet;
uniform shader wear;
uniform float4 blank;
half4 main(float2 p) {
  half4 fold = sheet.eval(p);
  // the writing bends a little over the creases
  float2 bend = float2(sheet.eval(p + float2(5.0, 0.0)).g - sheet.eval(p - float2(5.0, 0.0)).g,
                       sheet.eval(p + float2(0.0, 5.0)).g - sheet.eval(p - float2(0.0, 5.0)).g) * 7.0;
  float2 q = clamp(p - ${SHEET_AIR}.0 + bend, float2(1.0), float2(${SHEET_W - 1}.0, ${SHEET_H - 1}.0));
  half3 ink = page.eval(q).rgb;
  half3 paper = mix(ink, half3(blank.rgb), wear.eval(p).a);
  half3 lit = fold.a > 0.001 ? fold.rgb / fold.a : half3(1.0);
  // a soft shadow that follows the torn outline
  float shade = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.4;
    float r = 2.0 + float(i) * 0.9;
    shade += sheet.eval(p - float2(4.0, 8.0) + float2(cos(a), sin(a)) * r).a;
  }
  float under = shade / 12.0 * 0.38 * (1.0 - fold.a);
  return half4(paper * lit * fold.a, fold.a + under);
}`)!;

/** A list page that was crumpled into a ball and opened again: creases, worn ink and little tears. */
export function CrumpledPage({ list, width }: { list: ShoppingList; width: number }) {
  const titleFont = useFont(require('@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'), 32);
  const itemFont = useFont(require('@expo-google-fonts/caveat/400Regular/Caveat_400Regular.ttf'), 25);
  const [page, setPage] = useState<SkImage | null>(null);
  const look = sheetFor(list.id);
  const sheet = useImage(look.sheet);
  const wear = useImage(look.wear);

  useEffect(() => {
    if (!titleFont || !itemFont) return;
    let alive = true;
    renderPage(list, PW, PH, titleFont, itemFont).then((img) => alive && setPage(img));
    return () => {
      alive = false;
    };
  }, [titleFont, itemFont, list]);

  const scale = width / SHEET_W;
  const height = SHEET_H * scale;
  const c = Skia.Color(list.color);
  return (
    <View style={{ width, height }}>
      {page && sheet && wear && (
        <Canvas style={{ width, height }} {...stillPicture}>
          <Group transform={[{ scale: width / (SHEET_W + 2 * SHEET_AIR) }]}>
            <Fill>
              <Shader source={CRUMPLED} uniforms={{ blank: [c[0], c[1], c[2], 1] }}>
                <ImageShader image={page} />
                <ImageShader image={sheet} />
                <ImageShader image={wear} />
              </Shader>
            </Fill>
          </Group>
        </Canvas>
      )}
    </View>
  );
}
