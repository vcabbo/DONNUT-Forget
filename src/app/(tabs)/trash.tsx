import { router } from 'expo-router';
import React from 'react';
import { FlatList, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CrumpledPage } from '../../components/CrumpledPage';
import { Desk, HandButton } from '../../components/Paper';
import { seeded, range } from '../../lib/random';
import { useStore } from '../../lib/store';
import { fonts } from '../../lib/theme';

export default function TrashScreen() {
  const { state, emptyTrash } = useStore();
  const { width } = useWindowDimensions();
  const cardW = (width - 18 * 2 - 16) / 2;

  const askEmpty = () => {
    const msg = 'All old lists will be gone for good.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(msg)) emptyTrash();
    } else Alert.alert('Empty the trash?', msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'Empty', style: 'destructive', onPress: emptyTrash }]);
  };

  return (
    <Desk>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Trash</Text>
          {state.trash.length > 0 && <HandButton label="empty" onPress={askEmpty} color="#4A2E14" />}
        </View>
        <Text style={styles.stats}>
          🔥 {state.game.streak} streak · best {state.game.best} · 🏀 {state.game.swishes} swish{state.game.swishes === 1 ? '' : 'es'}
        </Text>
        <FlatList
          data={state.trash}
          keyExtractor={(t) => t.list.id + t.trashedAt}
          numColumns={2}
          // each page is a drawing: only keep the ones near the screen, so a full trash stays light
          initialNumToRender={8}
          windowSize={3}
          columnWrapperStyle={{ gap: 16 }}
          contentContainerStyle={{ padding: 18, gap: 18, paddingBottom: 40, flexGrow: 1 }}
          renderItem={({ item }) => {
            const rot = range(seeded(item.list.id), -4, 4);
            return (
              <Pressable onPress={() => router.push(`/trash/${item.list.id}`)} style={{ width: cardW, transform: [{ rotate: `${rot}deg` }] }}>
                <View style={styles.shadow}>
                  <CrumpledPage list={item.list} width={cardW} />
                </View>
                <Text style={styles.caption} numberOfLines={1}>
                  {item.swish ? '🏀 swish · ' : item.hit ? '✓ in · ' : '↓ picked up · '}
                  {new Date(item.trashedAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}
                </Text>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 80 }}>
              <Text style={styles.empty}>Nothing thrown away yet.</Text>
              <Text style={styles.emptySub}>Finish a list, crumple it,{'\n'}and shoot it into the bin!</Text>
            </View>
          }
        />
      </SafeAreaView>
    </Desk>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 6 },
  title: { fontFamily: fonts.handBold, fontSize: 46, color: '#4A2E14' },
  stats: { fontFamily: fonts.print, fontSize: 17, color: '#5C3A1A', paddingHorizontal: 20 },
  shadow: { shadowColor: '#3A2410', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 2, height: 4 }, elevation: 4 },
  caption: { fontFamily: fonts.print, fontSize: 15, color: '#4A2E14', marginTop: 6, textAlign: 'center' },
  empty: { fontFamily: fonts.handBold, fontSize: 32, color: '#4A2E14' },
  emptySub: { fontFamily: fonts.print, fontSize: 18, color: '#5C3A1A', textAlign: 'center', marginTop: 6 },
});

