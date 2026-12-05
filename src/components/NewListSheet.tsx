import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { colors, font, listColors, radius } from '../lib/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreate: (name: string, isGrocery: boolean, color: string) => void;
  defaultColor: string;
}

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
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={font.h2}>New list</Text>
          <TextInput
            autoFocus
            value={name}
            onChangeText={setName}
            placeholder="e.g. Weekly groceries"
            placeholderTextColor={colors.inkSoft}
            style={styles.input}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={font.body}>🛒 Grocery list</Text>
              <Text style={font.small}>Can remind you near a store</Text>
            </View>
            <Switch value={grocery} onValueChange={setGrocery} trackColor={{ true: colors.frosting }} />
          </View>
          <Text style={[font.small, { marginTop: 12 }]}>Frosting</Text>
          <View style={styles.colors}>
            {listColors.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={[styles.swatch, { backgroundColor: c }, c === color && styles.swatchOn]}
              />
            ))}
          </View>
          <Pressable style={styles.primary} onPress={submit}>
            <Text style={styles.primaryText}>Create list</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(74,44,42,0.35)' },
  sheet: { backgroundColor: colors.surface, padding: 20, paddingBottom: 36, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  input: {
    marginTop: 12,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 17,
    color: colors.ink,
  },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  colors: { flexDirection: 'row', gap: 10, marginTop: 8 },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: colors.ink },
  primary: { backgroundColor: colors.frosting, padding: 14, borderRadius: radius.md, alignItems: 'center', marginTop: 20 },
  primaryText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
