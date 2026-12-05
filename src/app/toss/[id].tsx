/**
 * The best part: the finished list crumples into a paper ball and you throw it in the bin.
 * 10 rooms in 3D (see game/levels.ts), harder every hit.
 * Phases: loading → page → crumple → ready → aim → flying → hit | miss → (videos → aim) | lost
 */
import { Canvas, Group, Line as SkLine, Oval, Path, Rect, SkImage, Skia, useFont, vec } from '@shopify/react-native-skia';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Easing, SharedValue, useDerivedValue, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HandBox, HandButton } from '../../components/Paper';
import { AdBreak } from '../../game/AdBreak';
import { CONFETTI_COLORS, confettiPaths, makeConfetti, renderPage, TEX_SCALE } from '../../game/art';
import { crumpleFrame, makeMesh } from '../../game/crumple';
import { levelFor } from '../../game/levels';
import { MeshView } from '../../game/MeshView';
import {
  aimDots,
  BALL_CM,
  BALL_R,
  CAM_Y,
  isSwish,
  isTrickShot,
  launch,
  makeCam,
  MAX_PULL,
  offset,
  project,
  pullToVelocity,
  Sim,
  SimEvent,
  START,
  step,
} from '../../game/physics';
import {
  ballInFront,
  BinBackView,
  BinFrontView,
  BoxView,
  buildFan,
  buildLayers,
  buildRoom,
  FanView,
  groundUnder,
  Moving,
  RoomView,
} from '../../game/scene';
import { retryCost } from '../../lib/ads';
import { buzz, play } from '../../lib/sfx';
import { useStore } from '../../lib/store';
import { colors, fonts } from '../../lib/theme';
import { ShoppingList } from '../../lib/types';

type Phase = 'loading' | 'page' | 'crumple' | 'ready' | 'aim' | 'flying' | 'hit' | 'miss' | 'ads' | 'lost';

export default function TossScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const live = store.state.lists.find((l) => l.id === id);
  // freeze the list: it leaves the store when the game ends
  const [list] = useState<ShoppingList | undefined>(live);
  if (!list) {
    return (
      <View style={[styles.fill, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paperWhite }]}>
        <Text style={styles.big}>Nothing to throw 🍩</Text>
        <HandButton label="Back" onPress={() => router.back()} />
      </View>
    );
  }
  return <Game list={list} streak={store.state.game.streak} best={store.state.game.best} />;
}

