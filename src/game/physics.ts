/**
 * Paper-ball physics in a little 3D room.
 *
 * World units are centimetres and seconds.
 *   x → right, y → up, z → away from you (into the screen).
 * The camera (your eyes) sits at x = 0, y = CAM_Y, z = 0, looking straight ahead.
 * Pure functions, so every level can be tested (and solved) without a phone.
 */
import type { Box, LevelDef } from './levels';

export const BALL_R = 22; // ball radius in the crumple mesh (screen px, before scaling)
export const BALL_CM = 8; // real ball radius (cm)
export const GRAVITY = 980;
export const CAM_Y = 150;
const AIR_DRAG = 0.06;
const REST_FLOOR = 0.32;
const REST_WALL = 0.45;
const REST_BIN = 0.3;

/** Where the ball sits in your hand before a throw. */
export const START = { x: 0, y: 72, z: 110 };

export interface V3 {
  x: number;
  y: number;
  z: number;
}

// ---------- projection
export interface Cam {
  W: number;
  H: number;
  F: number; // focal length (px)
  hor: number; // horizon line (px)
}
export function makeCam(W: number, H: number): Cam {
  const F = Math.min(W * 1.5, H * 0.72);
  return { W, H, F, hor: Math.round(H * 0.34) };
}
export function project(cam: Cam, x: number, y: number, z: number) {
  'worklet';
  const zz = Math.max(z, 4);
  return { x: cam.W / 2 + (cam.F * x) / zz, y: cam.hor + (cam.F * (CAM_Y - y)) / zz, s: cam.F / zz };
}

// ---------- moving things
export interface Motion {
  axis: 'x' | 'y' | 'z';
  amp: number;
  period: number;
  phase?: number;
}
export function offset(m: Motion | undefined, t: number): V3 {
  'worklet';
  if (!m) return { x: 0, y: 0, z: 0 };
  const d = m.amp * Math.sin((2 * Math.PI * t) / m.period + (m.phase ?? 0));
  return { x: m.axis === 'x' ? d : 0, y: m.axis === 'y' ? d : 0, z: m.axis === 'z' ? d : 0 };
}
function velocityOf(m: Motion | undefined, t: number): V3 {
  if (!m) return { x: 0, y: 0, z: 0 };
  const w = (2 * Math.PI) / m.period;
  const v = m.amp * w * Math.cos(w * t + (m.phase ?? 0));
  return { x: m.axis === 'x' ? v : 0, y: m.axis === 'y' ? v : 0, z: m.axis === 'z' ? v : 0 };
}

export function binPos(level: LevelDef, t: number): V3 {
  const o = offset(level.bin.move, t);
  return { x: level.bin.x + o.x, y: level.bin.baseY + o.y, z: level.bin.z + o.z };
}
export function boxPos(b: Box, t: number): V3 {
  const o = offset(b.move, t);
  return { x: b.c.x + o.x, y: b.c.y + o.y, z: b.c.z + o.z };
}
/** Fan strength right now (it can pulse). */
export function windAt(level: LevelDef, x: number, y: number, z: number, t: number) {
  let ax = 0;
  for (const f of level.fans) {
    if (z < f.z1 || z > f.z2 || y > f.yTop) continue;
    const pulse = f.pulse ? 0.55 + 0.45 * Math.sin((2 * Math.PI * t) / f.pulse) : 1;
    ax += f.ax * pulse;
  }
  void x;
  return ax;
}

// ---------- the throw
export interface Sim {
  p: V3;
  v: V3;
  angle: number;
  spin: number;
  t: number;
  t0: number;
  rimTouched: boolean;
  binTouched: boolean;
  floorTouched: boolean;
  thingsTouched: number; // shelves, boxes, walls, cushions
  inBin: boolean;
  inAt: number;
  slowFor: number;
  result: null | 'hit' | 'miss';
}

export type SimEvent = 'rim' | 'bin' | 'wall' | 'floor' | 'box' | 'boing' | 'in';

/**
 * Slingshot: pull down to choose the power, sideways to aim left/right
 * (the ball goes the opposite way, like a real slingshot).
 */
export const MAX_PULL = 220;
const V_MIN = 380;
const V_MAX = 830;
const YAW_PER_PX = 0.005;
export function pullPower(dy: number) {
  return Math.max(0, Math.min(1, dy / MAX_PULL));
}
export function pullToVelocity(dx: number, dy: number, elevationDeg: number): V3 {
  const speed = V_MIN + (V_MAX - V_MIN) * pullPower(dy);
  const yaw = Math.max(-0.8, Math.min(0.8, -dx * YAW_PER_PX));
  const el = (elevationDeg * Math.PI) / 180;
  return { x: speed * Math.cos(el) * Math.sin(yaw), y: speed * Math.sin(el), z: speed * Math.cos(el) * Math.cos(yaw) };
}

