/** Things that slide back and forth (bins, shelves, platforms…). */
export interface Motion {
  axis: 'x' | 'y' | 'z';
  amp: number;
  period: number; // seconds for a full back-and-forth
  phase?: number;
}

export interface Vec {
  x: number;
  y: number;
  z: number;
}

/** How far a moving thing is from its home position at time t. */
export function offset(m: Motion | undefined, t: number): Vec {
  'worklet';
  if (!m) return { x: 0, y: 0, z: 0 };
  const d = m.amp * Math.sin((2 * Math.PI * t) / m.period + (m.phase ?? 0));
  return { x: m.axis === 'x' ? d : 0, y: m.axis === 'y' ? d : 0, z: m.axis === 'z' ? d : 0 };
}

/** Its speed at time t (so the ball bounces off it properly). */
export function velocityOf(m: Motion | undefined, t: number): Vec {
  if (!m) return { x: 0, y: 0, z: 0 };
  const w = (2 * Math.PI) / m.period;
  const v = m.amp * w * Math.cos(w * t + (m.phase ?? 0));
  return { x: m.axis === 'x' ? v : 0, y: m.axis === 'y' ? v : 0, z: m.axis === 'z' ? v : 0 };
}