function Game({ list, streak, best }: { list: ShoppingList; streak: number; best: number }) {
  const store = useStore();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const titleFont = useFont(require('@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'), 32);
  const itemFont = useFont(require('@expo-google-fonts/caveat/400Regular/Caveat_400Regular.ttf'), 25);
  const labelFont = useFont(require('@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'), 26);

  // the room
  const level = useMemo(() => levelFor(streak), []); // eslint-disable-line react-hooks/exhaustive-deps
  const cam = useMemo(() => makeCam(W, H), []); // eslint-disable-line react-hooks/exhaustive-deps
  const room = useMemo(() => buildRoom(level, cam), [level, cam]);
  const layers = useMemo(() => buildLayers(level, cam), [level, cam]);
  const fans = useMemo(() => level.fans.map((f) => buildFan(f, level, cam)), [level, cam]);
  const start = useMemo(() => project(cam, START.x, START.y, START.z), [cam]);
  const ballScaleAt = (s: number) => (BALL_CM * s) / (BALL_R * 1.05);
  const startScale = ballScaleAt(start.s);

  // the page
  const pw = Math.min(W - 56, 320);
  const ph = Math.round(Math.min(pw * 1.3, H * 0.5));
  const pageCX = W / 2;
  const pageCY = insets.top + 100 + ph / 2;

  const mesh = useMemo(() => makeMesh(list.id, pw, ph, BALL_R * 1.12, TEX_SCALE), [list.id, pw, ph]);
  const textures = useMemo(() => mesh.texX.map((x, i) => vec(x, mesh.texY[i])), [mesh]);
  const confetti = useMemo(() => makeConfetti(list.id), [list.id]);

  const [phase, setPhase] = useState<Phase>('loading');
  const [tex, setTex] = useState<SkImage | null>(null);
  const [misses, setMisses] = useState(0);
  const [shot, setShot] = useState<'swish' | 'trick' | 'in'>('in');
  const phaseRef = useRef<Phase>('loading');
  const go = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  // animated values (read by Skia on the UI thread)
  const clock = useSharedValue(0);
  const crumple = useSharedValue(0);
  const bx = useSharedValue(pageCX);
  const by = useSharedValue(pageCY);
  const bs = useSharedValue(1);
  const ang = useSharedValue(0);
  const slot = useSharedValue(layers.length);
  const shadow = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
  const shadowOpacity = useSharedValue(0);
  const confT = useSharedValue(0);
  const aimPts = useSharedValue<{ x: number; y: number; r: number }[]>([]);

  // 1. paint the page into a texture
  useEffect(() => {
    if (!titleFont || !itemFont || tex) return;
    renderPage(list, pw, ph, titleFont, itemFont).then((img) => {
      setTex(img);
      go('page');
    });
  }, [titleFont, itemFont, tex, list, pw, ph, go]);

  // 2. hold the page a moment, then crumple it (timers live until unmount)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const toHand = (ms: number) => {
    slot.value = layers.length;
    shadowOpacity.value = 0;
    bx.value = withTiming(start.x, { duration: ms, easing: Easing.inOut(Easing.cubic) });
    by.value = withTiming(start.y, { duration: ms, easing: Easing.inOut(Easing.cubic) });
    bs.value = withTiming(startScale, { duration: ms, easing: Easing.inOut(Easing.cubic) });
    ang.value = withTiming(ang.value + Math.PI * 2, { duration: ms });
  };
  const started = useRef(false);
  useEffect(() => {
    if (phase !== 'page' || started.current) return;
    started.current = true;
    crumple.value = 0.0001; // first frame of the mesh
    later(650, () => {
      go('crumple');
      play('crumple');
      buzz.medium();
      later(450, () => buzz.medium());
      later(850, () => buzz.heavy());
      crumple.value = withSequence(
        withTiming(0.38, { duration: 380, easing: Easing.out(Easing.quad) }),
        withDelay(70, withTiming(0.7, { duration: 330, easing: Easing.out(Easing.quad) })),
        withDelay(70, withTiming(1, { duration: 360, easing: Easing.out(Easing.quad) })),
      );
      // 3. the ball comes to your hand
      later(1300, () => {
        go('ready');
        toHand(560);
        later(580, () => go('aim'));
      });
    });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // game clock: moves things around, runs the physics while the ball flies
  const sim = useRef<Sim | null>(null);
  const clockRef = useRef(0);
  const finish = useRef<(s: Sim) => void>(() => {});
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const onEvent = (e: SimEvent) => {
      const s = sim.current;
      if (e === 'rim') {
        play('rim', 0.9);
        buzz.medium();
      } else if (e === 'bin' || e === 'box' || e === 'wall') {
        play('thud', e === 'bin' ? 0.45 : 0.6);
        buzz.light();
      } else if (e === 'boing') {
        play('pop', 0.7);
        buzz.medium();
      } else if (e === 'floor') {
        play('thud', 0.8);
        buzz.light();
      } else if (e === 'in' && s) {
        const clean = !s.rimTouched && !s.binTouched && !s.floorTouched && s.thingsTouched === 0;
        play('swish', clean ? 1 : 0.35);
      }
    };
    const loop = (now: number) => {
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 0;
      last = now;
      const p = phaseRef.current;
      if (p !== 'hit' && p !== 'lost') {
        clockRef.current += dt;
        clock.value = clockRef.current;
      }
      const s = sim.current;
      if (p === 'flying' && s && !s.result) {
        step(s, dt, level, onEvent);
        const T = s.t0 + s.t;
        const q = project(cam, s.p.x, s.p.y, s.p.z);
        bx.value = q.x;
        by.value = q.y;
        bs.value = ballScaleAt(q.s);
        ang.value = s.angle;
        let k = 0;
        for (const L of layers) if (ballInFront(L, level, s.p, T)) k++;
        slot.value = k;
        const g = groundUnder(level, s.p, T);
        const c = project(cam, s.p.x, g, s.p.z);
        const w = BALL_CM * 2.2 * c.s;
        const hgt = Math.max(0.2, ((CAM_Y - g) / s.p.z) * 0.9);
        shadow.value = { x: c.x - w / 2, y: c.y - (w * hgt) / 2, width: w, height: w * hgt };
        shadowOpacity.value = 0.28 * (1 - Math.min(0.85, (s.p.y - g - BALL_CM) / 220));
        if (s.result) finish.current(s);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  finish.current = (s: Sim) => {
    if (s.result === 'hit') {
      setShot(isSwish(s) ? 'swish' : isTrickShot(s) ? 'trick' : 'in');
      go('hit');
      later(isSwish(s) ? 380 : 220, () => {
        play('pop');
        buzz.success();
        confT.value = 0;
        confT.value = withTiming(3.4, { duration: 3400, easing: Easing.linear });
      });
    } else {
      buzz.error();
      setMisses((m) => m + 1);
      go('miss');
    }
  };

  // aiming: drag down anywhere (more = harder), sideways to aim, let go to throw
  const pull = useRef({ dx: 0, dy: 0 });
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => phaseRef.current === 'aim',
        onMoveShouldSetPanResponder: () => phaseRef.current === 'aim',
        onPanResponderMove: (_, g) => {
          if (phaseRef.current !== 'aim') return;
          const dx = Math.max(-160, Math.min(160, g.dx));
          const dy = Math.max(0, Math.min(MAX_PULL, g.dy));
          pull.current = { dx, dy };
          bx.value = start.x + dx * 0.12;
          by.value = start.y + dy * 0.16;
          if (dy > 12) {
            const v = pullToVelocity(dx, dy, level.elevation);
            aimPts.value = aimDots(level, v, clockRef.current).map((p) => {
              const q = project(cam, p.x, p.y, p.z);
              return { x: q.x, y: q.y, r: Math.max(2.4, Math.min(6, q.s * 1.3)) };
            });
          } else aimPts.value = [];
        },
        onPanResponderRelease: () => {
          if (phaseRef.current !== 'aim') return;
          const { dx, dy } = pull.current;
          aimPts.value = [];
          pull.current = { dx: 0, dy: 0 };
          if (dy < 14) {
            bx.value = withTiming(start.x, { duration: 150 });
            by.value = withTiming(start.y, { duration: 150 });
            return;
          }
          sim.current = launch(pullToVelocity(dx, dy, level.elevation), clockRef.current);
          play('whoosh', 0.7);
          buzz.light();
          go('flying');
        },
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const backToHand = () => {
    sim.current = null;
    toHand(500);
    later(520, () => go('aim'));
  };

  const tries = misses + (phase === 'hit' ? 1 : 0);
  const done = (hit: boolean) => {
    store.finishThrow(list.id, { hit, swish: hit && shot === 'swish', tries: Math.max(1, tries) });
    router.dismissTo('/');
  };

  // auto-continue after the celebration
  useEffect(() => {
    if (phase !== 'hit') return;
    const t = setTimeout(() => done(true), 4200);
    return () => clearTimeout(t);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- derived drawing values
  const frame = useDerivedValue(() => crumpleFrame(mesh, crumple.value), [mesh]);
  const verts = useDerivedValue(() => frame.value.vertices);
  const cols = useDerivedValue(() => frame.value.colors);
  const dotsPath = useDerivedValue(() => {
    const p = pathMake();
    const pts = aimPts.value;
    for (let i = 0; i < pts.length; i++) p.addCircle(pts[i].x, pts[i].y, pts[i].r);
    return p.build();
  });
  const bin = level.bin;
  const confOrigin = useDerivedValue(() => {
    const o = offset(bin.move, clock.value);
    const q = project(cam, bin.x + o.x, bin.baseY + bin.h + o.y, bin.z + o.z);
    return { x: q.x, y: q.y };
  });
  const confettiLayers = CONFETTI_COLORS.map((_, ci) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useDerivedValue(() => confettiPaths(confetti, confT.value, confOrigin.value.x, confOrigin.value.y, ci)),
  );
  const confOpacity = useDerivedValue(() => (confT.value > 2.6 ? Math.max(0, 1 - (confT.value - 2.6) / 0.8) : 1));

  const pageUp = phase === 'loading' || phase === 'page' || phase === 'crumple';
  const cost = retryCost(misses);

  const Ball = tex ? <MeshView vertices={verts} colors={cols} textures={textures} image={tex} /> : null;
  const slotProps = { slot, bx, by, bs, ang, shadow, shadowOpacity };

  return (
    <View style={styles.fill} {...pan.panHandlers}>
      <Canvas style={StyleSheet.absoluteFill}>
        {/* a notebook page… */}
        <Rect x={0} y={0} width={W} height={H} color={colors.paperWhite} />
        {Array.from({ length: Math.ceil(H / 34) }, (_, i) => (
          <SkLine key={i} p1={vec(0, 20 + i * 34)} p2={vec(W, 20 + i * 34)} color="rgba(120,170,200,0.22)" strokeWidth={1} />
        ))}
        {/* …with a room doodled on it */}
        <RoomView art={room} level={level} font={labelFont} />
        {fans.map((f, i) => (
          <FanView key={i} art={f} clock={clock} />
        ))}

        {layers.map((L, i) => (
          <Group key={i}>
            <BallSlot k={i} {...slotProps}>
              {Ball}
            </BallSlot>
            {L.kind === 'box' ? (
              <Moving motion={L.box.move} z={L.box.c.z} clock={clock} cam={cam}>
                <BoxView art={L.art} font={labelFont} />
              </Moving>
            ) : (
              <Moving motion={bin.move} z={bin.z} clock={clock} cam={cam}>
                {L.kind === 'binBack' ? <BinBackView art={L.art} /> : <BinFrontView art={L.art} />}
              </Moving>
            )}
          </Group>
        ))}

        {/* the page before it's crumpled */}
        {pageUp && phase !== 'crumple' && (
          <Rect x={pageCX - pw / 2 + 4} y={pageCY - ph / 2 + 6} width={pw} height={ph} color="rgba(0,0,0,0.12)" />
        )}
        <BallSlot k={layers.length} {...slotProps}>
          {Ball}
        </BallSlot>

        <Path path={dotsPath} color={colors.ink} opacity={0.8} />

        {confettiLayers.map((p, i) => (
          <Path key={i} path={p} color={CONFETTI_COLORS[i]} opacity={confOpacity} />
        ))}
      </Canvas>

      {/* HUD */}
      <View pointerEvents="box-none" style={[styles.hud, { top: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} disabled={phase === 'flying' || phase === 'hit'}>
          <Text style={styles.later}>{phase === 'hit' ? '' : '✕ later'}</Text>
        </Pressable>
        <HandBox seed="streak" fill="#FFF3C4" style={styles.streak}>
          <Text style={styles.streakText}>🔥 {streak + (phase === 'hit' ? 1 : 0)}</Text>
          <Text style={styles.bestText}>best {Math.max(best, streak + (phase === 'hit' ? 1 : 0))}</Text>
        </HandBox>
      </View>

      {phase === 'page' && <Text style={[styles.banner, { top: insets.top + 56 }]}>All done! ✓</Text>}
      {phase === 'crumple' && <Text style={[styles.banner, { top: insets.top + 56 }]}>*crunch crunch*</Text>}
      {(phase === 'ready' || phase === 'aim' || phase === 'flying') && (
        <View pointerEvents="none" style={[styles.levelBox, { top: insets.top + 12 }]}>
          <Text style={styles.level}>Level {level.n}</Text>
          <Text style={styles.levelName}>
            {level.name}
            {misses ? `  ·  try ${misses + 1}` : ''}
          </Text>
        </View>
      )}

      {phase === 'hit' && (
        <View pointerEvents="box-none" style={[styles.center, { top: H * 0.14 }]}>
          <Text style={styles.hitText}>{shot === 'swish' ? 'SWISH! 🏀' : shot === 'trick' ? 'Trick shot! ✨' : 'In the bin!'}</Text>
          <Text style={styles.sub}>🔥 streak {streak + 1}</Text>
          <HandButton label="Next ✓" big onPress={() => done(true)} style={{ marginTop: 12 }} />
        </View>
      )}

      {phase === 'miss' && (
        <View style={[styles.center, { top: H * 0.16 }]}>
          <HandBox seed={'miss' + misses} fill={colors.paperWhite} strokeWidth={2.4} style={styles.card}>
            <Text style={styles.missText}>Missed!</Text>
            {cost !== null ? (
              <>
                <Text style={styles.sub}>
                  {streak > 0 ? `Keep your 🔥 ${streak} streak:` : 'Want another go?'}
                  {'\n'}watch {cost} video{cost > 1 ? 's' : ''} to throw again
                </Text>
                <Text style={styles.small}>{misses < 3 ? `${3 - misses} more chance${3 - misses > 1 ? 's' : ''} after this` : 'last chance!'}</Text>
                <HandButton label={`📺 Watch ${cost} & retry`} big onPress={() => go('ads')} style={{ marginTop: 8 }} />
                <HandButton label="Give up" onPress={() => go('lost')} color={colors.inkSoft} />
              </>
            ) : (
              <>
                <Text style={styles.sub}>No more tries…</Text>
                <HandButton label="OK" big onPress={() => go('lost')} />
              </>
            )}
          </HandBox>
        </View>
      )}

      {phase === 'lost' && (
        <View style={[styles.center, { top: H * 0.16 }]}>
          <HandBox seed="lost" fill={colors.paperWhite} strokeWidth={2.4} style={styles.card}>
            <Text style={styles.missText}>{streak > 0 ? 'Streak lost 💔' : 'Oh well!'}</Text>
            <Text style={styles.sub}>You picked the paper up{'\n'}and put it in the trash.</Text>
            <HandButton label="OK" big onPress={() => done(false)} />
          </HandBox>
        </View>
      )}

      {phase === 'ads' && cost !== null && <AdBreak count={cost} onDone={backToHand} onCancel={() => go('lost')} />}
    </View>
  );
}

/** The ball (and its shadow) is drawn in one of these, between the things it is behind and in front of. */
function BallSlot({
  k,
  slot,
  bx,
  by,
  bs,
  ang,
  shadow,
  shadowOpacity,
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
  children: React.ReactNode;
}) {
  const transform = useDerivedValue(() =>
    slot.value === k ? [{ translateX: bx.value }, { translateY: by.value }, { scale: bs.value }, { rotate: ang.value }] : [{ scale: 0 }],
  );
  const op = useDerivedValue(() => (slot.value === k ? shadowOpacity.value : 0));
  return (
    <Group>
      <Oval rect={shadow} color="black" opacity={op} />
      <Group transform={transform}>{children}</Group>
    </Group>
  );
}

// Skia path factory usable inside worklets
function pathMake() {
  'worklet';
  return Skia.PathBuilder.Make();
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.paperWhite },
  hud: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  later: { fontFamily: fonts.handBold, fontSize: 24, color: colors.inkSoft, paddingTop: 8 },
  streak: { paddingHorizontal: 14, paddingVertical: 4, alignItems: 'center', transform: [{ rotate: '2deg' }] },
  streakText: { fontFamily: fonts.handBold, fontSize: 30, color: colors.danger },
  bestText: { fontFamily: fonts.print, fontSize: 13, color: colors.inkSoft, marginTop: -4 },
  banner: { position: 'absolute', alignSelf: 'center', fontFamily: fonts.handBold, fontSize: 36, color: colors.ink },
  levelBox: { position: 'absolute', alignSelf: 'center', alignItems: 'center' },
  level: { fontFamily: fonts.handBold, fontSize: 28, color: colors.ink, lineHeight: 30 },
  levelName: { fontFamily: fonts.hand, fontSize: 21, color: colors.inkSoft },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 24 },
  hitText: { fontFamily: fonts.handBold, fontSize: 64, color: colors.frostingDark, transform: [{ rotate: '-5deg' }] },
  missText: { fontFamily: fonts.handBold, fontSize: 46, color: colors.danger },
  sub: { fontFamily: fonts.print, fontSize: 20, color: colors.ink, textAlign: 'center' },
  small: { fontFamily: fonts.print, fontSize: 15, color: colors.inkSoft },
  card: { padding: 22, alignItems: 'center', gap: 8, width: '100%', maxWidth: 360 },
  big: { fontFamily: fonts.handBold, fontSize: 36, color: colors.ink, marginBottom: 12 },
});
