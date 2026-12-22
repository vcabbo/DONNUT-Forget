/**
 * Real-looking paper: plays back a simulated sheet being crumpled (crumpleData.ts)
 * with the list painted on it. Each moment is recorded once as a picture, so
 * playing it costs almost nothing.
 */
import { BlendMode, FilterMode, MipmapMode, SkImage, SkPicture, SkShader, Skia, TileMode, VertexMode } from '@shopify/react-native-skia';
import { Platform } from 'react-native';
import { CRUMPLE_COLS, CRUMPLE_DATA, CRUMPLE_FRAMES, CRUMPLE_ROWS } from './crumpleData';

/** Photos of crumpled-and-opened sheets: the paper's own light and shadow, and where the ink cracked off. */
export const SHEETS = [
  { sheet: require('../../../assets/game/paper/sheet0.webp'), wear: require('../../../assets/game/paper/wear0.webp') },
  { sheet: require('../../../assets/game/paper/sheet1.webp'), wear: require('../../../assets/game/paper/wear1.webp') },
  { sheet: require('../../../assets/game/paper/sheet2.webp'), wear: require('../../../assets/game/paper/wear2.webp') },
  { sheet: require('../../../assets/game/paper/sheet3.webp'), wear: require('../../../assets/game/paper/wear3.webp') },
];
/** The sheet pictures are a 640 × 832 page with this much air around it. */
export const SHEET_W = 640;
export const SHEET_H = 832;
export const SHEET_AIR = 24;

/** The same list always gets the same creases. */
export function sheetFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return SHEETS[h % SHEETS.length];
}

// x beyond the page = the back of the paper (blank, seen mirrored)
const BACK = 4096;
const PAPER = Skia.RuntimeEffect.Make(`
uniform shader page;
uniform shader sheet;
uniform float2 size;
uniform float2 toSheet;
uniform float creased;
uniform float3 blank;
half4 main(float2 p) {
  bool back = p.x > ${BACK - 1000}.0;
  float2 q = back ? float2(p.x - ${BACK}.0, p.y) : p;
  float3 paper = back ? blank : float3(page.eval(clamp(q, float2(1.0), size - 1.0)).rgb);
  float3 fold = float3(sheet.eval(clamp(q, float2(4.0), size - 4.0) * toSheet + ${SHEET_AIR}.0).rgb);
  return half4(half3(paper * mix(float3(1.0), fold, creased)), 1.0);
}`)!;

interface Frame {
  x: Float32Array; // in page widths, from the middle of the page
  y: Float32Array;
  z: Uint8Array;
  front: Uint8Array; // light on the written side
  back: Uint8Array;
}
let decoded: Frame[] | null = null;
function frames(): Frame[] {
  if (decoded) return decoded;
  const bin = atob(CRUMPLE_DATA);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const n = CRUMPLE_COLS * CRUMPLE_ROWS;
  let at = 0;
  decoded = Array.from({ length: CRUMPLE_FRAMES }, () => {
    const x = new Float32Array(n);
    const y = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      x[i] = view.getInt16(at + i * 4, true) / 30000;
      y[i] = view.getInt16(at + i * 4 + 2, true) / 30000;
    }
    at += n * 4;
    const f = { x, y, z: bytes.subarray(at, at + n), front: bytes.subarray(at + n, at + 2 * n), back: bytes.subarray(at + 2 * n, at + 3 * n) };
    at += 3 * n;
    return f;
  });
  return decoded;
}

/** Stored light (0–255) → colour. Thin paper lets light through, so its shadows are never black, and a little warm. */
const LIGHT = Array.from({ length: 256 }, (_, v) => {
  const g = 0.5 + 0.52 * Math.pow(v / 255, 0.75);
  return new Float32Array([Math.min(1, g * 1.02 + 0.012), Math.min(1, g + 0.008), Math.min(1, g * 0.985 + 0.004), 1]);
});
const joined = (list: Float32Array[]) => {
  const all = new Float32Array(list.length * 4);
  list.forEach((c, i) => all.set(c, i * 4));
  return all;
};

