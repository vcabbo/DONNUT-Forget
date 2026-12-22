/**
 * 🎯 Slingshot: side view. Pull back (anywhere on the screen) and let go.
 * Walls, springboards, bumpers, fans, elevators, spinners and portals.
 */
import { Canvas, Group, Path, Skia } from '@shopify/react-native-skia';
import React, { useEffect, useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { buzz, play } from '../../lib/sfx';
import { colors } from '../../lib/theme';
import { Arena, ArenaProps, hitFeedback } from '../shared/arena';
import { BALL_R } from '../shared/ball';
import { offset } from '../shared/motion';
import { NotebookBackground } from '../shared/NotebookBackground';
import { slingLevelFor } from './levels';
import { aimDots, BALL, clampPull, isSwish, isTrickShot, launch, pullToVelocity, Sim, step } from './physics';
import { BumperView, fit, FanView, Ground, makeBinPaths, PortalView, useBinTransform, useSlingshot, WallView } from './scene';

const BALL_SCALE = BALL / (BALL_R * 1.05); // in world units
const PULL_SHOW = 0.35; // how far the ball follows your finger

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
  const bin = level.bin;
  const binArt = useMemo(() => makeBinPaths(bin.topW, bin.botW, bin.h), [bin]);
  const home = level.sling;

  const clock = useSharedValue(0);
  const bx = useSharedValue(home.x);
  const by = useSharedValue(home.y);
  const ang = useSharedValue(0);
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
        bx.value = s.x;
        by.value = s.y;
        ang.value = s.angle;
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
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => canAimRef.current,
        onMoveShouldSetPanResponder: () => canAimRef.current,
        onPanResponderMove: (_, g) => {
          if (!canAimRef.current) return;
          const p = clampPull(g.dx / k, g.dy / k);
          pull.current = p;
          pulling.value = 1;
          bx.value = home.x + p.x * PULL_SHOW;
          by.value = home.y + p.y * PULL_SHOW;
          aimPts.value = Math.hypot(p.x, p.y) > 10 ? aimDots(level, pullToVelocity(p.x, p.y), clockRef.current) : [];
        },
        // the system took the touch away (a call, a gesture): put the ball back, throw nothing
        onPanResponderTerminate: () => {
          pull.current = { x: 0, y: 0 };
          pulling.value = 0;
          aimPts.value = [];
          if (!canAimRef.current) return;
          bx.value = withTiming(home.x, { duration: 150 });
          by.value = withTiming(home.y, { duration: 150 });
        },
        onPanResponderRelease: () => {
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
          sim.current = launch(level, pullToVelocity(p.x, p.y), clockRef.current);
          play('whoosh', 0.7);
          buzz.light();
          cb.current.onLaunch();
        },
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const ballTransform = useDerivedValue(() =>
    active ? [{ translateX: bx.value }, { translateY: by.value }, { scale: BALL_SCALE }, { rotate: ang.value }] : [{ scale: 0 }],
  );
  const dotsPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const pts = aimPts.value;
    for (let i = 0; i < pts.length; i++) p.addCircle(pts[i].x, pts[i].y, 5 - i);
    return p.build();
  });

  return (
    <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
      <Canvas style={StyleSheet.absoluteFill}>
        <NotebookBackground W={W} H={H} />
        <Group transform={[{ translateX: ox }, { translateY: oy }, { scale: k }]}>
          <Ground />
          {level.fans.map((f, i) => (
            <FanView key={'f' + i} f={f} clock={clock} />
          ))}
          {level.portals.map((p, i) => (
            <PortalView key={'p' + i} p={p} clock={clock} />
          ))}
          {sling.back}
          <Group transform={binTransform}>
            <Path path={binArt.inside} color="#5E6170" />
            <Path path={binArt.rimBack} style="stroke" strokeWidth={3} color={colors.ink} strokeCap="round" />
          </Group>
          <Group transform={ballTransform}>{ball}</Group>
          <Group transform={binTransform}>
            <Path path={binArt.body} color="#C9CED8" />
            <Path path={binArt.ribs} style="stroke" strokeWidth={1.3} color="rgba(34,52,143,0.45)" strokeCap="round" />
            <Path path={binArt.outline} style="stroke" strokeWidth={2.6} color={colors.ink} strokeCap="round" />
            <Path path={binArt.rimFront} style="stroke" strokeWidth={3.4} color={colors.ink} strokeCap="round" />
          </Group>
          {level.walls.map((w, i) => (
            <WallView key={'w' + i} w={w} i={i} clock={clock} />
          ))}
          {level.bumpers.map((b, i) => (
            <BumperView key={'b' + i} b={b} clock={clock} />
          ))}
          {sling.front}
          <Path path={dotsPath} color={colors.ink} opacity={0.8} />
        </Group>
      </Canvas>
    </View>
  );
}

export const SlingArena: Arena = {
  id: 'sling',
  label: '🎯 Slingshot',
  describe,
  View: SlingView,
};
