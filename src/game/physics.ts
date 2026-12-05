/**
 * Paper-ball physics, side view, screen pixels (y grows downward).
 * Pure functions so it can be tested without a phone.
 */

export const BALL_R = 22;
export const GRAVITY = 1800; // px/s²
const AIR_DRAG = 0.12; // per second
const WALL_THICK = 3;
const REST_WALL = 0.38; // bounciness off the can
const REST_FLOOR = 0.3;

export interface Bin {
  x: number; // centre
  rimY: number; // top of the can
  floorY: number;
  topW: number;
  botW: number;
}

export interface Level {
  streak: number;
  floorY: number;
  binBaseX: number;
  binH: number;
  topW: number;
  botW: number;
  windAx: number; // px/s², + = to the right
  move: { amp: number; period: number } | null;
  previewDots: number;
  hand: { x: number; y: number };
}

export function binAt(level: Level, t: number): Bin {
  const x = level.move ? level.binBaseX + level.move.amp * Math.sin((2 * Math.PI * t) / level.move.period) : level.binBaseX;
  return { x, rimY: level.floorY - level.binH, floorY: level.floorY, topW: level.topW, botW: level.botW };
}

/** Difficulty grows with the streak: farther can, wind, then a moving can, less aim help. */
export function makeLevel(streak: number, W: number, H: number, rnd: () => number = Math.random): Level {
  const s = Math.max(0, streak);
  const floorY = Math.round(H * 0.82);
  const topW = Math.max(74, 102 - s * 2.4);
  const move = s >= 6 ? { amp: Math.min(70, 30 + 6 * (s - 6)), period: Math.max(2.2, 3.6 - 0.15 * (s - 6)) } : null;
  const maxX = W - topW / 2 - 8 - (move?.amp ?? 0);
  const binBaseX = Math.min(maxX, W * (0.56 + Math.min(s, 7) * 0.04));
  const wind = s >= 3 ? (rnd() < 0.5 ? -1 : 1) * Math.min(1.3, 0.35 + 0.12 * (s - 3)) * (0.75 + rnd() * 0.25) : 0;
  return {
    streak: s,
    floorY,
    binBaseX,
    binH: 118,
    topW,
    botW: topW * 0.76,
    windAx: wind * 260,
    move,
    previewDots: s < 2 ? 16 : s < 4 ? 7 : 0,
    hand: { x: Math.round(W * 0.2), y: floorY - 175 },
  };
}

export interface Sim {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  t: number;
  t0: number; // game clock at launch (moving can keeps its rhythm)
  rimTouched: boolean;
  wallTouched: boolean;
  floorTouched: boolean;
  inBin: boolean;
  inAt: number;
  slowFor: number;
  result: null | 'hit' | 'miss';
}

export type SimEvent = 'rim' | 'wall' | 'floor' | 'in';

export function launch(x: number, y: number, vx: number, vy: number, t0 = 0): Sim {
  return {
    x, y, vx, vy,
    angle: 0,
    spin: vx / BALL_R * 0.6,
    t: 0,
    t0,
    rimTouched: false,
    wallTouched: false,
    floorTouched: false,
    inBin: false,
    inAt: 0,
    slowFor: 0,
    result: null,
  };
}

/** Pull-back (slingshot) → launch velocity. */
export const MAX_PULL = 150;
export const PULL_POWER = 7.6;
export function pullToVelocity(dx: number, dy: number) {
  const len = Math.hypot(dx, dy);
  const k = len > MAX_PULL ? MAX_PULL / len : 1;
  return { vx: -dx * k * PULL_POWER, vy: -dy * k * PULL_POWER };
}

/** Where the ball would go (ignores the can) — used for the dotted aim line. */
export function predict(x: number, y: number, vx: number, vy: number, windAx: number, n: number, every = 0.045) {
  const pts: { x: number; y: number }[] = [];
  const dt = 1 / 120;
  let t = 0;
  let next = every;
  for (let i = 0; i < 2000 && pts.length < n; i++) {
    vx += windAx * dt;
    vy += GRAVITY * dt;
    vx *= 1 - AIR_DRAG * dt;
    vy *= 1 - AIR_DRAG * dt;
    x += vx * dt;
    y += vy * dt;
    t += dt;
    if (t >= next) {
      pts.push({ x, y });
      next += every;
    }
  }
  return pts;
}