export function launch(v: V3, t0 = 0): Sim {
  return {
    p: { ...START },
    v: { ...v },
    angle: 0,
    spin: 6 + v.x / 40,
    t: 0,
    t0,
    rimTouched: false,
    binTouched: false,
    floorTouched: false,
    thingsTouched: 0,
    inBin: false,
    inAt: 0,
    slowFor: 0,
    result: null,
  };
}

/** The first few points of the flight, for the 3 aiming dots. */
export function aimDots(level: LevelDef, v: V3, t0: number, times = [0.1, 0.2, 0.3]): V3[] {
  const s = launch(v, t0);
  const out: V3[] = [];
  const dt = 1 / 120;
  for (const T of times) {
    while (s.t < T - 1e-6) integrate(s, dt, level);
    out.push({ ...s.p });
  }
  return out;
}

function integrate(s: Sim, h: number, level: LevelDef) {
  s.t += h;
  const ax = s.inBin ? 0 : windAt(level, s.p.x, s.p.y, s.p.z, s.t0 + s.t);
  s.v.x += ax * h;
  s.v.y -= GRAVITY * h;
  const k = 1 - AIR_DRAG * h;
  s.v.x *= k;
  s.v.y *= k;
  s.v.z *= k;
  s.p.x += s.v.x * h;
  s.p.y += s.v.y * h;
  s.p.z += s.v.z * h;
  s.angle += s.spin * h;
}

/** Bounce off a surface with normal n (unit), moving at velocity w. */
function bounce(s: Sim, n: V3, depth: number, e: number, friction: number, w: V3 = { x: 0, y: 0, z: 0 }) {
  s.p.x += n.x * depth;
  s.p.y += n.y * depth;
  s.p.z += n.z * depth;
  const rx = s.v.x - w.x;
  const ry = s.v.y - w.y;
  const rz = s.v.z - w.z;
  const vn = rx * n.x + ry * n.y + rz * n.z;
  if (vn >= 0) return 0;
  // springy things only push back on a real hit (no endless bouncing)
  const k = 1 + (e > 1 && -vn < 150 ? 0.5 : e);
  let nx = rx - k * vn * n.x;
  let ny = ry - k * vn * n.y;
  let nz = rz - k * vn * n.z;
  // friction on the sliding part
  const vt = { x: nx - (nx * n.x + ny * n.y + nz * n.z) * n.x, y: 0, z: 0 };
  const dot = nx * n.x + ny * n.y + nz * n.z;
  vt.y = ny - dot * n.y;
  vt.z = nz - dot * n.z;
  nx -= vt.x * friction;
  ny -= vt.y * friction;
  nz -= vt.z * friction;
  s.v.x = nx + w.x;
  s.v.y = ny + w.y;
  s.v.z = nz + w.z;
  s.spin = (s.spin + Math.hypot(vt.x, vt.z) / BALL_CM) * 0.5;
  return -vn;
}

/** Sphere vs (possibly tilted) box. Tilt is a rotation around the z axis. */
function collideBox(s: Sim, b: Box, t: number, emit: (e: SimEvent) => void) {
  const c = boxPos(b, t);
  const cos = Math.cos(b.tilt ?? 0);
  const sin = Math.sin(b.tilt ?? 0);
  const dx = s.p.x - c.x;
  const dy = s.p.y - c.y;
  const dz = s.p.z - c.z;
  // into the box's own frame
  const lx = cos * dx + sin * dy;
  const ly = -sin * dx + cos * dy;
  const lz = dz;
  const qx = Math.max(-b.half.x, Math.min(b.half.x, lx));
  const qy = Math.max(-b.half.y, Math.min(b.half.y, ly));
  const qz = Math.max(-b.half.z, Math.min(b.half.z, lz));
  let nx = lx - qx;
  let ny = ly - qy;
  let nz = lz - qz;
  let d = Math.hypot(nx, ny, nz);
  let depth: number;
  if (d >= BALL_CM) return;
  if (d > 1e-6) {
    nx /= d;
    ny /= d;
    nz /= d;
    depth = BALL_CM - d;
  } else {
    // centre inside the box: leave by the closest face
    const ex = b.half.x - Math.abs(lx);
    const ey = b.half.y - Math.abs(ly);
    const ez = b.half.z - Math.abs(lz);
    if (ey <= ex && ey <= ez) [nx, ny, nz, d] = [0, Math.sign(ly) || 1, 0, ey];
    else if (ex <= ez) [nx, ny, nz, d] = [Math.sign(lx) || 1, 0, 0, ex];
    else [nx, ny, nz, d] = [0, 0, Math.sign(lz) || 1, ez];
    depth = d + BALL_CM;
  }
  // back to the world
  const n = { x: cos * nx - sin * ny, y: sin * nx + cos * ny, z: nz };
  const hit = bounce(s, n, depth, b.bounce ?? 0.35, b.bounce && b.bounce > 0.8 ? 0.02 : 0.12, velocityOf(b.move, t));
  if (hit > 45) {
    s.thingsTouched++;
    emit(b.bounce && b.bounce > 0.8 ? 'boing' : 'box');
  }
}

