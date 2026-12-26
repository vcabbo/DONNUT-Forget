import React, { Suspense } from 'react';
import { View } from 'react-native';
import { skiaReady } from './skiaReady';
import { colors } from './theme';

type Drawn = typeof import('../screens/drawn');

/** The game and the trash: their code (and on the web, the drawing engine) is only loaded when it is needed. */
export const loadDrawn = (): Promise<Drawn> => skiaReady().then(() => import('../screens/drawn'));

export function lazyScreen(name: keyof Drawn, color: string = colors.bg) {
  // the connection may drop while it loads: keep trying instead of showing an error
  const keepTrying = (): Promise<Drawn> => loadDrawn().catch(() => new Promise<void>((r) => setTimeout(r, 2000)).then(keepTrying));
  const Lazy = React.lazy(() => keepTrying().then((d) => ({ default: d[name] })));
  return function LazyScreen() {
    return (
      <Suspense fallback={<View style={{ flex: 1, backgroundColor: color }} />}>
        <Lazy />
      </Suspense>
    );
  };
}
