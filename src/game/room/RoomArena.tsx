/**
 * 🏠 Room: a 3D room drawn in pencil. Drag down for power, sideways to aim.
 */
import { Canvas, Group, Oval, Path, Skia } from '@shopify/react-native-skia';
import React, { useEffect, useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { Easing, SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { buzz, play } from '../../lib/sfx';
import { colors } from '../../lib/theme';
import { Arena, ArenaProps, hitFeedback } from '../shared/arena';
import { ballScale } from '../shared/ball';
import { NotebookBackground } from '../shared/NotebookBackground';
import { offset } from '../shared/motion';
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
import {
  ballInFront,
  BinBackView,
  BinFrontView,
  BinMarker,
  BoxView,
  buildFan,
  buildLayers,
  buildRoom,
  FanView,
  groundUnder,
  Moving,
  RoomView,
} from './scene';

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
  const room = useMemo(() => buildRoom(level, cam), [level, cam]);
  const layers = useMemo(() => buildLayers(level, cam), [level, cam]);
  const fans = useMemo(() => level.fans.map((f) => buildFan(f, level, cam)), [level, cam]);
  const start = useMemo(() => describe(streak, W, H).start, []); // eslint-disable-line react-hooks/exhaustive-deps

  const clock = useSharedValue(0);
  const bx = useSharedValue(start.x);
  const by = useSharedValue(start.y);
  const bs = useSharedValue(start.scale);
  const ang = useSharedValue(0);
  const slot = useSharedValue(layers.length);
  const shadow = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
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
  const cb = useRef({ onResult, onLaunch });
  cb.current = { onResult, onLaunch };
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 0;
      last = now;
      clockRef.current += dt;
      clock.value = clockRef.current;
      const s = sim.current;
      if (s && !s.result) {
        // fixed physics steps: the same throw lands the same on every phone, whatever its frame rate
        acc.current += dt;
        while (acc.current >= PHYS_DT && !s.result) {
          acc.current -= PHYS_DT;
          step(s, PHYS_DT, level, (e) =>
            hitFeedback(e, e === 'in' && !s.rimTouched && !s.binTouched && !s.floorTouched && s.thingsTouched === 0),
          );
        }
        const T = s.t0 + s.t;
        const q = project(cam, s.p.x, s.p.y, s.p.z);
        bx.value = q.x;
        by.value = q.y;
        bs.value = ballScale(BALL_CM * q.s);
        ang.value = s.angle;
        let k = 0;
        for (const L of layers) if (ballInFront(L, level, s.p, T)) k++;
        slot.value = k;
        const g = groundUnder(level, s.p, T);
        const c = project(cam, s.p.x, g, s.p.z);
        const w = BALL_CM * 2.2 * c.s;
        const hgt = Math.max(0.2, ((CAM_Y - g) / s.p.z) * 0.9);
        shadow.value = {
          x: c.x - w / 2,
          y: c.y - (w * hgt) / 2,
          width: w,
          height: w * hgt,
        };
        shadowOpacity.value = 0.28 * (1 - Math.min(0.85, (s.p.y - g - BALL_CM) / 220));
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
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => canAimRef.current,
        onMoveShouldSetPanResponder: () => canAimRef.current,
        onPanResponderMove: (_, g) => {
          if (!canAimRef.current) return;
          const dx = Math.max(-160, Math.min(160, g.dx));
          const dy = Math.max(0, Math.min(MAX_PULL, g.dy));
          pull.current = { dx, dy };
          bx.value = start.x + dx * 0.12;
          by.value = start.y + dy * 0.16;
          if (dy > 12) {
            const v = pullToVelocity(dx, dy, level.elevation);
            aimPts.value = aimDots(level, v, clockRef.current).map((p) => {
              const q = project(cam, p.x, p.y, p.z);
              return {
                x: q.x,
                y: q.y,
                r: Math.max(2.4, Math.min(6, q.s * 1.3)),
              };
            });
          } else aimPts.value = [];
        },
        // the system took the touch away (a call, a gesture): put the ball back, throw nothing
        onPanResponderTerminate: () => {
          pull.current = { dx: 0, dy: 0 };
          aimPts.value = [];
          if (!canAimRef.current) return;
          bx.value = withTiming(start.x, { duration: 150 });
          by.value = withTiming(start.y, { duration: 150 });
        },
        onPanResponderRelease: () => {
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
          sim.current = launch(pullToVelocity(dx, dy, level.elevation), clockRef.current);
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
  const slotProps = {
    slot,
    bx,
    by,
    bs,
    ang,
    shadow,
    shadowOpacity,
    visible: active,
  };
  const binLayer = layers.find((L) => L.kind === 'binFront');

  return (
    <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
      <Canvas style={StyleSheet.absoluteFill}>
        <NotebookBackground W={W} H={H} />
        <RoomView art={room} level={level} font={font} />
        {fans.map((f, i) => (
          <FanView key={i} art={f} clock={clock} />
        ))}
        {layers.map((L, i) => (
          <Group key={i}>
            <BallSlot k={i} {...slotProps}>
              {ball}
            </BallSlot>
            {L.kind === 'box' ? (
              <Moving motion={L.box.move} z={L.box.c.z} clock={clock} cam={cam}>
                <BoxView art={L.art} font={font} />
              </Moving>
            ) : (
              <Moving motion={bin.move} z={bin.z} clock={clock} cam={cam}>
                {L.kind === 'binBack' ? <BinBackView art={L.art} /> : <BinFrontView art={L.art} />}
              </Moving>
            )}
          </Group>
        ))}
        {/* the bin is hidden behind something: show where it is */}
        {level.binHidden && binLayer && binLayer.kind === 'binFront' && (
          <Moving motion={bin.move} z={bin.z} clock={clock} cam={cam}>
            <BinMarker art={binLayer.art} clock={clock} font={font} />
          </Moving>
        )}
        <BallSlot k={layers.length} {...slotProps}>
          {ball}
        </BallSlot>
        <Path path={dotsPath} color={colors.ink} opacity={0.8} />
      </Canvas>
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
  ang,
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
  ang: SharedValue<number>;
  shadow: SharedValue<{ x: number; y: number; width: number; height: number }>;
  shadowOpacity: SharedValue<number>;
  visible: boolean;
  children: React.ReactNode;
}) {
  const transform = useDerivedValue(() =>
    visible && slot.value === k
      ? [{ translateX: bx.value }, { translateY: by.value }, { scale: bs.value }, { rotate: ang.value }]
      : [{ scale: 0 }],
  );
  const op = useDerivedValue(() => (visible && slot.value === k ? shadowOpacity.value : 0));
  return (
    <Group>
      <Oval rect={shadow} color="black" opacity={op} />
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
