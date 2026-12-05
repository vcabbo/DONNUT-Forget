import { router } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Donut } from '../../components/Donut';
import { PlusIcon } from '../../components/Icons';
import { ListCard } from '../../components/ListCard';
import { NewListSheet } from '../../components/NewListSheet';
import { useStore } from '../../lib/store';
import { colors, font, listColors } from '../../lib/theme';

export default function Home() {
  const { state, createList } = useStore();
  const [creating, setCreating] = useState(false);
  const lists = [...state.lists].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Donut size={84} pose="wave" />
        <View style={{ flex: 1 }}>
          <Text style={styles.brand}>DONNUT</Text>
          <Text style={styles.brand2}>FORGET</Text>
        </View>
        <Pressable style={styles.fab} onPress={() => setCreating(true)} accessibilityLabel="New list">
          <PlusIcon color="#fff" />
        </Pressable>
      </View>

      <FlatList
        data={lists}
        keyExtractor={(l) => l.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 14 }}
        contentContainerStyle={{ gap: 14, padding: 18, paddingBottom: 40, flexGrow: 1 }}
        renderItem={({ item, index }) => (
          <>
            <ListCard list={item} />
            {index === lists.length - 1 && lists.length % 2 === 1 && <View style={{ flex: 1 }} />}
          </>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Donut size={140} pose="basket" />
            <Text style={[font.h2, { marginTop: 12 }]}>No lists yet</Text>
            <Text style={[font.small, { textAlign: 'center', marginTop: 4 }]}>
              Tap the pink + to make your first list.{'\n'}Donut forget the milk!
            </Text>
          </View>
        }
      />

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
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 6 },
  brand: { fontSize: 26, fontWeight: '900', color: colors.frosting, letterSpacing: 1, lineHeight: 28 },
  brand2: { fontSize: 26, fontWeight: '900', color: colors.ink, letterSpacing: 1, lineHeight: 28 },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.frosting,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.frostingDark,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
});
