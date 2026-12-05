/**
 * 🎯 Slingshot: side view, like a 2D physics puzzle.
 * World is 400 × 720 units, y grows downward. Pure functions (testable without a phone).
 */
import { offset, velocityOf } from '../shared/motion';
import type { Bumper, SlingLevel, Wall } from './levels';

export const WORLD_W = 400;
export const WORLD_H = 720;
export const FLOOR = 690;
export const BALL = 14; // ball radius
export const GRAVITY = 1500;
const AIR_DRAG = 0.08;
const WALL_T = 4; // half thickness of walls
const REST_WALL = 0.42;
const REST_FLOOR = 0.3;
const REST_BIN = 0.32;

export interface P2 {
  x: number;
  y: number;
}

// ---------- the slingshot
export const MAX_PULL = 130; // world units
const POWER = 7.5;
export function pullToVelocity(dx: number, dy: number): P2 {
  const len = Math.hypot(dx, dy);
  const k = len > MAX_PULL ? MAX_PULL / len : 1;
  return { x: -dx * k * POWER, y: -dy * k * POWER };
}
export function clampPull(dx: number, dy: number): P2 {
  const len = Math.hypot(dx, dy);
  const k = len > MAX_PULL ? MAX_PULL / len : 1;
  return { x: dx * k, y: dy * k };
}

// ---------- moving pieces
/** A wall's two ends right now (it can slide and/or spin around its middle). */
export function wallAt(w: Wall, t: number): { a: P2; b: P2; pivot: P2; angle: number } {
  'worklet';
  const o = offset(w.move, t);
  const mx = (w.a.x + w.b.x) / 2 + o.x;
  const my = (w.a.y + w.b.y) / 2 + o.y;
  const angle = (w.spin ?? 0) * t;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const hx = (w.b.x - w.a.x) / 2;
  const hy = (w.b.y - w.a.y) / 2;
  const rx = c * hx - s * hy;
  const ry = s * hx + c * hy;
  return { a: { x: mx - rx, y: my - ry }, b: { x: mx + rx, y: my + ry }, pivot: { x: mx, y: my }, angle };
}
export function bumperAt(b: Bumper, t: number): P2 {
  const o = offset(b.move, t);
  return { x: b.c.x + o.x, y: b.c.y + o.y };
}
export interface BinNow {
  x: number; // centre
  rimY: number;
  floorY: number;
  topW: number;
  botW: number;
}
export function binAt(level: SlingLevel, t: number): BinNow {
  'worklet';
  const o = offset(level.bin.move, t);
  const floorY = level.bin.floorY + o.y;
  return { x: level.bin.x + o.x, rimY: floorY - level.bin.h, floorY, topW: level.bin.topW, botW: level.bin.botW };
}

// ---------- the flight
export interface Sim {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  t: number;
  t0: number;
  rimTouched: boolean;
  binTouched: boolean;
  floorTouched: boolean;
  thingsTouched: number;
  portalCool: number;
  inBin: boolean;
  inAt: number;
  slowFor: number;
  result: null | 'hit' | 'miss';
}
export type SimEvent = 'rim' | 'bin' | 'wall' | 'floor' | 'boing' | 'bumper' | 'portal' | 'in';

export function launch(level: SlingLevel, v: P2, t0 = 0): Sim {
  return {
    x: level.sling.x,
    y: level.sling.y,
    vx: v.x,
    vy: v.y,
    angle: 0,
    spin: v.x / BALL / 2,
    t: 0,
    t0,
    rimTouched: false,
    binTouched: false,
    floorTouched: false,
    thingsTouched: 0,
    portalCool: 0,
    inBin: false,
    inAt: 0,
    slowFor: 0,
    result: null,
  };
}

function windAt(level: SlingLevel, x: number, y: number, t: number): P2 {
  let ax = 0;
  let ay = 0;
  for (const f of level.fans) {
    if (x < f.x || x > f.x + f.w || y < f.y || y > f.y + f.h) continue;
    const k = f.pulse ? 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / f.pulse) : 1;
    ax += f.ax * k;
    ay += f.ay * k;
  }
  return { x: ax, y: ay };
}

