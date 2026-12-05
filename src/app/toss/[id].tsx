/**
 * The best part: the finished list crumples into a paper ball and you throw it in the bin.
 * Phases: loading → page → crumple → aim → flying → hit | miss → (videos → aim) | lost
 */
import {
  Canvas,
  Group,
  Line as SkLine,
  Oval,
  Path,
  Rect,
  SkImage,
  Skia,
  Text as SkText,
  useFont,
  vec,
} from '@shopify/react-native-skia';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Donut } from '../../components/Donut';
import { HandBox, HandButton } from '../../components/Paper';
import { AdBreak } from '../../game/AdBreak';
import {
  CONFETTI_COLORS,
  confettiPaths,
  floorLine,
  makeBinPaths,
  makeConfetti,
  renderPage,
  TEX_SCALE,
  windArrow,
} from '../../game/art';
import { crumpleFrame, makeMesh } from '../../game/crumple';
import { MeshView } from '../../game/MeshView';
import {
  BALL_R,
  binAt,
  isSwish,
  launch,
  makeLevel,
  MAX_PULL,
  predict,
  pullToVelocity,
  Sim,
  SimEvent,
  step,
} from '../../game/physics';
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
  const hudFont = useFont(require('@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'), 22);

  const level = useMemo(() => makeLevel(streak, W, H), []); // eslint-disable-line react-hooks/exhaustive-deps
  const pw = Math.min(W - 56, 320);
  const ph = Math.round(Math.min(pw * 1.3, level.floorY - level.binH - insets.top - 124));
  const pageCX = W / 2;
  const pageCY = insets.top + 104 + ph / 2;

  const mesh = useMemo(() => makeMesh(list.id, pw, ph, BALL_R * 1.12, TEX_SCALE), [list.id, pw, ph]);
  const textures = useMemo(() => mesh.texX.map((x, i) => vec(x, mesh.texY[i])), [mesh]);
  const bin = useMemo(() => makeBinPaths(level.topW, level.botW, level.binH), [level]);
  const confetti = useMemo(() => makeConfetti(list.id), [list.id]);
  const floor = useMemo(() => floorLine(W), [W]);
  const arrow = useMemo(() => windArrow(56), []);

  const [phase, setPhase] = useState<Phase>('loading');
  const [tex, setTex] = useState<SkImage | null>(null);
  const [misses, setMisses] = useState(0);
  const [swish, setSwish] = useState(false);
  const [firstThrow, setFirstThrow] = useState(true);
  const phaseRef = useRef<Phase>('loading');
  const go = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  // animated values (read by Skia on the UI thread)
  const crumple = useSharedValue(0);
  const bx = useSharedValue(pageCX);
  const by = useSharedValue(pageCY);
  const ang = useSharedValue(0);
  const binX = useSharedValue(level.binBaseX);
  const confT = useSharedValue(0);
  const aimPts = useSharedValue<{ x: number; y: number }[]>([]);
  const pullLen = useSharedValue(0);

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
      // 3. ball goes to the donut's hand
      later(1300, () => {
        go('ready');
        bx.value = withTiming(level.hand.x, { duration: 520, easing: Easing.inOut(Easing.cubic) });
        by.value = withTiming(level.hand.y, { duration: 520, easing: Easing.inOut(Easing.cubic) });
        ang.value = withTiming(Math.PI * 2, { duration: 520 });
        later(540, () => go('aim'));
      });
    });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // game clock: moves the can, runs the physics while the ball flies
  const sim = useRef<Sim | null>(null);
  const clock = useRef(0);
  const finish = useRef<(s: Sim) => void>(() => {});
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const onEvent = (e: SimEvent) => {
      const s = sim.current;
      if (e === 'rim') {
        play('rim', 0.9);
        buzz.medium();
      } else if (e === 'wall') {
        play('thud', 0.45);
        buzz.light();
      } else if (e === 'floor') {
        play('thud', 0.8);
        buzz.light();
      } else if (e === 'in' && s) {
        const clean = !s.rimTouched && !s.wallTouched && !s.floorTouched;
        play('swish', clean ? 1 : 0.35);
      }
    };
    const loop = (now: number) => {
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 0;
      last = now;
      const p = phaseRef.current;
      if (p === 'aim' || p === 'flying' || p === 'ads' || p === 'miss') clock.current += dt;
      if (level.move && p !== 'hit') binX.value = binAt(level, clock.current).x;
      const s = sim.current;
      if (p === 'flying' && s && !s.result) {
        step(s, dt, level, W, onEvent);
        bx.value = s.x;
        by.value = s.y;
        ang.value = s.angle;
        if (s.result) finish.current(s);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  finish.current = (s: Sim) => {
    if (s.result === 'hit') {
      setSwish(isSwish(s));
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

  // aiming: pull back like a slingshot, let go to throw
  const pull = useRef({ dx: 0, dy: 0 });
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => phaseRef.current === 'aim',
        onMoveShouldSetPanResponder: () => phaseRef.current === 'aim',
        onPanResponderMove: (_, g) => {
          if (phaseRef.current !== 'aim') return;
          let { dx, dy } = g;
          const len = Math.hypot(dx, dy);
          if (len > MAX_PULL) {
            dx *= MAX_PULL / len;
            dy *= MAX_PULL / len;
          }
          pull.current = { dx, dy };
          pullLen.value = Math.min(1, len / MAX_PULL);
          bx.value = level.hand.x + dx * 0.35;
          by.value = level.hand.y + dy * 0.35;
          if (level.previewDots > 0 && len > 12) {
            const v = pullToVelocity(dx, dy);
            aimPts.value = predict(bx.value, by.value, v.vx, v.vy, level.windAx, level.previewDots);
          } else aimPts.value = [];
        },
        onPanResponderRelease: () => {
          if (phaseRef.current !== 'aim') return;
          const { dx, dy } = pull.current;
          aimPts.value = [];
          pullLen.value = 0;
          pull.current = { dx: 0, dy: 0 };
          if (Math.hypot(dx, dy) < 18) {
            bx.value = withTiming(level.hand.x, { duration: 150 });
            by.value = withTiming(level.hand.y, { duration: 150 });
            return;
          }
          const v = pullToVelocity(dx, dy);
          sim.current = launch(bx.value, by.value, v.vx, v.vy, clock.current);
          play('whoosh', 0.7);
          buzz.light();
          setFirstThrow(false);
          go('flying');
        },
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const backToHand = () => {
    sim.current = null;
    bx.value = withTiming(level.hand.x, { duration: 500, easing: Easing.inOut(Easing.cubic) });
    by.value = withTiming(level.hand.y, { duration: 500, easing: Easing.inOut(Easing.cubic) });
    ang.value = withTiming(ang.value + Math.PI * 2, { duration: 500 });
    later(520, () => go('aim'));
  };

  const tries = misses + (phase === 'hit' ? 1 : 0);
  const done = (hit: boolean) => {
    store.finishThrow(list.id, { hit, swish: hit && swish, tries: Math.max(1, tries) });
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
  const ballTransform = useDerivedValue(() => [{ translateX: bx.value }, { translateY: by.value }, { rotate: ang.value }]);
  const binTransform = useDerivedValue(() => [{ translateX: binX.value }, { translateY: level.floorY - level.binH }]);
  const shadowRect = useDerivedValue(() => {
    const hgt = Math.max(0, level.floorY - by.value);
    const w = BALL_R * 2.2 * (1 - Math.min(0.6, hgt / 700));
    return { x: bx.value - w / 2, y: level.floorY - 5, width: w, height: 9 };
  });
  const shadowOpacity = useDerivedValue(() => (crumple.value < 1 ? 0 : 0.25 * (1 - Math.min(0.7, (level.floorY - by.value) / 700))));
  const dotsPath = useDerivedValue(() => {
    const p = pathMake();
    const pts = aimPts.value;
    for (let i = 0; i < pts.length; i++) p.addCircle(pts[i].x, pts[i].y, 3.2 - (i / pts.length) * 1.8);
    return p.build();
  });
  const confOrigin = useDerivedValue(() => ({ x: binX.value, y: level.floorY - level.binH }));
  const confettiLayers = CONFETTI_COLORS.map((_, ci) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useDerivedValue(() => confettiPaths(confetti, confT.value, confOrigin.value.x, confOrigin.value.y, ci)),
  );
  const confOpacity = useDerivedValue(() => (confT.value > 2.6 ? Math.max(0, 1 - (confT.value - 2.6) / 0.8) : 1));
  const pullLine = useDerivedValue(() => {
    const p = pathMake();
    if (pullLen.value > 0.05) {
      p.moveTo(level.hand.x, level.hand.y);
      p.lineTo(bx.value, by.value);
    }
    return p.build();
  });

  const ballOnTop = phase === 'loading' || phase === 'page' || phase === 'crumple';
  const cost = retryCost(misses);

  const Ball = tex ? (
    <Group transform={ballTransform}>
      <MeshView vertices={verts} colors={cols} textures={textures} image={tex} />
    </Group>
  ) : null;

  const wind = level.windAx;

  return (
    <View style={styles.fill} {...pan.panHandlers}>
      <Canvas style={StyleSheet.absoluteFill}>
        {/* the room is a doodle on a notebook page */}
        <Rect x={0} y={0} width={W} height={H} color={colors.paperWhite} />
        {Array.from({ length: Math.ceil(H / 34) }, (_, i) => (
          <SkLine key={i} p1={vec(0, 20 + i * 34)} p2={vec(W, 20 + i * 34)} color="rgba(120,170,200,0.22)" strokeWidth={1} />
        ))}
        <Rect x={0} y={level.floorY} width={W} height={H - level.floorY} color="rgba(150,150,150,0.10)" />
        <Group transform={[{ translateY: level.floorY }]}>
          <Path path={floor} style="stroke" strokeWidth={2.2} color={colors.pencil} strokeCap="round" />
        </Group>

        {/* wind */}
        {wind !== 0 && hudFont && (
          <Group transform={[{ translateX: W / 2 - 28 }, { translateY: insets.top + 74 }]}>
            <Group transform={wind < 0 ? [{ translateX: 56 }, { scaleX: -1 }] : []}>
              <Path path={arrow} style="stroke" strokeWidth={2.4} color={colors.inkSoft} strokeCap="round" />
            </Group>
            <SkText x={4} y={-10} text={`wind ${Math.abs(wind / 260).toFixed(1)}`} font={hudFont} color={colors.inkSoft} />
          </Group>
        )}

        {/* the can: back first */}
        <Group transform={binTransform}>
          <Path path={bin.inside} color="#5E6170" />
          <Path path={bin.rimBack} style="stroke" strokeWidth={3} color={colors.ink} strokeCap="round" />
        </Group>

        <Oval rect={shadowRect} color="black" opacity={shadowOpacity} />
        {!ballOnTop && Ball}

        {/* front of the can hides the ball once it is inside */}
        <Group transform={binTransform}>
          <Path path={bin.body} color="#C9CED8" />
          <Path path={bin.ribs} style="stroke" strokeWidth={1.4} color="rgba(34,52,143,0.45)" strokeCap="round" />
          <Path path={bin.outline} style="stroke" strokeWidth={2.6} color={colors.ink} strokeCap="round" />
          <Path path={bin.rimFront} style="stroke" strokeWidth={3.4} color={colors.ink} strokeCap="round" />
        </Group>

        <Path path={pullLine} style="stroke" strokeWidth={2} color={colors.pencil} opacity={0.5} />
        <Path path={dotsPath} color={colors.ink} opacity={0.55} />

        {ballOnTop && (
          <Group transform={[{ translateX: 0 }]}>
            {/* soft shadow under the page */}
            {phase !== 'crumple' && (
              <Rect x={pageCX - pw / 2 + 4} y={pageCY - ph / 2 + 6} width={pw} height={ph} color="rgba(0,0,0,0.12)" />
            )}
            {Ball}
          </Group>
        )}

        {confettiLayers.map((p, i) => (
          <Path key={i} path={p} color={CONFETTI_COLORS[i]} opacity={confOpacity} />
        ))}
      </Canvas>

      {/* the thrower */}
      {!ballOnTop && (
        <View pointerEvents="none" style={{ position: 'absolute', left: level.hand.x - 96, top: level.hand.y + 22 }}>
          <Donut size={110} pose={phase === 'hit' ? 'wave' : 'idle'} mood={phase === 'miss' || phase === 'lost' ? 'sad' : phase === 'hit' ? 'happy' : 'wow'} holeColor={colors.paperWhite} />
        </View>
      )}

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
      {phase === 'aim' && (
        <Text style={[styles.hint, { top: level.hand.y - 110, left: 16 }]}>
          {firstThrow ? 'Pull back & let go\nto throw! ↙' : misses ? `Try ${misses + 1}` : ''}
        </Text>
      )}
      {phase === 'aim' && <Text style={[styles.level, { top: insets.top + 50 }]}>Level {streak + 1}</Text>}

      {phase === 'hit' && (
        <View pointerEvents="box-none" style={[styles.center, { top: H * 0.18 }]}>
          <Text style={styles.hitText}>{swish ? 'SWISH! 🏀' : 'In the bin!'}</Text>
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
  level: { position: 'absolute', alignSelf: 'center', fontFamily: fonts.handBold, fontSize: 24, color: colors.inkSoft },
  hint: { position: 'absolute', fontFamily: fonts.handBold, fontSize: 26, color: colors.frostingDark, transform: [{ rotate: '-4deg' }] },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 24 },
  hitText: { fontFamily: fonts.handBold, fontSize: 64, color: colors.frostingDark, transform: [{ rotate: '-5deg' }] },
  missText: { fontFamily: fonts.handBold, fontSize: 46, color: colors.danger },
  sub: { fontFamily: fonts.print, fontSize: 20, color: colors.ink, textAlign: 'center' },
  small: { fontFamily: fonts.print, fontSize: 15, color: colors.inkSoft },
  card: { padding: 22, alignItems: 'center', gap: 8, width: '100%', maxWidth: 360 },
  big: { fontFamily: fonts.handBold, fontSize: 36, color: colors.ink, marginBottom: 12 },
});
