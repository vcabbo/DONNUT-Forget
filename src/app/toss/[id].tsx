/**
 * The best part: the finished list crumples into a paper ball and you throw it in the bin.
 * This screen does the page, the crumple, the result and the retry breaks.
 * The throwing itself happens in an "arena": 🏠 3D room or 🎯 slingshot (see src/game).
 * Phases: loading → page → crumple → ready → aim → flying → hit | miss → (break → aim) | lost
 *
 * Fair play: every ball thrown and every retry paid is saved on the list right away,
 * and a hit or a lost streak is saved the moment it happens. So closing the game,
 * going back or opening it again can never reset your tries.
 */
import { Canvas, Group, Path, Rect, SkImage, useFont, vec } from '@shopify/react-native-skia';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HandBox, HandButton } from '../../components/Paper';
import { ARENAS, pickArena } from '../../game';
import { AdBreak } from '../../game/shared/AdBreak';
import { ShotResult } from '../../game/shared/arena';
import { CONFETTI_COLORS, confettiPaths, makeConfetti, renderPage, TEX_SCALE } from '../../game/shared/art';
import { BALL_R } from '../../game/shared/ball';
import { crumpleFrame, makeMesh } from '../../game/shared/crumple';
import { MeshView } from '../../game/shared/MeshView';
import { retryCost, retrySeconds } from '../../lib/ads';
import { confirm } from '../../lib/confirm';
import { goBack } from '../../lib/nav';
import { buzz, play } from '../../lib/sfx';
import { canEdit, myRole, useStore } from '../../lib/store';
import { colors, fonts } from '../../lib/theme';
import { ShoppingList, TossProgress } from '../../lib/types';

type Phase = 'loading' | 'page' | 'crumple' | 'ready' | 'aim' | 'flying' | 'hit' | 'miss' | 'ads' | 'lost';
const ARENA_PHASES: Phase[] = ['aim', 'flying', 'hit', 'miss', 'ads', 'lost'];

export default function TossScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const live = store.state.lists.find((l) => l.id === id);
  // freeze the list: it leaves the store when the game ends
  const [list] = useState<ShoppingList | undefined>(live);
  const finished = !!list && list.items.length > 0 && list.items.every((i) => i.done);
  const allowed = !!list && canEdit(myRole(list, store.state.profile.id));
  if (!list || !finished || !allowed) {
    return (
      <View style={[styles.fill, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paperWhite, padding: 24 }]}>
        <Text style={styles.big}>{!list ? 'Nothing to throw 🍩' : !allowed ? 'Only people who can edit this list can throw it' : 'Cross everything out first ✓'}</Text>
        <HandButton label="Back" onPress={() => goBack()} />
      </View>
    );
  }
  return <Game list={list} />;
}

