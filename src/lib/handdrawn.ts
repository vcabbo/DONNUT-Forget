/** Generators for hand-drawn (never perfectly straight) SVG paths. */
import { range, seeded } from './random';

type Pt = [number, number];

/** Smooth path through points (quadratic curves through midpoints). */
export function smoothPath(pts: Pt[]): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const mx = (x + pts[i + 1][0]) / 2;
    const my = (y + pts[i + 1][1]) / 2;
    d += ` Q${x.toFixed(1)} ${y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  return d;
}

export function polyLength(pts: Pt[]) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}

/** One shaky pen stroke from a to b. */
function shakyStroke(rnd: () => number, a: Pt, b: Pt, shake: number): Pt[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = Math.max(3, Math.round(len / 14));
  const nx = -(b[1] - a[1]) / (len || 1);
  const ny = (b[0] - a[0]) / (len || 1);
  // slow bow of the whole stroke + small hand jitter
  const bow = range(rnd, -1, 1) * shake * 1.6;
  const freq = range(rnd, 0.6, 1.8);
  const phase = range(rnd, 0, Math.PI * 2);
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const off =
      Math.sin(t * Math.PI) * bow + Math.sin(t * Math.PI * 2 * freq + phase) * shake * 0.5 + range(rnd, -0.5, 0.5) * shake * 0.6;
    pts.push([a[0] + (b[0] - a[0]) * t + nx * off, a[1] + (b[1] - a[1]) * t + ny * off]);
  }
  return pts;
}

export interface Stroke {
  d: string;
  length: number;
  width: number;
}

/**
 * A hand-made cross-out line for a piece of text w×h.
 * Same seed → same line; different items → always different lines.
 */
export function strikeStrokes(seed: string, w: number, h: number): Stroke[] {
  const rnd = seeded(seed);
  const style = rnd();
  const width = range(rnd, 2.1, 3.3);
  const mid = h * range(rnd, 0.5, 0.62);
  const maxTilt = Math.min(9, w * 0.07);

  const single = (dir: 1 | -1, yOff = 0): Stroke => {
    const over1 = range(rnd, 2, 12);
    const over2 = range(rnd, 2, 16);
    const tilt = range(rnd, -maxTilt, maxTilt);
    let a: Pt = [-over1, mid + yOff - tilt / 2 + range(rnd, -2, 2)];
    let b: Pt = [w + over2, mid + yOff + tilt / 2 + range(rnd, -2, 2)];
    if (dir === -1) [a, b] = [b, a];
    const pts = shakyStroke(rnd, a, b, range(rnd, 0.8, 2.2));
    // sometimes the pen leaves a little hook at the end
    if (rnd() < 0.3) {
      const e = pts[pts.length - 1];
      pts.push([e[0] + dir * range(rnd, 2, 5), e[1] + range(rnd, -6, 6)]);
    }
    return { d: smoothPath(pts), length: polyLength(pts) * 1.05, width };
  };

  if (style < 0.62) return [single(1)];
  if (style < 0.84) return [single(1, -range(rnd, 1.5, 3.5)), single(-1, range(rnd, 1.5, 3.5))];
  if (style < 0.94) {
    // quick back-and-forth scribble
    const pts: Pt[] = [];
    const zig = Math.max(3, Math.round(w / range(rnd, 9, 14)));
    const amp = range(rnd, 3, 6);
    const tilt = range(rnd, -maxTilt / 2, maxTilt / 2);
    for (let i = 0; i <= zig; i++) {
      const t = i / zig;
      pts.push([
        -4 + t * (w + 8) + range(rnd, -2, 2),
        mid + tilt * (t - 0.5) + (i % 2 ? amp : -amp) + range(rnd, -1.5, 1.5),
      ]);
    }
    return [{ d: smoothPath(pts), length: polyLength(pts) * 1.05, width: width * 0.85 }];
  }
  // one long confident diagonal-ish stroke
  const tilt = range(rnd, 0.5, 1) * maxTilt * (rnd() < 0.5 ? -1 : 1) * 1.6;
  const pts = shakyStroke(rnd, [-6, mid - tilt / 2], [w + 10, mid + tilt / 2], 1.2);
  return [{ d: smoothPath(pts), length: polyLength(pts) * 1.05, width: width * 1.1 }];
}

/** Rectangle outline drawn with a pen (corners overshoot a bit). */
export function wobblyRect(seed: string, w: number, h: number, inset = 2): string {
  const rnd = seeded(seed);
  const j = () => range(rnd, -1.6, 1.6);
  const c: Pt[] = [
    [inset + j(), inset + j()],
    [w - inset + j(), inset + j()],
    [w - inset + j(), h - inset + j()],
    [inset + j(), h - inset + j()],
  ];
  let d = '';
  for (let i = 0; i < 4; i++) {
    const a = c[i];
    const b = c[(i + 1) % 4];
    const pts = shakyStroke(rnd, [a[0] - (b[0] - a[0]) * 0.02, a[1] - (b[1] - a[1]) * 0.02], [b[0] + (b[0] - a[0]) * 0.03, b[1] + (b[1] - a[1]) * 0.03], 0.9);
    d += ' ' + smoothPath(pts);
  }
  return d.trim();
}

/** Circle drawn in one go, ending slightly past where it started. */
export function wobblyCircle(seed: string, cx: number, cy: number, r: number): string {
  const rnd = seeded(seed);
  const start = range(rnd, 0, Math.PI * 2);
  const sweep = Math.PI * 2 + range(rnd, 0.25, 0.6);
  const pts: Pt[] = [];
  const n = 26;
  const squash = range(rnd, 0.92, 1.06);
  for (let i = 0; i <= n; i++) {
    const t = start + (sweep * i) / n;
    const rr = r * (1 + range(rnd, -0.04, 0.04) + (i / n) * range(rnd, -0.05, 0.08));
    pts.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * squash]);
  }
  return smoothPath(pts);
}

/** Underline / single line with a little hand shake. */
export function wobblyLine(seed: string, x1: number, y1: number, x2: number, y2: number, shake = 1.2): string {
  const rnd = seeded(seed);
  return smoothPath(shakyStroke(rnd, [x1, y1], [x2, y2], shake));
}
