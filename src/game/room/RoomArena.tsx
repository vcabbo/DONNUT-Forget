/**
 * 🏠 Room: a realistic 3D room. Drag down for power, sideways to aim.
 */
import { Canvas, Group, Skia } from '@shopify/react-native-skia';
import React, { useEffect, useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { Easing, SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { buzz, play } from '../../lib/sfx';
import { Arena, ArenaProps, hitFeedback } from '../shared/arena';
import { ballScale } from '../shared/ball';
import { offset } from '../shared/motion';
import { useBallView } from '../shared/PaperBall';
import { AimDots, Backdrop } from '../shared/Sprite';
import { Area, softRect, SoftShadow } from '../shared/Still';
import { levelFor } from './levels';
import {
  aimDots,
  BALL_CM,
  CAM_Y,
  isSwish,
  isTrickShot,
  launch,
  makeCam,
  MAX_PULL,
  project,
  pullToVelocity,
  Sim,
  START,
  step,
} from './physics';
import { ballInFront, BinBackView, BinMarker, binOutline, BinPicture, BoxView, buildLayers, ceilingClip, FanView, groundUnder, isAlive, Moving, roomArt } from './scene';

const PHYS_DT = 1 / 120;

function describe(streak: number, W: number, H: number) {
  const level = levelFor(streak);
  const cam = makeCam(W, H);
  const s = project(cam, START.x, START.y, START.z);
  return {
    n: level.n,
    name: level.name,
    start: { x: s.x, y: s.y, scale: ballScale(BALL_CM * s.s) },
  };
}

function RoomView3D({ streak, W, H, active, canAim, resetKey, ball, font, binTop, onLaunch, onResult }: ArenaProps) {
  const level = useMemo(() => levelFor(streak), []); // eslint-disable-line react-hooks/exhaustive-deps
  const cam = useMemo(() => makeCam(W, H), []); // eslint-disable-line react-hooks/exhaustive-deps
  const room = useMemo(() => roomArt(level, cam), [level, cam]);
  const outline = useMemo(() => binOutline(level, cam), [level, cam]);
  const layers = useMemo(() => buildLayers(level, cam), [level, cam]);
  const alive = useMemo(() => isAlive(level), [level]);
  const start = useMemo(() => describe(streak, W, H).start, []); // eslint-disable-line react-hooks/exhaustive-deps

  const clock = useSharedValue(0);
  const bx = useSharedValue(start.x);
  const by = useSharedValue(start.y);
  const bs = useSharedValue(start.scale);
  const ang = useSharedValue(0);
  const view = useBallView(ang);
  const slot = useSharedValue(layers.length);
  const shadow = useSharedValue<Area>({ x: 0, y: 0, width: 0, height: 0 });
  const shadowOpacity = useSharedValue(0);
  const aimPts = useSharedValue<{ x: number; y: number; r: number }[]>([]);

  // keep the confetti on the bin
  const bin = level.bin;
  useDerivedValue(() => {
    const o = offset(bin.move, clock.value);
    const q = project(cam, bin.x + o.x, bin.baseY + bin.h + o.y, bin.z + o.z);
    binTop.value = { x: q.x, y: q.y };
  });

  // back to the start (after a retry)
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    sim.current = null;
    slot.value = layers.length;
    shadowOpacity.value = 0;
    const e = { duration: 500, easing: Easing.inOut(Easing.cubic) };
    bx.value = withTiming(start.x, e);
    by.value = withTiming(start.y, e);
    bs.value = withTiming(start.scale, e);
    ang.value = withTiming(ang.value + Math.PI * 2, e);
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // the clock moves things around and runs the flight
  const sim = useRef<Sim | null>(null);
  const clockRef = useRef(0);
  const acc = useRef(0);
  const before = useRef({ x: 0, y: 0, z: 0, angle: 0 }); // one physics step ago
  const pulled = useRef(false); // your finger moved since the last frame
  const cb = useRef({ onResult, onLaunch });
  cb.current = { onResult, onLaunch };
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 0;
      last = now;
      clockRef.current += dt;
      if (alive) clock.value = clockRef.current;
      if (pulled.current) showPull();
      const s = sim.current;
      if (s && !s.result) {
        // fixed physics steps: the same throw lands the same on every phone, whatever its frame rate
        acc.current += dt;
        while (acc.current >= PHYS_DT && !s.result) {
          acc.current -= PHYS_DT;
          before.current = { x: s.p.x, y: s.p.y, z: s.p.z, angle: s.angle };
          step(s, PHYS_DT, level, (e) =>
            hitFeedback(e, e === 'in' && !s.rimTouched && !s.binTouched && !s.floorTouched && s.thingsTouched === 0),
          );
        }
        const T = s.t0 + s.t;
        // the screen rarely refreshes exactly on a physics step: show the ball where it is in between
        const u = s.result ? 1 : acc.current / PHYS_DT;
        const o = before.current;
        const p = { x: o.x + (s.p.x - o.x) * u, y: o.y + (s.p.y - o.y) * u, z: o.z + (s.p.z - o.z) * u };
        const q = project(cam, p.x, p.y, p.z);
        bx.value = q.x;
        by.value = q.y;
        bs.value = ballScale(BALL_CM * q.s);
        ang.value = o.angle + (s.angle - o.angle) * u;
        let k = 0;
        for (const L of layers) if (ballInFront(L, level, s.p, T)) k++;
        slot.value = k;
        const g = groundUnder(level, s.p, T);
        const c = project(cam, p.x, g, p.z);
        const w = BALL_CM * 2.2 * c.s;
        const hgt = Math.max(0.2, ((CAM_Y - g) / p.z) * 0.9);
        shadow.value = softRect(c.x - w / 2, c.y - (w * hgt) / 2, w, w * hgt);
        shadowOpacity.value = 0.5 * (1 - Math.min(0.85, (p.y - g - BALL_CM) / 220));
        if (s.result) cb.current.onResult(s.result === 'miss' ? 'miss' : isSwish(s) ? 'swish' : isTrickShot(s) ? 'trick' : 'in');
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // aiming: drag down (anywhere) for power, sideways to aim, let go
  const canAimRef = useRef(canAim);
  canAimRef.current = canAim;
  const pull = useRef({ dx: 0, dy: 0 });
  const showPull = () => {
    pulled.current = false;
    const { dx, dy } = pull.current;
    bx.value = start.x + dx * 0.12;
    by.value = start.y + dy * 0.16;
    aimPts.value =
      dy > 12
        ? aimDots(level, pullToVelocity(dx, dy, level.elevation), clockRef.current).map((p) => {
            const q = project(cam, p.x, p.y, p.z);
            return { x: q.x, y: q.y, r: Math.max(2.4, Math.min(6, q.s * 1.3)) };
          })
        : [];
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => canAimRef.current,
        onMoveShouldSetPanResponder: () => canAimRef.current,
        onPanResponderMove: (_, g) => {
          if (!canAimRef.current) return;
          pull.current = { dx: Math.max(-160, Math.min(160, g.dx)), dy: Math.max(0, Math.min(MAX_PULL, g.dy)) };
          pulled.current = true; // drawn once per frame, however fast the touches come in
        },
        // the system took the touch away (a call, a gesture): put the ball back, throw nothing
        onPanResponderTerminate: () => {
          pulled.current = false;
          pull.current = { dx: 0, dy: 0 };
          aimPts.value = [];
          if (!canAimRef.current) return;
          bx.value = withTiming(start.x, { duration: 150 });
          by.value = withTiming(start.y, { duration: 150 });
        },
        onPanResponderRelease: () => {
          pulled.current = false;
          if (!canAimRef.current) return;
          const { dx, dy } = pull.current;
          aimPts.value = [];
          pull.current = { dx: 0, dy: 0 };
          if (dy < 14) {
            bx.value = withTiming(start.x, { duration: 150 });
            by.value = withTiming(start.y, { duration: 150 });
            return;
          }
          acc.current = 0;
          const s = launch(pullToVelocity(dx, dy, level.elevation), clockRef.current);
          sim.current = s;
          before.current = { x: s.p.x, y: s.p.y, z: s.p.z, angle: s.angle };
          play('whoosh', 0.7);
          buzz.light();
          cb.current.onLaunch();
        },
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const dotsPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const pts = aimPts.value;
    for (let i = 0; i < pts.length; i++) p.addCircle(pts[i].x, pts[i].y, pts[i].r);
    return p.build();
  });

  // the scenery only has to be put together again when one of these changes, not at every tap or message
  const scene = useMemo(() => {
    const slotProps = { slot, bx, by, bs, shadow, shadowOpacity, visible: active };
    return (
      <Canvas style={StyleSheet.absoluteFill}>
        <Backdrop art={room} color={level.room.wall} view={{ x: 0, y: 0, width: W, height: H }} />
        {level.fans.map((f, i) => (
          <FanView key={i} fan={f} level={level} cam={cam} clock={clock} />
        ))}
        {layers.map((L, i) => (
          <Group key={i}>
            <BallSlot k={i} {...slotProps}>
              {ball(view)}
            </BallSlot>
            {L.kind === 'box' ? (
              <Group clip={ceilingClip(L.box, level, cam)}>
                <Moving motion={L.box.move} z={L.box.c.z} clock={clock} cam={cam}>
                  <BoxView art={L.art} box={L.box} cam={cam} />
                </Moving>
              </Group>
            ) : (
              <Moving motion={bin.move} z={bin.z} clock={clock} cam={cam}>
                {L.kind === 'binBack' ? <BinBackView art={L.art} level={level} cam={cam} /> : <BinPicture art={L.art} level={level} cam={cam} />}
              </Moving>
            )}
          </Group>
        ))}
        {/* the bin is hidden behind something: show where it is */}
        {level.binHidden && (
          <Moving motion={bin.move} z={bin.z} clock={clock} cam={cam}>
            <BinMarker art={outline} clock={clock} font={font} />
          </Moving>
        )}
        <BallSlot k={layers.length} {...slotProps}>
          {ball(view)}
        </BallSlot>
        <AimDots path={dotsPath} />
      </Canvas>
    );
  }, [active, ball, font]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
      {scene}
    </View>
  );
}

/** The ball (and its shadow) is drawn in one of these, between what it is behind and in front of. */
function BallSlot({
  k,
  slot,
  bx,
  by,
  bs,
  shadow,
  shadowOpacity,
  visible,
  children,
}: {
  k: number;
  slot: SharedValue<number>;
  bx: SharedValue<number>;
  by: SharedValue<number>;
  bs: SharedValue<number>;
  shadow: SharedValue<Area>;
  shadowOpacity: SharedValue<number>;
  visible: boolean;
  children: React.ReactNode;
}) {
  const transform = useDerivedValue(() =>
    visible && slot.value === k
      ? [{ translateX: bx.value }, { translateY: by.value }, { scale: bs.value }]
      : [{ scale: 0 }],
  );
  const op = useDerivedValue(() => (visible && slot.value === k ? shadowOpacity.value : 0));
  return (
    <Group>
      <SoftShadow rect={shadow} opacity={op} />
      <Group transform={transform}>{children}</Group>
    </Group>
  );
}

export const RoomArena: Arena = {
  id: 'room',
  label: '🏠 Room',
  describe,
  View: RoomView3D,
};
