/**
 * 🎯 Slingshot: side view. Pull back (anywhere on the screen) and let go.
 * Walls, springboards, bumpers, fans, elevators, spinners and portals.
 */
import { Canvas, Group, Skia } from '@shopify/react-native-skia';
import React, { useEffect, useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { buzz, play } from '../../lib/sfx';
import { Arena, ArenaProps, hitFeedback } from '../shared/arena';
import { BALL_R } from '../shared/ball';
import { offset } from '../shared/motion';
import { useBallView } from '../shared/PaperBall';
import { AimDots, Backdrop } from '../shared/Sprite';
import { softRect, SoftShadow } from '../shared/Still';
import { slingLevelFor } from './levels';
import { aimDots, BALL, clampPull, FLOOR, isSwish, isTrickShot, launch, pullToVelocity, Sim, step } from './physics';
import { BinHalf, BumperView, fit, FanView, isAlive, PortalView, slingArt, SUN, useBinTransform, useSlingshot, WallView } from './scene';

const BALL_SCALE = BALL / (BALL_R * 1.05); // in world units
const PULL_SHOW = 0.35; // how far the ball follows your finger

const SHADE = softRect(0, 0, BALL * 2, BALL * 2);

const PHYS_DT = 1 / 120;

function describe(streak: number, W: number, H: number) {
  const level = slingLevelFor(streak);
  const { k, ox, oy } = fit(W, H);
  return {
    n: level.n,
    name: level.name,
    start: {
      x: ox + level.sling.x * k,
      y: oy + level.sling.y * k,
      scale: BALL_SCALE * k,
    },
  };
}

function SlingView({ streak, W, H, active, canAim, resetKey, ball, binTop, onLaunch, onResult }: ArenaProps) {
  const level = useMemo(() => slingLevelFor(streak), []); // eslint-disable-line react-hooks/exhaustive-deps
  const { k, ox, oy } = useMemo(() => fit(W, H), []); // eslint-disable-line react-hooks/exhaustive-deps
  const alive = useMemo(() => isAlive(level), [level]);
  const bin = level.bin;
  const home = level.sling;

  const clock = useSharedValue(0);
  const bx = useSharedValue(home.x);
  const by = useSharedValue(home.y);
  const ang = useSharedValue(0);
  const view = useBallView(ang);
  const pulling = useSharedValue(0);
  const aimPts = useSharedValue<{ x: number; y: number }[]>([]);
  const sling = useSlingshot(home.x, home.y, bx, by, pulling);
  const binTransform = useBinTransform(level, clock);

  useDerivedValue(() => {
    const o = offset(bin.move, clock.value);
    binTop.value = {
      x: ox + (bin.x + o.x) * k,
      y: oy + (bin.floorY - bin.h + o.y) * k,
    };
  });

  // back to the slingshot (after a retry)
  const sim = useRef<Sim | null>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    sim.current = null;
    const e = { duration: 500, easing: Easing.inOut(Easing.cubic) };
    bx.value = withTiming(home.x, e);
    by.value = withTiming(home.y, e);
    ang.value = withTiming(ang.value + Math.PI * 2, e);
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // clock + flight
  const clockRef = useRef(0);
  const acc = useRef(0);
  const before = useRef({ x: 0, y: 0, angle: 0 }); // one physics step ago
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
          before.current = { x: s.x, y: s.y, angle: s.angle };
          step(s, PHYS_DT, level, (e) =>
            hitFeedback(e, e === 'in' && !s.rimTouched && !s.binTouched && !s.floorTouched && s.thingsTouched === 0),
          );
        }
        // the screen rarely refreshes exactly on a physics step: show the ball where it is in between
        const o = before.current;
        const jumped = Math.hypot(s.x - o.x, s.y - o.y) > 40; // through a portal
        const u = s.result || jumped ? 1 : acc.current / PHYS_DT;
        bx.value = o.x + (s.x - o.x) * u;
        by.value = o.y + (s.y - o.y) * u;
        ang.value = o.angle + (s.angle - o.angle) * u;
        if (s.result) cb.current.onResult(s.result === 'miss' ? 'miss' : isSwish(s) ? 'swish' : isTrickShot(s) ? 'trick' : 'in');
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // pull back and let go
  const canAimRef = useRef(canAim);
  canAimRef.current = canAim;
  const pull = useRef({ x: 0, y: 0 });
  const showPull = () => {
    pulled.current = false;
    const p = pull.current;
    pulling.value = 1;
    bx.value = home.x + p.x * PULL_SHOW;
    by.value = home.y + p.y * PULL_SHOW;
    aimPts.value = Math.hypot(p.x, p.y) > 10 ? aimDots(level, pullToVelocity(p.x, p.y), clockRef.current) : [];
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => canAimRef.current,
        onMoveShouldSetPanResponder: () => canAimRef.current,
        onPanResponderMove: (_, g) => {
          if (!canAimRef.current) return;
          pull.current = clampPull(g.dx / k, g.dy / k);
          pulled.current = true; // drawn once per frame, however fast the touches come in
        },
        // the system took the touch away (a call, a gesture): put the ball back, throw nothing
        onPanResponderTerminate: () => {
          pulled.current = false;
          pull.current = { x: 0, y: 0 };
          pulling.value = 0;
          aimPts.value = [];
          if (!canAimRef.current) return;
          bx.value = withTiming(home.x, { duration: 150 });
          by.value = withTiming(home.y, { duration: 150 });
        },
        onPanResponderRelease: () => {
          pulled.current = false;
          if (!canAimRef.current) return;
          const p = pull.current;
          pull.current = { x: 0, y: 0 };
          pulling.value = 0;
          aimPts.value = [];
          if (Math.hypot(p.x, p.y) < 12) {
            bx.value = withTiming(home.x, { duration: 150 });
            by.value = withTiming(home.y, { duration: 150 });
            return;
          }
          acc.current = 0;
          const s = launch(level, pullToVelocity(p.x, p.y), clockRef.current);
          sim.current = s;
          before.current = { x: s.x, y: s.y, angle: s.angle };
          play('whoosh', 0.7);
          buzz.light();
          cb.current.onLaunch();
        },
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const ballTransform = useDerivedValue(() =>
    active ? [{ translateX: bx.value }, { translateY: by.value }, { scale: BALL_SCALE }] : [{ scale: 0 }],
  );
  const ballShadow = useDerivedValue<number>(() => (active ? 0.36 : 0));
  const shadow = useDerivedValue(() => ({ x: bx.value + SUN.x - SHADE.width / 2, y: by.value + SUN.y - SHADE.height / 2, width: SHADE.width, height: SHADE.height }));
  const dotsPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const pts = aimPts.value;
    for (let i = 0; i < pts.length; i++) p.addCircle(pts[i].x, pts[i].y, 5 - i);
    return p.build();
  });

  // the scenery only has to be put together again when one of these changes, not at every tap or message
  const scene = useMemo(
    () => (
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={[{ translateX: ox }, { translateY: oy }, { scale: k }]}>
          <Backdrop art={slingArt(level).bg} color={level.tint} view={{ x: -ox / k, y: -oy / k, width: W / k, height: H / k }} />
          {level.portals.map((p, i) => (
            <PortalView key={'p' + i} p={p} clock={clock} />
          ))}
          {level.fans.map((f, i) => (
            <FanView key={'f' + i} f={f} clock={clock} />
          ))}
          {/* the ball's shadow on the wall behind it */}
          <Group clip={{ x: -ox / k, y: -oy / k, width: W / k, height: FLOOR - 4 + oy / k }}>
            <SoftShadow rect={shadow} opacity={ballShadow} />
          </Group>
          {sling.back}
          <Group transform={binTransform}>
            <BinHalf level={level} side="binBack" />
          </Group>
          <Group transform={ballTransform}>{ball(view)}</Group>
          <Group transform={binTransform}>
            <BinHalf level={level} side="binFront" />
          </Group>
          {level.walls.map((w, i) => (
            <WallView key={'w' + i} w={w} i={i} level={level} clock={clock} />
          ))}
          {level.bumpers.map((b, i) => (
            <BumperView key={'b' + i} b={b} i={i} level={level} clock={clock} />
          ))}
          {sling.front}
          <AimDots path={dotsPath} />
        </Group>
      </Canvas>
    ),
    [active, ball], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
      {scene}
    </View>
  );
}

export const SlingArena: Arena = {
  id: 'sling',
  label: '🎯 Slingshot',
  describe,
  View: SlingView,
};