/** Closest point on segment ab to p. Returns point + parameter u∈[0,1]. */
function closest(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const abx = bx - ax;
  const aby = by - ay;
  const u = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / (abx * abx + aby * aby)));
  return { x: ax + abx * u, y: ay + aby * u, u };
}

function collideSegment(s: Sim, ax: number, ay: number, bx: number, by: number, emit: (e: SimEvent) => void) {
  const q = closest(s.x, s.y, ax, ay, bx, by);
  const dx = s.x - q.x;
  const dy = s.y - q.y;
  const d = Math.hypot(dx, dy);
  const minD = BALL_R + WALL_THICK;
  if (d >= minD || d === 0) return;
  const nx = dx / d;
  const ny = dy / d;
  s.x = q.x + nx * minD;
  s.y = q.y + ny * minD;
  const vn = s.vx * nx + s.vy * ny;
  if (vn < 0) {
    s.vx -= (1 + REST_WALL) * vn * nx;
    s.vy -= (1 + REST_WALL) * vn * ny;
    // a bit of friction along the wall
    const tx = -ny;
    const ty = nx;
    const vt = s.vx * tx + s.vy * ty;
    s.vx -= vt * tx * 0.15;
    s.vy -= vt * ty * 0.15;
    s.spin = vt / BALL_R;
    if (-vn > 60) {
      const isRim = q.u < 0.12;
      if (isRim && !s.rimTouched) emit('rim');
      else if (isRim) emit('rim');
      else emit('wall');
      if (isRim) s.rimTouched = true;
      else s.wallTouched = true;
    }
  }
}

/** Advance the simulation by dt seconds (sub-stepped). */
export function step(s: Sim, dt: number, level: Level, W: number, emit: (e: SimEvent) => void) {
  if (s.result) return s;
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let k = 0; k < sub && !s.result; k++) {
    s.t += h;
    const bin = binAt(level, s.t0 + s.t);
    s.vx += level.windAx * h * (s.inBin ? 0 : 1);
    s.vy += GRAVITY * h;
    s.vx *= 1 - AIR_DRAG * h;
    s.vy *= 1 - AIR_DRAG * h;
    s.x += s.vx * h;
    s.y += s.vy * h;
    s.angle += s.spin * h;

    // the can: two slanted walls, open on top
    const lTop = bin.x - bin.topW / 2;
    const rTop = bin.x + bin.topW / 2;
    const lBot = bin.x - bin.botW / 2;
    const rBot = bin.x + bin.botW / 2;
    collideSegment(s, lTop, bin.rimY, lBot, bin.floorY, emit);
    collideSegment(s, rTop, bin.rimY, rBot, bin.floorY, emit);

    // floor (also the bottom of the can)
    if (s.y + BALL_R > bin.floorY) {
      s.y = bin.floorY - BALL_R;
      if (s.vy > 0) {
        if (s.vy > 140 && !s.inBin) emit('floor');
        s.floorTouched = s.floorTouched || !s.inBin;
        s.vy = -s.vy * REST_FLOOR;
        if (Math.abs(s.vy) < 50) s.vy = 0;
        s.vx *= 0.75;
        s.spin = s.vx / BALL_R;
      }
      s.vx *= 1 - 2.6 * h; // rolling friction
    }

    // inside the can?
    if (!s.inBin && s.y > bin.rimY + BALL_R * 0.6) {
      const f = (s.y - bin.rimY) / (bin.floorY - bin.rimY);
      const left = lTop + (lBot - lTop) * f;
      const right = rTop + (rBot - rTop) * f;
      if (s.x > left && s.x < right) {
        s.inBin = true;
        s.inAt = s.t;
        emit('in');
      }
    }

    // results
    if (s.inBin && (s.t - s.inAt > 0.45 || s.y >= bin.floorY - BALL_R - 1)) s.result = 'hit';
    const speed = Math.hypot(s.vx, s.vy);
    const onFloor = s.y >= bin.floorY - BALL_R - 0.5;
    s.slowFor = onFloor && speed < 25 ? s.slowFor + h : 0;
    if (!s.inBin && (s.slowFor > 0.25 || s.x < -BALL_R * 3 || s.x > W + BALL_R * 3 || s.t > 7)) s.result = 'miss';
  }
  return s;
}

/** Is this a "swish" — in without touching rim, walls or floor? */
export const isSwish = (s: Sim) => s.result === 'hit' && !s.rimTouched && !s.wallTouched && !s.floorTouched;
