/**
 * Things that never change shape are drawn once and then reused as a picture. Blurring and
 * dashing lines again for every frame is what makes a phone slow; showing a picture is almost free.
 */
import { drawAsPicture, FilterMode, Group, Image, ImageShader, MipmapMode, Rect, SkImage, Skia } from '@shopify/react-native-skia';
import React, { useEffect, useMemo, useState } from 'react';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}
const SMOOTH = { filter: FilterMode.Linear, mipmap: MipmapMode.None };

async function bake(element: React.ReactElement, area: Area, sharp: number): Promise<SkImage | null> {
  const picture = await drawAsPicture(element);
  const surface = Skia.Surface.Make(Math.max(1, Math.ceil(area.width * sharp)), Math.max(1, Math.ceil(area.height * sharp)));
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.scale(sharp, sharp);
  canvas.translate(-area.x, -area.y);
  canvas.drawPicture(picture);
  surface.flush();
  return surface.makeImageSnapshot();
}

/** Draws its children once. They must not move or load anything; `area` is the room they take. */
export const Still = React.memo(function Still({ area, sharp = 2, children }: { area: Area; sharp?: number; children: React.ReactElement }) {
  const [image, setImage] = useState<SkImage | null>(null);
  useEffect(() => {
    let alive = true;
    bake(children, area, sharp).then((i) => alive && setImage(i));
    return () => {
      alive = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!image) return null;
  return <Image image={image} x={area.x} y={area.y} width={Math.ceil(area.width * sharp) / sharp} height={Math.ceil(area.height * sharp) / sharp} fit="fill" sampling={SMOOTH} />;
});

// ---------- a soft round shadow that can change size
const R = 40;
const SOFT = 14; // how far the blur reaches beyond the edge
let round: SkImage | null = null;
function softRound(): SkImage {
  if (round) return round;
  const size = (R + SOFT) * 2;
  const surface = Skia.Surface.Make(size, size)!;
  const paint = Skia.Paint();
  paint.setColor(Skia.Color('#1C1208'));
  paint.setMaskFilter(Skia.MaskFilter.MakeBlur(0, SOFT / 2.4, true));
  surface.getCanvas().drawCircle(size / 2, size / 2, R, paint);
  surface.flush();
  return (round = surface.makeImageSnapshot());
}
/** Room for the soft part around a shadow of this size. */
export const softRect = (x: number, y: number, width: number, height: number): Area => {
  const [mx, my] = [(width * SOFT) / (2 * R), (height * SOFT) / (2 * R)];
  return { x: x - mx, y: y - my, width: width + 2 * mx, height: height + 2 * my };
};
/** `rect` comes from softRect. */
export function SoftShadow({ rect, opacity }: { rect: SharedValue<Area>; opacity: SharedValue<number> }) {
  const image = useMemo(() => softRound(), []);
  return <Image image={image} rect={rect} fit="fill" opacity={opacity} sampling={SMOOTH} />;
}

// ---------- wind
export interface Wind {
  dash: number;
  gap: number;
  thick: number;
  soft: number;
}
const TALL = 14; // height of a strip
const SHARP = 3;
const strips = new Map<string, SkImage>();
/** Two dashes, each a bit crooked, that repeat without a seam. */
function strip({ dash, gap, thick, soft }: Wind): SkImage {
  const key = [dash, gap, thick, soft].join();
  const had = strips.get(key);
  if (had) return had;
  const step = dash + gap;
  const surface = Skia.Surface.Make(step * 2 * SHARP, TALL * SHARP)!;
  const canvas = surface.getCanvas();
  canvas.scale(SHARP, SHARP);
  const paint = Skia.Paint();
  paint.setColor(Skia.Color('white'));
  paint.setStyle(1); // stroke
  paint.setStrokeWidth(thick);
  paint.setStrokeCap(1); // round
  if (soft) paint.setMaskFilter(Skia.MaskFilter.MakeBlur(0, soft, true));
  [[0.6, -0.5], [-0.4, 0.7]].forEach(([a, b], i) => {
    const x = i * step + gap / 2;
    const m = TALL / 2;
    canvas.drawPath(Skia.Path.MakeFromSVGString(`M${x} ${m + a} Q${x + dash / 2} ${m + b * 2} ${x + dash} ${m + a * 0.4}`)!, paint);
  });
  surface.flush();
  const image = surface.makeImageSnapshot();
  strips.set(key, image);
  return image;
}

/** Streaks blowing from x1 to x2 at each height; `shift` is how far they have moved. */
export function WindLines({ lines, wind, shift, opacity }: { lines: { x1: number; x2: number; y: number }[]; wind: Wind; shift: SharedValue<number>; opacity: number }) {
  const image = useMemo(() => strip(wind), []); // eslint-disable-line react-hooks/exhaustive-deps
  const span = (wind.dash + wind.gap) * 2;
  return (
    <Group opacity={opacity}>
      {lines.map((l) => (
        <WindLine key={`${l.y}:${l.x1}`} {...l} image={image} span={span} shift={shift} />
      ))}
    </Group>
  );
}
function WindLine({ x1, x2, y, image, span, shift }: { x1: number; x2: number; y: number; image: SkImage; span: number; shift: SharedValue<number> }) {
  // a long row of dashes behind a window: only the row slides
  const transform = useDerivedValue(() => [{ translateX: x1 - span + (((shift.value % span) + span) % span) }, { translateY: y - TALL / 2 }]);
  return (
    <Group clip={{ x: x1, y: y - TALL / 2, width: x2 - x1, height: TALL }}>
      <Group transform={transform}>
        <Rect x={0} y={0} width={x2 - x1 + span} height={TALL}>
          <ImageShader image={image} rect={{ x: 0, y: 0, width: span, height: TALL }} fit="fill" tx="repeat" ty="clamp" sampling={SMOOTH} />
        </Rect>
      </Group>
    </Group>
  );
}
