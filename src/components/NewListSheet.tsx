import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MAX_NAME } from '../lib/store';
import { colors, fonts, LINE, listColors } from '../lib/theme';
import { HandButton, HandCheck, HandCircle, RuledLines, TornEdge } from './Paper';

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreate: (name: string, isGrocery: boolean, color: string) => void;
  defaultColor: string;
}

/** A fresh page torn off the pad. */
export function NewListSheet({ visible, onClose, onCreate, defaultColor }: Props) {
  const [name, setName] = useState('');
  const [grocery, setGrocery] = useState(true);
  const [color, setColor] = useState(defaultColor);
  useEffect(() => {
    if (visible) setColor(defaultColor);
  }, [visible, defaultColor]);

  const submit = () => {
    onCreate(name, grocery, color);
    setName('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <Pressable style={styles.backdrop} onPress={onClose} />
        <TornEdge seed="newlist" color={color} />
        <View style={[styles.sheet, { backgroundColor: color }]}>
          <RuledLines top={LINE * 1.6} marginX={40} />
          <Text style={styles.title}>New list</Text>
          <TextInput
            autoFocus
            value={name}
            onChangeText={setName}
            maxLength={MAX_NAME}
            placeholder="write a name…"
            placeholderTextColor="rgba(34,52,143,0.35)"
            style={styles.input}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <View style={styles.row}>
            <HandCheck seed="grocery" checked={grocery} onPress={() => setGrocery(!grocery)} />
            <Pressable onPress={() => setGrocery(!grocery)} style={{ flex: 1 }}>
              <Text style={styles.label}>🛒 grocery list</Text>
              <Text style={styles.small}>reminds you near a store</Text>
            </Pressable>
          </View>
          <View style={[styles.row, { gap: 12 }]}>
            <Text style={styles.label}>paper:</Text>
            {listColors.map((c) => (
              <Pressable key={c} onPress={() => setColor(c)} style={styles.swatchWrap} accessibilityLabel={`paper ${c}`}>
                <View style={[styles.swatch, { backgroundColor: c }]} />
                {c === color && <HandCircle seed={'sw' + c} size={40} color={colors.ink} />}
              </Pressable>
            ))}
          </View>
          <HandButton label="Create list" big onPress={submit} style={{ alignSelf: 'center', marginTop: 14 }} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(40,25,10,0.4)' },
  sheet: { paddingLeft: 52, paddingRight: 18, paddingBottom: 40, paddingTop: 4, overflow: 'hidden' },
  title: { fontFamily: fonts.handBold, fontSize: 36, color: colors.ink, height: LINE * 1.6 - 4 },
  input: { fontFamily: fonts.hand, fontSize: 32, color: colors.ink, height: LINE, padding: 0, marginBottom: 6, outlineWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, flexWrap: 'wrap' },
  label: { fontFamily: fonts.hand, fontSize: 26, color: colors.ink },
  small: { fontFamily: fonts.print, fontSize: 14, color: colors.pencil },
  swatchWrap: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 26, height: 30, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)', transform: [{ rotate: '-4deg' }] },
});