function drawFrame(f: Frame, creased: number, page: SkShader, sheet: SkShader, texW: number, texH: number, pw: number, ph: number, blank: Float32Array): SkPicture {
  const n = CRUMPLE_COLS * CRUMPLE_ROWS;
  const positions: { x: number; y: number }[] = new Array(2 * n);
  const tex: { x: number; y: number }[] = new Array(2 * n);
  const light: Float32Array[] = new Array(2 * n);
  const sy = ph / 1.3; // the simulated sheet is 1 × 1.3
  for (let i = 0; i < n; i++) {
    const p = { x: f.x[i] * pw, y: f.y[i] * sy };
    positions[i] = p;
    positions[n + i] = p;
    const u = ((i % CRUMPLE_COLS) / (CRUMPLE_COLS - 1)) * texW;
    const v = (Math.floor(i / CRUMPLE_COLS) / (CRUMPLE_ROWS - 1)) * texH;
    tex[i] = { x: u, y: v };
    tex[n + i] = { x: u + BACK, y: v };
    light[i] = LIGHT[f.front[i]];
    light[n + i] = LIGHT[f.back[i]];
  }
  // far triangles first
  const tris: { d: number; a: number; b: number; c: number }[] = [];
  const add = (a: number, b: number, c: number) => {
    const area = (f.x[b] - f.x[a]) * (f.y[c] - f.y[a]) - (f.x[c] - f.x[a]) * (f.y[b] - f.y[a]);
    const o = area > 0 ? 0 : n; // turned over: show the back
    tris.push({ d: f.z[a] + f.z[b] + f.z[c], a: a + o, b: b + o, c: c + o });
  };
  for (let j = 0; j < CRUMPLE_ROWS - 1; j++) {
    for (let i = 0; i < CRUMPLE_COLS - 1; i++) {
      const a = j * CRUMPLE_COLS + i;
      add(a, a + 1, a + CRUMPLE_COLS + 1);
      add(a, a + CRUMPLE_COLS + 1, a + CRUMPLE_COLS);
    }
  }
  tris.sort((p, q) => p.d - q.d);
  const indices: number[] = [];
  for (const t of tris) indices.push(t.a, t.b, t.c);

  // (on the web one long array is accepted, and much faster)
  const colors = Platform.OS === 'web' ? [joined(light)] : light;
  const vertices = Skia.MakeVertices(VertexMode.Triangles, positions, tex, colors, indices);
  const paint = Skia.Paint();
  paint.setShader(PAPER.makeShaderWithChildren([texW, texH, SHEET_W / texW, SHEET_H / texH, creased, blank[0], blank[1], blank[2]], [page, sheet]));
  const rec = Skia.PictureRecorder();
  rec.beginRecording(Skia.XYWHRect(-pw, -ph, pw * 2, ph * 2)).drawVertices(vertices, BlendMode.Modulate, paint);
  return rec.finishRecordingAsPicture();
}

/**
 * Record the whole crumple for this page, a few moments at a time so the screen never freezes.
 * Returns a function that stops the work.
 */
export function recordCrumple(page: SkImage, sheet: SkImage, pw: number, ph: number, color: string, done: (pictures: SkPicture[]) => void): () => void {
  const pageShader = page.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None);
  const sheetShader = sheet.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None);
  const blank = Skia.Color(color);
  const out: SkPicture[] = [];
  let timer: ReturnType<typeof setTimeout>;
  const work = () => {
    const until = Date.now() + 9;
    const all = frames();
    while (out.length < all.length && Date.now() < until) {
      const t = out.length / (all.length - 1);
      out.push(drawFrame(all[out.length], Math.min(1, t * 1.6), pageShader, sheetShader, page.width(), page.height(), pw, ph, blank));
    }
    if (out.length < all.length) timer = setTimeout(work, 4);
    else done(out);
  };
  timer = setTimeout(work, 0);
  return () => clearTimeout(timer);
}
