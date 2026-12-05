import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius } from '../lib/theme';

function at(daysFromNow: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

export function formatDeadline(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === today.toDateString()) return `Today ${time}`;
  if (d.toDateString() === tomorrow.toDateString()) return `Tomorrow ${time}`;
  return `${d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} ${time}`;
}

interface Props {
  visible: boolean;
  title: string;
  value?: number;
  onClose: () => void;
  onChange: (deadline?: number) => void;
}

/** Bottom sheet to pick (or clear) an optional deadline. */
export function DeadlineSheet({ visible, title, value, onClose, onChange }: Props) {
  const [custom, setCustom] = useState<Date>(new Date(value ?? at(1, 18)));
  useEffect(() => {
    if (visible) setCustom(new Date(value ?? at(1, 18)));
  }, [visible, value]);

  const pick = (ts?: number) => {
    onChange(ts);
    onClose();
  };

  const presets: [string, number][] = [
    ['Today 18:00', at(0, 18)],
    ['Tomorrow 10:00', at(1, 10)],
    ['In 3 days', at(3, 10)],
    ['Next week', at(7, 10)],
  ];

  const openAndroid = () => {
    DateTimePickerAndroid.open({
      value: custom,
      mode: 'date',
      minimumDate: new Date(),
      onChange: (e, date) => {
        if (e.type !== 'set' || !date) return;
        DateTimePickerAndroid.open({
          value: date,
          mode: 'time',
          is24Hour: true,
          onChange: (e2, time) => {
            if (e2.type === 'set' && time) pick(time.getTime());
          },
        });
      },
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <Text style={font.h2}>{title}</Text>
        <Text style={[font.small, { marginBottom: 12 }]}>
          {value ? `Now: ${formatDeadline(value)}` : 'Optional — you get a notification when it is due.'}
        </Text>

        <View style={styles.chips}>
          {presets
            .filter(([, ts]) => ts > Date.now())
            .map(([label, ts]) => (
              <Pressable key={label} style={styles.chip} onPress={() => pick(ts)}>
                <Text style={styles.chipText}>{label}</Text>
              </Pressable>
            ))}
        </View>

        {Platform.OS === 'ios' && (
          <>
            <DateTimePicker
              value={custom}
              mode="datetime"
              display="inline"
              minimumDate={new Date()}
              accentColor={colors.frosting}
              onChange={(_, d) => d && setCustom(d)}
            />
            <Pressable style={styles.primary} onPress={() => pick(custom.getTime())}>
              <Text style={styles.primaryText}>Set {formatDeadline(custom.getTime())}</Text>
            </Pressable>
          </>
        )}
        {Platform.OS === 'android' && (
          <Pressable style={styles.primary} onPress={openAndroid}>
            <Text style={styles.primaryText}>Pick date & time…</Text>
          </Pressable>
        )}

        {value !== undefined && (
          <Pressable style={styles.clear} onPress={() => pick(undefined)}>
            <Text style={{ color: colors.danger, fontWeight: '700' }}>Remove deadline</Text>
          </Pressable>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(74,44,42,0.35)' },
  sheet: {
    backgroundColor: colors.surface,
    padding: 20,
    paddingBottom: 36,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { backgroundColor: '#FFE3EE', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999 },
  chipText: { color: colors.frostingDark, fontWeight: '700' },
  primary: { backgroundColor: colors.frosting, padding: 14, borderRadius: radius.md, alignItems: 'center', marginTop: 8 },
  primaryText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  clear: { alignItems: 'center', padding: 14 },
});
