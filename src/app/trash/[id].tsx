import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CrumpledPage } from '../../components/CrumpledPage';
import { Desk, HandButton } from '../../components/Paper';
import { confirm } from '../../lib/confirm';
import { goBack } from '../../lib/nav';
import { useStore } from '../../lib/store';
import { colors, fonts } from '../../lib/theme';

export default function TrashedListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reuseFromTrash, deleteFromTrash } = useStore();
  const { width } = useWindowDimensions();
  const t = state.trash.find((x) => x.list.id === id);

  return (
    <Desk>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={{ alignItems: 'center', padding: 18, gap: 14 }}>
          <View style={styles.top}>
            <HandButton label="‹ back" onPress={() => goBack('/trash')} color="#4A2E14" />
          </View>
          {t ? (
            <>
              <View style={styles.shadow}>
                <CrumpledPage list={t.list} width={Math.min(width - 36, 420)} />
              </View>
              <Text style={styles.note}>
                {t.swish ? '🏀 Swish! Straight in.' : t.hit ? '✓ Went in the bin.' : '↓ Missed… picked up from the floor.'}
                {'\n'}
                {new Date(t.trashedAt).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                {t.tries > 1 ? ` · ${t.tries} throws` : ''}
              </Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <HandButton
                  label="↺ use again"
                  big
                  fill={colors.paperWhite}
                  onPress={() => {
                    reuseFromTrash(t.list.id);
                    router.dismissTo(`/list/${t.list.id}`);
                  }}
                />
                <HandButton
                  label="burn it"
                  big
                  color={colors.danger}
                  fill={colors.paperWhite}
                  onPress={() =>
                    confirm('Burn it?', `"${t.list.name}" will be gone for good.`, 'Burn it', () => {
                      deleteFromTrash(t.list.id);
                      goBack('/trash');
                    })
                  }
                />
              </View>
            </>
          ) : (
            <Text style={styles.note}>This paper is gone.</Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </Desk>
  );
}

const styles = StyleSheet.create({
  top: { alignSelf: 'stretch', flexDirection: 'row' },
  shadow: { shadowColor: '#3A2410', shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 2, height: 6 }, elevation: 6, transform: [{ rotate: '-1.5deg' }] },
  note: { fontFamily: fonts.print, fontSize: 19, color: '#4A2E14', textAlign: 'center' },
});