function integrate(s: Sim, h: number, level: SlingLevel) {
  s.t += h;
  const w = s.inBin ? { x: 0, y: 0 } : windAt(level, s.x, s.y, s.t0 + s.t);
  s.vx += w.x * h;
  s.vy += (GRAVITY + w.y) * h;
  const k = 1 - AIR_DRAG * h;
  s.vx *= k;
  s.vy *= k;
  s.x += s.vx * h;
  s.y += s.vy * h;
  s.angle += s.spin * h;
}

/** The first few points of the flight: the 3 aiming dots. */
export function aimDots(level: SlingLevel, v: P2, t0: number, times = [0.08, 0.16, 0.24]): P2[] {
  const s = launch(level, v, t0);
  const out: P2[] = [];
  for (const T of times) {
    while (s.t < T - 1e-6) integrate(s, 1 / 120, level);
    out.push({ x: s.x, y: s.y });
  }
  return out;
}

/** Push the ball out along normal n and bounce. Returns the impact speed. */
function bounce(s: Sim, nx: number, ny: number, depth: number, e: number, wx = 0, wy = 0, friction = 0.15) {
  s.x += nx * depth;
  s.y += ny * depth;
  const rx = s.vx - wx;
  const ry = s.vy - wy;
  const vn = rx * nx + ry * ny;
  if (vn >= 0) return 0;
  const k = 1 + (e > 1 && -vn < 160 ? 0.5 : e); // springs only push back on a real hit
  let ox = rx - k * vn * nx;
  let oy = ry - k * vn * ny;
  const tx = -ny;
  const ty = nx;
  const vt = ox * tx + oy * ty;
  ox -= vt * tx * friction;
  oy -= vt * ty * friction;
  s.vx = ox + wx;
  s.vy = oy + wy;
  s.spin = vt / BALL;
  return -vn;
}

function closest(px: number, py: number, a: P2, b: P2) {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len2 = abx * abx + aby * aby || 1;
  const u = Math.max(0, Math.min(1, ((px - a.x) * abx + (py - a.y) * aby) / len2));
  return { x: a.x + abx * u, y: a.y + aby * u, u };
}

/** Ball vs a thick line segment. Returns impact speed (0 = no hit) and where along it (u). */
function hitSegment(s: Sim, a: P2, b: P2, e: number, wv?: (q: P2) => P2) {
  const q = closest(s.x, s.y, a, b);
  const dx = s.x - q.x;
  const dy = s.y - q.y;
  const d = Math.hypot(dx, dy);
  const minD = BALL + WALL_T;
  if (d >= minD || d === 0) return { speed: 0, u: q.u };
  const v = wv ? wv(q) : { x: 0, y: 0 };
  return { speed: bounce(s, dx / d, dy / d, minD - d, e, v.x, v.y), u: q.u };
}

