/** Web: load CanvasKit (public/canvaskit.wasm) before drawing anything with Skia. */

/** The pictures are made for 2 dots per point: drawing 3 only costs time (more than twice the work) and looks the same. */
function capSharpness() {
  const own = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
  const real = () => (own?.get ? (own.get.call(window) as number) : 1);
  if (own?.get) Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => Math.min(2, real()) });
}

let loading: Promise<void> | null = null;
export const skiaReady = (): Promise<void> => {
  if (!loading) {
    capSharpness();
    loading = import('@shopify/react-native-skia/lib/module/web').then((m) => m.LoadSkiaWeb({ locateFile: () => `${process.env.EXPO_BASE_URL ?? ''}/canvaskit.wasm` })).catch((e) => {
      loading = null; // no connection: try again next time
      throw e;
    });
  }
  return loading;
};
