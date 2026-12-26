import { router } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Donut } from '../../components/Donut';
import { ListCard } from '../../components/ListCard';
import { NewListSheet } from '../../components/NewListSheet';
import { Desk, HandBox, HandButton } from '../../components/Paper';
import { wobblyCircle, wobblyLine } from '../../lib/handdrawn';
import { useStore } from '../../lib/store';
import { colors, fonts, listColors } from '../../lib/theme';

export default function Home() {
  const { state, createList } = useStore();
  const [creating, setCreating] = useState(false);
  // small phone or a long streak: the donut and the title shrink a little instead of breaking the title into pieces
  const { width } = useWindowDimensions();
  const streakW = 56 + 13 * String(state.game.streak).length;
  const fit = Math.min(1, (width - 94 - streakW) / (84 + 112));
  const brandSize = { fontSize: 38 * fit, lineHeight: 38 * fit };
  const lists = [...state.lists].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <Desk>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Donut size={Math.round(84 * fit)} pose="wave" holeColor={colors.bg} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.brand, brandSize]} numberOfLines={1}>Donnut</Text>
            <Text style={[styles.brand2, brandSize, { marginLeft: 18 * fit }]} numberOfLines={1}>Forget</Text>
          </View>
          <HandBox seed="homestreak" fill="#FFF3C4" style={styles.streak}>
            <Text style={styles.streakText} accessibilityLabel={`streak ${state.game.streak}`}>🔥 {state.game.streak}</Text>
          </HandBox>
          <Pressable onPress={() => setCreating(true)} accessibilityLabel="New list" style={({ pressed }) => [styles.plus, pressed && { transform: [{ scale: 0.92 }] }]}>
            <Svg width={58} height={58}>
              <Path d={wobblyCircle('plus', 29, 29, 25)} stroke={colors.danger} strokeWidth={3} fill="rgba(255,255,255,0.6)" />
              <Path d={wobblyLine('p1', 29, 16, 29, 42, 0.8) + ' ' + wobblyLine('p2', 16, 29, 42, 29, 0.8)} stroke={colors.danger} strokeWidth={3.6} strokeLinecap="round" fill="none" />
            </Svg>
          </Pressable>
        </View>

        <FlatList
          data={lists}
          keyExtractor={(l) => l.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 18 }}
          contentContainerStyle={{ gap: 22, padding: 18, paddingTop: 14, paddingBottom: 40, flexGrow: 1 }}
          renderItem={({ item, index }) => (
            <>
              <ListCard list={item} />
              {index === lists.length - 1 && lists.length % 2 === 1 && <View style={{ flex: 1 }} />}
            </>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Donut size={140} pose="basket" holeColor={colors.bg} />
              <Text style={styles.emptyTitle}>No lists yet</Text>
              <Text style={styles.emptySub}>Tap the red + to start one.{'\n'}Donut forget the milk!</Text>
            </View>
          }
        />

        {/* only on the website, not in the phone app */}
        {!!process.env.EXPO_PUBLIC_LEVELS_PAGE && (
          <View style={styles.levels}>
            <HandButton label="Try all the game levels ›" fill={colors.paperWhite} onPress={() => window.location.assign(`${process.env.EXPO_BASE_URL ?? ''}/levels/`)} />
          </View>
        )}

        <NewListSheet
          visible={creating}
          defaultColor={listColors[state.lists.length % listColors.length]}
          onClose={() => setCreating(false)}
          onCreate={(name, grocery, color) => {
            const id = createList(name, grocery, color);
            router.push(`/list/${id}`);
          }}
        />
      </SafeAreaView>
    </Desk>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 4 },
  brand: { fontFamily: fonts.handBold, fontSize: 38, color: colors.frostingDark, lineHeight: 38, transform: [{ rotate: '-3deg' }] },
  brand2: { fontFamily: fonts.handBold, fontSize: 38, color: colors.ink, lineHeight: 38, marginLeft: 18, transform: [{ rotate: '-3deg' }] },
  streak: { paddingHorizontal: 10, paddingVertical: 2, marginRight: 4, transform: [{ rotate: '4deg' }] },
  streakText: { fontFamily: fonts.handBold, fontSize: 26, color: colors.danger },
  plus: { width: 58, height: 58 },
  levels: { alignItems: 'center', paddingVertical: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyTitle: { fontFamily: fonts.handBold, fontSize: 36, color: '#4A2E14', marginTop: 10 },
  emptySub: { fontFamily: fonts.print, fontSize: 18, color: '#5C3A1A', textAlign: 'center' },
});
