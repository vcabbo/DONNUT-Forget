import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts } from '../lib/theme';
import { Desk, RuledLines, TornEdge } from './Paper';

/** A white notebook page on the desk, for settings-like screens. */
export function NotebookPage({ title, seed, children }: { title: string; seed: string; children: React.ReactNode }) {
  return (
    <Desk>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {/* so the keyboard never covers what you type */}
        <KeyboardAvoidingView style={styles.pad} behavior="padding" enabled={Platform.OS === 'android'}>
          <TornEdge seed={seed} color={colors.paperWhite} />
          <View style={styles.page}>
            <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
              <View style={{ flexGrow: 1, paddingLeft: 58, paddingRight: 16, paddingBottom: 40 }}>
                <RuledLines top={72} marginX={44} />
                <Text style={styles.title}>{title}</Text>
                {children}
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Desk>
  );
}

export const notebook = StyleSheet.create({
  h: { fontFamily: fonts.handBold, fontSize: 30, color: colors.ink, marginTop: 14 },
  text: { fontFamily: fonts.hand, fontSize: 25, color: colors.ink },
  small: { fontFamily: fonts.print, fontSize: 15, color: colors.pencil },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
});

const styles = StyleSheet.create({
  pad: {
    flex: 1,
    marginHorizontal: 10,
    marginTop: 6,
    shadowColor: '#3A2410',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 2, height: 6 },
    elevation: 6,
    transform: [{ rotate: '0.4deg' }],
  },
  page: { flex: 1, backgroundColor: colors.paperWhite, overflow: 'hidden' },
  title: { fontFamily: fonts.handBold, fontSize: 46, color: colors.ink, height: 72, paddingTop: 8 },
});
