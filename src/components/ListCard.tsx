import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { range, seeded } from '../lib/random';
import { colors, fonts } from '../lib/theme';
import { ShoppingList } from '../lib/types';
import { formatDeadline } from './DeadlineSheet';
import { HandStrike } from './HandStrike';
import { RuledLines, TornEdge } from './Paper';

const GAP = 26;

/** A notepad page lying on the desk: title + first items, crossed-out ones included. */
export const ListCard = React.memo(function ListCard({ list }: { list: ShoppingList }) {
  const rnd = seeded(list.id + 'card');
  const rot = range(rnd, -3.2, 3.2);
  const preview = [...list.items].sort((a, b) => Number(a.done) - Number(b.done)).slice(0, 5);
  const open = list.items.filter((i) => !i.done).length;
  const overdue = list.deadline !== undefined && list.deadline < Date.now() && open > 0;
  const allDone = list.items.length > 0 && open === 0;

  return (
    <Pressable
      onPress={() => router.push(`/list/${list.id}`)}
      style={({ pressed }) => [styles.wrap, { transform: [{ rotate: `${rot}deg` }, { scale: pressed ? 0.97 : 1 }] }]}
    >
      <View style={[styles.tape, { transform: [{ rotate: `${-rot * 2 + range(rnd, -6, 6)}deg` }] }]} />
      <TornEdge seed={list.id} color={list.color} height={7} />
      <View style={[styles.card, { backgroundColor: list.color }]}>
        <RuledLines top={44} marginX={22} lineGap={GAP} />
        <Text style={styles.name} numberOfLines={1}>
          {list.name}
        </Text>
        <View style={{ marginTop: 6 }}>
          {preview.map((i) => (
            <PreviewLine key={i.id} id={i.id} text={i.text} done={i.done} />
          ))}
          {preview.length === 0 && <Text style={styles.line}>empty…</Text>}
        </View>
        <View style={{ flex: 1 }} />
        <View style={styles.footer}>
          <Text style={styles.count}>
            {list.items.length - open}/{list.items.length}
          </Text>
          {list.deadline !== undefined && (
            <Text style={[styles.count, overdue && { color: colors.danger }]} numberOfLines={1}>
              ⏰ {formatDeadline(list.deadline)}
            </Text>
          )}
          {list.isGrocery && <Text style={styles.count}>🛒</Text>}
        </View>
        {allDone && <Text style={styles.stamp}>throw me!</Text>}
      </View>
    </Pressable>
  );
});

function PreviewLine({ id, text, done }: { id: string; text: string; done: boolean }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View style={{ height: GAP, justifyContent: 'flex-end' }}>
      <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <Text style={styles.line} numberOfLines={1}>
          {text}
        </Text>
        {done && size.w > 0 && <HandStrike seed={id} width={size.w} height={size.h} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    shadowColor: '#3A2410',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 2, height: 4 },
    elevation: 5,
  },
  tape: {
    position: 'absolute',
    top: -8,
    alignSelf: 'center',
    width: 60,
    height: 20,
    backgroundColor: 'rgba(255,255,240,0.55)',
    zIndex: 2,
  },
  card: { minHeight: 214, paddingLeft: 30, paddingRight: 10, paddingTop: 6, paddingBottom: 8, overflow: 'hidden' },
  name: { paddingRight: 5, fontFamily: fonts.handBold, fontSize: 28, color: colors.ink, height: 36 },
  line: { paddingRight: 5, fontFamily: fonts.hand, fontSize: 22, lineHeight: 24, color: colors.ink },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 },
  count: { paddingRight: 5, fontFamily: fonts.print, fontSize: 14, color: colors.pencil, flexShrink: 1 },
  stamp: {
    position: 'absolute',
    right: 6,
    bottom: 30,
    fontFamily: fonts.handBold,
    fontSize: 26,
    color: colors.danger,
    transform: [{ rotate: '-14deg' }],
  },
});