function Game({ list }: { list: ShoppingList }) {
  const store = useStore();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const titleFont = useFont(require('@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'), 32);
  const itemFont = useFont(require('@expo-google-fonts/caveat/400Regular/Caveat_400Regular.ttf'), 25);
  const labelFont = useFont(require('@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf'), 26);

  // everything about this throw is decided once, when the screen opens
  // (a throw that was started before continues: same arena, same tries)
  const [{ streak, best, arena, saved }] = useState(() => {
    const saved: TossProgress = list.toss ?? {
      arena: pickArena(store.state.settings.throwStyle ?? 'mix', store.state.game.rounds ?? 0).id,
      launched: 0,
      paidFor: 0,
    };
    return { streak: store.state.game.streak, best: store.state.game.best, arena: ARENAS[saved.arena], saved };
  });
  const info = useMemo(() => arena.describe(streak, W, H), []); // eslint-disable-line react-hooks/exhaustive-deps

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
  const [toss, setToss] = useState<TossProgress>(saved);
  const [shot, setShot] = useState<ShotResult>('in');
  const updateToss = (patch: Partial<TossProgress>) => {
    const next = { ...tossRef.current, ...patch };
    tossRef.current = next;
    setToss(next);
    store.saveToss(list.id, next);
  };
  const tossRef = useRef(saved);
  const recorded = useRef(false);
  const record = (hit: boolean, swish: boolean) => {
    if (recorded.current) return;
    recorded.current = true;
    store.finishThrow(list.id, { hit, swish, tries: Math.max(1, tossRef.current.launched) });
  };
  const [resetKey, setResetKey] = useState(0);
  const phaseRef = useRef<Phase>('loading');
  const go = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const crumple = useSharedValue(0);
  const bx = useSharedValue(pageCX);
  const by = useSharedValue(pageCY);
  const bs = useSharedValue(1);
  const ang = useSharedValue(0);
  const confT = useSharedValue(0);
  const binTop = useSharedValue({ x: W / 2, y: H / 2 });

  // 1. paint the page into a texture
  useEffect(() => {
    if (!titleFont || !itemFont || tex) return;
    renderPage(list, pw, ph, titleFont, itemFont).then((img) => {
      setTex(img);
      go('page');
    });
  }, [titleFont, itemFont, tex, list, pw, ph, go]);

  // 2. hold the page a moment, crumple it, hand the ball to the arena (timers live until unmount)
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
      later(1300, () => {
        go('ready');
        const e = { duration: 560, easing: Easing.inOut(Easing.cubic) };
        bx.value = withTiming(info.start.x, e);
        by.value = withTiming(info.start.y, e);
        bs.value = withTiming(info.start.scale, e);
        ang.value = withTiming(Math.PI * 2, e);
        // came back after a miss without paying for the retry? Then it's still a miss.
        later(580, () => go(tossRef.current.launched > tossRef.current.paidFor ? 'miss' : 'aim'));
      });
    });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const onResult = (r: ShotResult) => {
    if (r !== 'miss') {
      setShot(r);
      record(true, r === 'swish');
      go('hit');
      later(r === 'swish' ? 380 : 220, () => {
        play('pop');
        buzz.success();
        confT.value = 0;
        confT.value = withTiming(3.4, { duration: 3400, easing: Easing.linear });
      });
    } else {
      buzz.error();
      go('miss');
    }
  };

  const onLaunch = () => {
    updateToss({ launched: tossRef.current.launched + 1 });
    store.tipDone(arena.id);
    go('flying');
  };

  const backToHand = () => {
    updateToss({ paidFor: tossRef.current.launched });
    setResetKey((k) => k + 1);
    later(520, () => go('aim'));
  };

  const giveUp = () => {
    record(false, false);
    go('lost');
  };
  const askGiveUp = () =>
    confirm('Give up?', streak > 0 ? `You lose your 🔥 ${streak} streak and the list goes to the trash.` : 'The list goes to the trash.', 'Give up', () => {
      // the break may have ended while the question was open: then you already have your next throw
      if (tossRef.current.launched > tossRef.current.paidFor) giveUp();
    });
  const done = () => router.dismissTo('/');

  // auto-continue after the celebration
  useEffect(() => {
    if (phase !== 'hit') return;
    const t = setTimeout(done, 4200);
    return () => clearTimeout(t);
  }, [phase]);

  // ---- drawing
  const frame = useDerivedValue(() => crumpleFrame(mesh, crumple.value), [mesh]);
  const verts = useDerivedValue(() => frame.value.vertices);
  const cols = useDerivedValue(() => frame.value.colors);
  const ballTransform = useDerivedValue(() => [{ translateX: bx.value }, { translateY: by.value }, { scale: bs.value }, { rotate: ang.value }]);
  const confettiLayers = CONFETTI_COLORS.map((_, ci) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useDerivedValue(() => confettiPaths(confetti, confT.value, binTop.value.x, binTop.value.y, ci)),
  );
  const confOpacity = useDerivedValue(() => (confT.value > 2.6 ? Math.max(0, 1 - (confT.value - 2.6) / 0.8) : 1));

  const inArena = ARENA_PHASES.includes(phase);
  // balls that missed (the one in the air or in the bin doesn't count)
  const misses = toss.launched - (phase === 'flying' || phase === 'hit' ? 1 : 0);
  const cost = retryCost(misses);
  const Ball = tex ? <MeshView vertices={verts} colors={cols} textures={textures} image={tex} /> : null;
  const ArenaView = arena.View;

  return (
    <View style={styles.fill}>
      <ArenaView
        streak={streak}
        W={W}
        H={H}
        topInset={insets.top}
        active={inArena}
        canAim={phase === 'aim'}
        resetKey={resetKey}
        ball={Ball}
        font={labelFont}
        binTop={binTop}
        onLaunch={onLaunch}
        onResult={onResult}
      />

      {/* the page, the crumple and the confetti float above the arena */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Canvas style={StyleSheet.absoluteFill}>
          {(phase === 'loading' || phase === 'page') && <Rect x={0} y={0} width={W} height={H} color="rgba(251,250,244,0.55)" />}
          {(phase === 'loading' || phase === 'page') && (
            <Rect x={pageCX - pw / 2 + 4} y={pageCY - ph / 2 + 6} width={pw} height={ph} color="rgba(0,0,0,0.12)" />
          )}
          {!inArena && <Group transform={ballTransform}>{Ball}</Group>}
          {confettiLayers.map((p, i) => (
            <Path key={i} path={p} color={CONFETTI_COLORS[i]} opacity={confOpacity} />
          ))}
        </Canvas>
      </View>

      {/* HUD */}
      <View pointerEvents="box-none" style={[styles.hud, { top: insets.top + 8 }]}>
        <Pressable onPress={() => goBack(`/list/${list.id}`)} hitSlop={10} disabled={phase === 'flying' || phase === 'hit'}>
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
          <Text style={styles.level}>
            {arena.id === 'room' ? '🏠' : '🎯'} Level {info.n}
          </Text>
          <Text style={styles.levelName} numberOfLines={1}>
            {info.name}
            {misses ? ` · try ${misses + 1}` : ''}
          </Text>
        </View>
      )}

      {/* first throw in this style: say how */}
      {phase === 'aim' && !store.state.tips[arena.id] && (
        <View pointerEvents="none" style={[styles.center, { top: insets.top + 88 }]}>
          <HandBox seed={'how' + arena.id} fill={colors.paperWhite} style={styles.how}>
            <Text style={styles.howText}>{arena.id === 'room' ? 'Drag the paper ball down, then let go!' : 'Pull the ball back, then let go!'}</Text>
            <Text style={styles.sub}>{arena.id === 'room' ? 'further = harder · sideways = aim' : 'further = harder · the dots show the way'}</Text>
          </HandBox>
        </View>
      )}

      {phase === 'hit' && (
        <View pointerEvents="box-none" style={[styles.center, { top: H * 0.14 }]}>
          <Text style={styles.hitText}>{shot === 'swish' ? 'SWISH! 🏀' : shot === 'trick' ? 'Trick shot! ✨' : 'In the bin!'}</Text>
          <Text style={styles.sub}>🔥 streak {streak + 1}</Text>
          <HandButton label="Next ✓" big onPress={done} style={{ marginTop: 12 }} />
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
                  {'\n'}
                  {streak > 0 ? 'take' : 'Take'} a {retrySeconds(cost)}-second break to throw again
                </Text>
                <Text style={styles.small}>{misses < 3 ? `${3 - misses} more chance${3 - misses > 1 ? 's' : ''} after this` : 'last chance!'}</Text>
                <HandButton label={`⏳ Wait ${retrySeconds(cost)}s & retry`} big onPress={() => go('ads')} style={{ marginTop: 8 }} />
                <HandButton label="Give up" onPress={askGiveUp} color={colors.inkSoft} />
              </>
            ) : (
              <>
                <Text style={styles.sub}>No more tries…</Text>
                <HandButton label="OK" big onPress={giveUp} />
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
            <HandButton label="OK" big onPress={done} />
          </HandBox>
        </View>
      )}

      {phase === 'ads' && cost !== null && <AdBreak count={cost} onDone={backToHand} onCancel={askGiveUp} onBack={() => go('miss')} />}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.paperWhite },
  hud: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  later: { fontFamily: fonts.handBold, fontSize: 24, color: colors.inkSoft, paddingTop: 8 },
  streak: { paddingHorizontal: 14, paddingVertical: 4, alignItems: 'center', transform: [{ rotate: '2deg' }] },
  streakText: { fontFamily: fonts.handBold, fontSize: 30, color: colors.danger },
  bestText: { fontFamily: fonts.print, fontSize: 13, color: colors.inkSoft, marginTop: -4 },
  banner: { position: 'absolute', alignSelf: 'center', fontFamily: fonts.handBold, fontSize: 36, color: colors.ink },
  levelBox: { position: 'absolute', alignSelf: 'center', alignItems: 'center', maxWidth: '44%' },
  level: { fontFamily: fonts.handBold, fontSize: 28, color: colors.ink, lineHeight: 30 },
  levelName: { fontFamily: fonts.hand, fontSize: 21, color: colors.inkSoft },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 24 },
  hitText: { fontFamily: fonts.handBold, fontSize: 64, color: colors.frostingDark, transform: [{ rotate: '-5deg' }] },
  missText: { fontFamily: fonts.handBold, fontSize: 46, color: colors.danger },
  sub: { fontFamily: fonts.print, fontSize: 20, color: colors.ink, textAlign: 'center' },
  small: { fontFamily: fonts.print, fontSize: 15, color: colors.inkSoft },
  how: { paddingHorizontal: 18, paddingVertical: 10, alignItems: 'center', maxWidth: 360 },
  howText: { fontFamily: fonts.handBold, fontSize: 26, color: colors.ink, textAlign: 'center' },
  card: { padding: 22, alignItems: 'center', gap: 8, width: '100%', maxWidth: 360 },
  big: { fontFamily: fonts.handBold, fontSize: 36, color: colors.ink, marginBottom: 12 },
});
