/**
 * Crumpled-paper mesh. The page image is cut into triangles; each frame we move
 * the corners towards a lumpy ball and light every facet from a fake 3D normal,
 * which gives crisp crease lines like real paper.
 */
import { range, seeded } from '../../lib/random';

const NX = 13;
const NY = 17;

export interface CrumpleMesh {
  tri: number[]; // grid-vertex indices, 3 per triangle
  texX: number[]; // per output vertex (texture coordinates, image pixels)
  texY: number[];
  p0x: number[]; // per grid vertex, flat page (relative to page centre)
  p0y: number[];
  pfx: number[]; // per grid vertex, as a ball (relative to ball centre)
  pfy: number[];
  delay: number[];
  wobX: number[];
  wobY: number[];
  zFold: number[]; // crease heights (big folds)
  zNoise: number[]; // small crinkles
  twist: number;
}

/**
 * @param texScale image pixels per page point (the texture is rendered at 2x)
 */
export function makeMesh(seed: string, pw: number, ph: number, ballR: number, texScale = 2): CrumpleMesh {
  const rnd = seeded(seed + ':crumple');
  const p0x: number[] = [];
  const p0y: number[] = [];
  const pfx: number[] = [];
  const pfy: number[] = [];
  const delay: number[] = [];
  const wobX: number[] = [];
  const wobY: number[] = [];
  const zFold: number[] = [];
  const zNoise: number[] = [];

  // random fold lines across the page: each one makes a ridge or a valley
  const folds = Array.from({ length: 7 }, () => {
    const a = range(rnd, 0, Math.PI);
    return {
      nx: Math.cos(a),
      ny: Math.sin(a),
      c: range(rnd, -0.35, 0.35) * Math.max(pw, ph),
      k: range(rnd, 0.12, 0.32) * (rnd() < 0.5 ? -1 : 1),
    };
  });

  for (let j = 0; j <= NY; j++) {
    for (let i = 0; i <= NX; i++) {
      // jitter inner grid points so creases aren't perfectly regular
      const inner = i > 0 && i < NX && j > 0 && j < NY;
      const u = i / NX + (inner ? range(rnd, -0.25, 0.25) / NX : 0);
      const v = j / NY + (inner ? range(rnd, -0.25, 0.25) / NY : 0);
      const x = (u - 0.5) * pw;
      const y = (v - 0.5) * ph;
      p0x.push(x);
      p0y.push(y);

      // where this point ends up in the ball
      const nu = (u - 0.5) * 2;
      const nv = (v - 0.5) * 2;
      const theta = Math.atan2(nv * ph, nu * pw) + range(rnd, -0.6, 0.6);
      const r = ballR * (0.12 + 0.88 * Math.min(1, Math.hypot(nu, nv) / 1.15)) * range(rnd, 0.8, 1.08);
      pfx.push(Math.cos(theta) * r);
      pfy.push(Math.sin(theta) * r);

      delay.push(range(rnd, 0, 0.28));
      const wa = range(rnd, 0, Math.PI * 2);
      const wl = range(rnd, 3, 16);
      wobX.push(Math.cos(wa) * wl);
      wobY.push(Math.sin(wa) * wl);

      let z = 0;
      for (const f of folds) z += f.k * Math.abs(x * f.nx + y * f.ny - f.c);
      zFold.push(z);
      zNoise.push(range(rnd, -1, 1));
    }
  }

  const tri: number[] = [];
  const texX: number[] = [];
  const texY: number[] = [];
  const W = NX + 1;
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const a = j * W + i;
      const b = a + 1;
      const c = a + W;
      const d = c + 1;
      // alternate the diagonal so creases don't all lean the same way
      const quad = (i + j) % 2 === 0 ? [a, b, d, a, d, c] : [a, b, c, b, d, c];
      for (const k of quad) {
        tri.push(k);
        texX.push((p0x[k] + pw / 2) * texScale);
        texY.push((p0y[k] + ph / 2) * texScale);
      }
    }
  }

  return { tri, texX, texY, p0x, p0y, pfx, pfy, delay, wobX, wobY, zFold, zNoise, twist: range(rnd, -0.9, 0.9) };
}

export interface MeshFrame {
  vertices: { x: number; y: number }[];
  colors: string[];
}

// light from the top-left, towards the viewer
const LX = -0.45;
const LY = -0.6;
const LZ = 0.66;

function shadeTriangles(
  m: CrumpleMesh,
  px: number[],
  py: number[],
  pz: number[],
  contrast = 1,
): MeshFrame {
  'worklet';
  const vertices: { x: number; y: number }[] = [];
  const colors: string[] = [];
  for (let k = 0; k < m.tri.length; k += 3) {
    const a = m.tri[k];
    const b = m.tri[k + 1];
    const c = m.tri[k + 2];
    const ux = px[b] - px[a];
    const uy = py[b] - py[a];
    const uz = pz[b] - pz[a];
    const vx = px[c] - px[a];
    const vy = py[c] - py[a];
    const vz = pz[c] - pz[a];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    if (nz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const lit = nx * LX + ny * LY + nz * LZ;
    const s = 1 - (1 - Math.max(0.55, Math.min(1, 0.42 + lit * 0.95))) * contrast;
    const g = Math.round(s * 255);
    const col = `rgb(${g},${g},${Math.round(g * 0.97)})`;
    vertices.push({ x: px[a], y: py[a] }, { x: px[b], y: py[b] }, { x: px[c], y: py[c] });
    colors.push(col, col, col);
  }
  return { vertices, colors };
}

const easeInOut = (t: number) => {
  'worklet';
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
};

/** Mesh at crumple progress t (0 = flat page, 1 = paper ball). */
export function crumpleFrame(m: CrumpleMesh, t: number): MeshFrame {
  'worklet';
  const n = m.p0x.length;
  const px: number[] = new Array(n);
  const py: number[] = new Array(n);
  const pz: number[] = new Array(n);
  const rot = m.twist * easeInOut(Math.min(1, t));
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const e = easeInOut(Math.max(0, Math.min(1, (t - m.delay[i]) / 0.72)));
    const w = Math.sin(Math.PI * e);
    const x = m.p0x[i] + (m.pfx[i] - m.p0x[i]) * e + m.wobX[i] * w;
    const y = m.p0y[i] + (m.pfy[i] - m.p0y[i]) * e + m.wobY[i] * w;
    px[i] = x * cr - y * sr;
    py[i] = x * sr + y * cr;
    // creases get deeper while it shrinks; the ball gets crinkly
    const size = 1 - 0.88 * e;
    pz[i] = (m.zFold[i] * Math.min(1, e * 3) * 0.9 + m.zNoise[i] * 22 * e) * size + m.zNoise[i] * 2.2 * e;
  }
  return shadeTriangles(m, px, py, pz);
}

/** A page that was crumpled and opened again: flat, but full of creases. */
export function openedFrame(m: CrumpleMesh, settle = 1): MeshFrame {
  'worklet';
  const k = 0.985 + (1 - settle) * 0.015; // the paper relaxes a little after opening
  const n = m.p0x.length;
  const px: number[] = new Array(n);
  const py: number[] = new Array(n);
  const pz: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    // corners don't lie perfectly flat any more
    px[i] = m.p0x[i] * k + m.wobX[i] * 0.08 * settle;
    py[i] = m.p0y[i] * k + m.wobY[i] * 0.08 * settle;
    pz[i] = m.zFold[i] * 0.36 + m.zNoise[i] * 6;
  }
  return shadeTriangles(m, px, py, pz, 0.72);
}
