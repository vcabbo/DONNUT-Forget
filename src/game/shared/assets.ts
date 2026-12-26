/** Pictures and fonts that many drawings share: read and unpacked once, then kept. */
import { loadData, SkFont, SkImage, Skia, SkTypeface } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';

const ready = new Map<number, unknown>();
const loading = new Map<number, Promise<unknown>>();

function load<T>(src: number, make: (data: Parameters<typeof Skia.Image.MakeImageFromEncoded>[0]) => T | null): Promise<T | null> {
  let p = loading.get(src) as Promise<T | null> | undefined;
  if (!p) {
    p = loadData(src, make).then(
      (v) => {
        if (v) ready.set(src, v);
        else loading.delete(src);
        return v;
      },
      () => {
        loading.delete(src); // no connection: try again next time
        return null;
      },
    );
    loading.set(src, p);
  }
  return p;
}

function useShared<T>(src: number, make: Parameters<typeof load<T>>[1]): T | null {
  const [value, setValue] = useState<T | null>(() => (ready.get(src) as T) ?? null);
  useEffect(() => {
    let alive = true;
    load(src, make).then((v) => alive && setValue(v));
    return () => {
      alive = false;
    };
  }, [src, make]);
  return value;
}

const toImage = (data: Parameters<typeof Skia.Image.MakeImageFromEncoded>[0]) => Skia.Image.MakeImageFromEncoded(data);
const toTypeface = (data: Parameters<typeof Skia.Image.MakeImageFromEncoded>[0]) => Skia.Typeface.MakeFreeTypeFaceFromData(data);

export const useSharedImage = (src: number) => useShared<SkImage>(src, toImage);
export const preloadImage = (src: number) => load(src, toImage);

const BOLD = require('@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf');
const REGULAR = require('@expo-google-fonts/caveat/400Regular/Caveat_400Regular.ttf');
export function useHandFont(size: number, bold = false): SkFont | null {
  const face = useShared<SkTypeface>(bold ? BOLD : REGULAR, toTypeface);
  return useMemo(() => (face ? Skia.Font(face, size) : null), [face, size]);
}
