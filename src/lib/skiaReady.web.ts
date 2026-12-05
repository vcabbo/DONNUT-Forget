/** Web: load CanvasKit (public/canvaskit.wasm) before drawing anything with Skia. */
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

let loading: Promise<void> | null = null;
export const skiaReady = (): Promise<void> => {
  if (!loading) loading = LoadSkiaWeb({ locateFile: () => '/canvaskit.wasm' });
  return loading;
};
