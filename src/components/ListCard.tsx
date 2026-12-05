import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius } from '../lib/theme';
import { ShoppingList } from '../lib/types';
import { formatDeadline } from './DeadlineSheet';

/** Tall card from the sketch: list name + the first few items as "lines". */
export function ListCard({ list }: { list: ShoppingList }) {
  const open = list.items.filter((i) => !i.done);
  const preview = open.slice(0, 4);
  const overdue = list.deadline !== undefined && list.deadline < Date.now() && open.length > 0;

  return (
    <Pressable
      onPress={() => router.push(`/list/${list.id}`)}
      style={({ pressed }) => [styles.card, { backgroundColor: list.color }, pressed && { transform: [{ scale: 0.97 }] }]}
    >
      <Text style={styles.name} numberOfLines={2}>
        {list.isGrocery ? '🛒 ' : ''}
        {list.name}
      </Text>
      <View style={{ flex: 1, gap: 6, marginTop: 8 }}>
        {preview.map((i) => (
          <View key={i.id} style={styles.line}>
            <View style={styles.dot} />
            <Text style={styles.lineText} numberOfLines={1}>
              {i.text}
            </Text>
          </View>
        ))}
        {preview.length === 0 && <Text style={font.small}>{list.items.length ? 'All done! 🎉' : 'Empty — tap to add'}</Text>}
        {open.length > preview.length && <Text style={font.small}>+{open.length - preview.length} more</Text>}
      </View>
      <View style={styles.footer}>
        <Text style={styles.count}>
          {list.items.length - open.length}/{list.items.length}
        </Text>
        {list.deadline !== undefined && (
          <Text style={[styles.due, overdue && { color: colors.danger }]} numberOfLines={1}>
            ⏰ {formatDeadline(list.deadline)}
          </Text>
        )}
        {list.members.length > 1 && <Text style={styles.count}>👥 {list.members.length}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 200,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 2,
    borderColor: 'rgba(74,44,42,0.08)',
  },
  name: { fontSize: 17, fontWeight: '800', color: colors.ink },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.ink, opacity: 0.5 },
  lineText: { flex: 1, fontSize: 14, color: colors.ink },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  count: { fontSize: 12, fontWeight: '700', color: colors.inkSoft },
  due: { fontSize: 12, fontWeight: '700', color: colors.ink, flexShrink: 1 },
});
