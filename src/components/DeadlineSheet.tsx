import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../lib/theme';
import { HandButton, TornEdge } from './Paper';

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
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <TornEdge seed="deadline" color={colors.paperWhite} />
      <View style={styles.sheet}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.small}>
          {value ? `now: ${formatDeadline(value)}` : 'optional: you get a notification when it is due'}
        </Text>

        <View style={styles.chips}>
          {presets
            .filter(([, ts]) => ts > Date.now())
            .map(([label, ts]) => (
              <HandButton key={label} label={label} onPress={() => pick(ts)} />
            ))}
        </View>

        {Platform.OS === 'ios' && (
          <>
            <DateTimePicker
              value={custom}
              mode="datetime"
              display="inline"
              minimumDate={new Date()}
              accentColor={colors.ink}
              onChange={(_, d) => d && setCustom(d)}
            />
            <HandButton label={`set ${formatDeadline(custom.getTime())}`} big onPress={() => pick(custom.getTime())} style={{ alignSelf: 'center' }} />
          </>
        )}
        {Platform.OS === 'android' && <HandButton label="pick date & time…" big onPress={openAndroid} style={{ alignSelf: 'center' }} />}

        {value !== undefined && (
          <HandButton label="erase deadline" color={colors.danger} onPress={() => pick(undefined)} style={{ alignSelf: 'center', marginTop: 10 }} />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(40,25,10,0.4)' },
  sheet: { backgroundColor: colors.paperWhite, padding: 20, paddingBottom: 40, gap: 6 },
  title: { paddingRight: 5, fontFamily: fonts.handBold, fontSize: 32, color: colors.ink },
  small: { fontFamily: fonts.print, fontSize: 15, color: colors.pencil, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
});
