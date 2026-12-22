import React, { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { Donut } from '../../components/Donut';
import { HandBox, HandButton } from '../../components/Paper';
import { PLACEHOLDER_SECONDS } from '../../lib/ads';
import { colors, fonts } from '../../lib/theme';

/**
 * The retry break: the donut catches its breath for `count` × 5 seconds, then you throw again.
 * The phone's Back button only stops the break (back to "Missed!"); only "Give up" gives up the streak.
 * (Where rewarded ads could go later, see src/lib/ads.ts.)
 */
export function AdBreak({ count, onDone, onCancel, onBack }: { count: number; onDone: () => void; onCancel: () => void; onBack: () => void }) {
  const [video, setVideo] = useState(1);
  const [left, setLeft] = useState(PLACEHOLDER_SECONDS);
  const over = useRef(false);
  const total = (count - video) * PLACEHOLDER_SECONDS + left; // seconds left in all

  useEffect(() => {
    if (left <= 0) {
      if (video >= count) {
        if (!over.current) onDone();
        over.current = true; // once, however often this redraws
      } else {
        setVideo((v) => v + 1);
        setLeft(PLACEHOLDER_SECONDS);
      }
      return;
    }
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left, video, count, onDone]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onBack}>
      <View style={styles.backdrop}>
        <HandBox seed="adbox" fill={colors.paperWhite} strokeWidth={2.6} style={styles.box}>
          <Text style={styles.title}>Catch your breath…</Text>
          <View style={styles.screen}>
            <Donut size={110} pose="idle" mood="wow" holeColor={colors.paper} />
            <Text style={styles.count}>{total}</Text>
          </View>
          <Text style={styles.note}>Shake it off, then throw again!</Text>
          <View style={styles.dots}>
            {Array.from({ length: count }, (_, i) => (
              <View key={i} style={[styles.dot, i < video - 1 || (i === video - 1 && left === 0) ? styles.dotOn : null]} />
            ))}
          </View>
          <HandButton label="Give up" onPress={onCancel} color={colors.inkSoft} />
        </HandBox>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(30,25,15,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  box: { width: '100%', maxWidth: 360, padding: 22, alignItems: 'center', gap: 14 },
  title: { fontFamily: fonts.handBold, fontSize: 32, color: colors.ink },
  screen: { width: '100%', backgroundColor: colors.paper, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  count: { fontFamily: fonts.handBold, fontSize: 56, color: colors.ink },
  note: { fontFamily: fonts.print, fontSize: 16, color: colors.inkSoft, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.ink },
  dotOn: { backgroundColor: colors.ink },
});
