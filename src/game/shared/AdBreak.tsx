import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { HandBox, HandButton } from '../../components/Paper';
import { PLACEHOLDER_SECONDS } from '../../lib/ads';
import { colors, fonts } from '../../lib/theme';

/**
 * Placeholder for rewarded videos. Plays `count` "videos" in a row, then calls onDone.
 * Swap the body for Google AdMob rewarded ads later (see src/lib/ads.ts).
 */
export function AdBreak({ count, onDone, onCancel }: { count: number; onDone: () => void; onCancel: () => void }) {
  const [video, setVideo] = useState(1);
  const [left, setLeft] = useState(PLACEHOLDER_SECONDS);

  useEffect(() => {
    if (left <= 0) {
      if (video >= count) onDone();
      else {
        setVideo((v) => v + 1);
        setLeft(PLACEHOLDER_SECONDS);
      }
      return;
    }
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left, video, count, onDone]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <HandBox seed="adbox" fill={colors.paperWhite} strokeWidth={2.6} style={styles.box}>
          <Text style={styles.title}>📺 Video {video} of {count}</Text>
          <View style={styles.screen}>
            <Text style={styles.count}>{left}</Text>
            <Text style={styles.note}>Ad placeholder{'\n'}(Google video goes here)</Text>
          </View>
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
  screen: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#2B2B35', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: fonts.handBold, fontSize: 64, color: '#fff' },
  note: { fontFamily: fonts.print, fontSize: 15, color: '#bbb', textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.ink },
  dotOn: { backgroundColor: colors.ink },
});