/** Advance the throw by dt seconds (sub-stepped at 240 Hz). */
export function step(s: Sim, dt: number, level: LevelDef, emit: (e: SimEvent) => void) {
  if (s.result) return s;
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  const R = level.bin.r;
  const r = BALL_CM;
  const room = level.room;
  for (let k = 0; k < sub && !s.result; k++) {
    integrate(s, h, level);
    const T = s.t0 + s.t;

    // floor
    if (s.p.y < r) {
      const hit = bounce(s, { x: 0, y: 1, z: 0 }, r - s.p.y, REST_FLOOR, 0.25);
      if (Math.abs(s.v.y) < 40) s.v.y = 0;
      if (!s.inBin) {
        if (hit > 90) emit('floor');
        s.floorTouched = true;
      }
      s.v.x *= 1 - 3 * h;
      s.v.z *= 1 - 3 * h;
    }
    // walls of the room (bank shots!)
    const walls: [V3, number][] = [
      [{ x: 0, y: 0, z: -1 }, s.p.z + r - room.back],
      [{ x: 1, y: 0, z: 0 }, -room.half - (s.p.x - r)],
      [{ x: -1, y: 0, z: 0 }, s.p.x + r - room.half],
    ];
    for (const [n, depth] of walls) {
      if (depth > 0 && bounce(s, n, depth, REST_WALL, 0.15) > 45) {
        s.thingsTouched++;
        emit('wall');
      }
    }

    // shelves, boxes, cushions…
    for (const b of level.boxes) collideBox(s, b, T, emit);

    // the bin: an open cylinder with a round rim
    const bin = binPos(level, T);
    const top = bin.y + level.bin.h;
    const bw = velocityOf(level.bin.move, T);
    const ox = s.p.x - bin.x;
    const oz = s.p.z - bin.z;
    const dh = Math.hypot(ox, oz) || 1e-6;
    const ux = ox / dh;
    const uz = oz / dh;
    if (s.p.y < top && s.p.y > bin.y - r) {
      if (dh < R && dh > R - r) {
        if (bounce(s, { x: -ux, y: 0, z: -uz }, dh - (R - r), REST_BIN, 0.2, bw) > 45) {
          s.binTouched = true;
          emit('bin');
        }
      } else if (dh >= R && dh < R + r) {
        if (bounce(s, { x: ux, y: 0, z: uz }, R + r - dh, REST_BIN, 0.2, bw) > 45) {
          s.binTouched = true;
          emit('bin');
        }
      }
    }
    // the rim (a ring at the top)
    const rx = s.p.x - (bin.x + ux * R);
    const ry = s.p.y - top;
    const rz = s.p.z - (bin.z + uz * R);
    const rd = Math.hypot(rx, ry, rz);
    if (rd < r && rd > 1e-6) {
      if (bounce(s, { x: rx / rd, y: ry / rd, z: rz / rd }, r - rd, 0.42, 0.1, bw) > 30) {
        s.rimTouched = true;
        emit('rim');
      }
    }
    // the bottom of the bin
    if (dh < R && s.p.y < bin.y + r && s.p.y > bin.y - r) {
      bounce(s, { x: 0, y: 1, z: 0 }, bin.y + r - s.p.y, 0.2, 0.3, bw);
    }
    // in?
    if (!s.inBin && dh < R - r * 0.4 && s.p.y < top - r * 0.5 && s.p.y > bin.y - r) {
      s.inBin = true;
      s.inAt = s.t;
      emit('in');
    }

    // results
    if (s.inBin && (s.t - s.inAt > 0.4 || s.p.y < bin.y + r * 1.5)) s.result = 'hit';
    const speed = Math.hypot(s.v.x, s.v.y, s.v.z);
    s.slowFor = speed < 18 ? s.slowFor + h : 0;
    if (!s.inBin && (s.slowFor > 0.3 || s.p.z < 20 || s.p.y < -40 || s.t > 8)) s.result = 'miss';
  }
  return s;
}

export const isSwish = (s: Sim) => s.result === 'hit' && !s.rimTouched && !s.binTouched && !s.floorTouched && s.thingsTouched === 0;
/** In after bouncing off a shelf, wall or cushion. */
export const isTrickShot = (s: Sim) => s.result === 'hit' && s.thingsTouched > 0 && !s.floorTouched;