export function step(s: Sim, dt: number, level: SlingLevel, emit: (e: SimEvent) => void) {
  if (s.result) return s;
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let k = 0; k < sub && !s.result; k++) {
    integrate(s, h, level);
    const T = s.t0 + s.t;
    s.portalCool = Math.max(0, s.portalCool - h);

    // the room: floor and side walls
    if (s.y + BALL > FLOOR) {
      const hit = bounce(s, 0, -1, s.y + BALL - FLOOR, REST_FLOOR, 0, 0, 0.25);
      if (Math.abs(s.vy) < 40) s.vy = 0;
      if (!s.inBin) {
        if (hit > 120) emit('floor');
        s.floorTouched = true;
      }
      s.vx *= 1 - 2.5 * h;
    }
    // off the edge of the page = miss (no walls on the sides)

    // walls, shelves, springs, spinners
    for (const w of level.walls) {
      const now = wallAt(w, T);
      const mv = velocityOf(w.move, T);
      const spin = w.spin ?? 0;
      const hit = hitSegment(s, now.a, now.b, w.bounce ?? REST_WALL, (q) => ({
        x: mv.x - spin * (q.y - now.pivot.y),
        y: mv.y + spin * (q.x - now.pivot.x),
      }));
      if (hit.speed > 60) {
        s.thingsTouched++;
        emit((w.bounce ?? 0) > 1 ? 'boing' : 'wall');
      }
    }

    // bumpers: they kick the ball away
    for (const b of level.bumpers) {
      const c = bumperAt(b, T);
      const dx = s.x - c.x;
      const dy = s.y - c.y;
      const d = Math.hypot(dx, dy);
      if (d < b.r + BALL && d > 0) {
        const nx = dx / d;
        const ny = dy / d;
        const hit = bounce(s, nx, ny, b.r + BALL - d, 0.5);
        if (hit > 0) {
          const vn = s.vx * nx + s.vy * ny;
          if (vn < b.kick) {
            s.vx += (b.kick - vn) * nx;
            s.vy += (b.kick - vn) * ny;
          }
          s.thingsTouched++;
          emit('bumper');
        }
      }
    }

    // portals: in one, out the other
    if (s.portalCool <= 0) {
      for (const p of level.portals) {
        if (Math.hypot(s.x - p.a.x, s.y - p.a.y) < p.r) {
          s.x = p.b.x;
          s.y = p.b.y;
          s.vx *= p.keep ?? 0.6;
          s.vy *= p.keep ?? 0.6;
          s.portalCool = 0.4;
          s.thingsTouched++;
          emit('portal');
          break;
        }
      }
    }

    // the bin: two slanted walls and a bottom
    const bin = binAt(level, T);
    const bv = velocityOf(level.bin.move, T);
    const bvFn = () => ({ x: bv.x, y: bv.y });
    const lTop = { x: bin.x - bin.topW / 2, y: bin.rimY };
    const rTop = { x: bin.x + bin.topW / 2, y: bin.rimY };
    const lBot = { x: bin.x - bin.botW / 2, y: bin.floorY };
    const rBot = { x: bin.x + bin.botW / 2, y: bin.floorY };
    for (const [a, b] of [
      [lTop, lBot],
      [rTop, rBot],
    ] as const) {
      const hit = hitSegment(s, a, b, REST_BIN, bvFn);
      if (hit.speed > 50 && !s.inBin) {
        if (hit.u < 0.14) {
          s.rimTouched = true;
          emit('rim');
        } else {
          s.binTouched = true;
          emit('bin');
        }
      }
    }
    hitSegment(s, lBot, rBot, 0.2, bvFn); // bottom
    if (!s.inBin && s.y > bin.rimY + BALL * 0.6 && s.y < bin.floorY) {
      const f = (s.y - bin.rimY) / (bin.floorY - bin.rimY);
      const left = lTop.x + (lBot.x - lTop.x) * f;
      const right = rTop.x + (rBot.x - rTop.x) * f;
      if (s.x > left && s.x < right) {
        s.inBin = true;
        s.inAt = s.t;
        emit('in');
      }
    }

    // results
    if (s.inBin && s.t - s.inAt > 0.45) s.result = 'hit';
    const speed = Math.hypot(s.vx, s.vy);
    s.slowFor = speed < 22 ? s.slowFor + h : 0;
    const off = s.x < -BALL * 2 || s.x > WORLD_W + BALL * 2;
    if (!s.inBin && (s.slowFor > 0.3 || s.t > 9 || off)) s.result = 'miss';
  }
  return s;
}

export const isSwish = (s: Sim) => s.result === 'hit' && !s.rimTouched && !s.binTouched && !s.floorTouched && s.thingsTouched === 0;
export const isTrickShot = (s: Sim) => s.result === 'hit' && s.thingsTouched > 0 && !s.floorTouched;
