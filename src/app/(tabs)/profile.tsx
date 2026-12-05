import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Donut } from '../../components/Donut';
import { useStore } from '../../lib/store';
import { colors, font, radius } from '../../lib/theme';
import { ROLE_INFO, Role } from '../../lib/types';

export default function ProfileScreen() {
  const { state, setProfileName } = useStore();
  const [name, setName] = useState(state.profile.name);

  const lists = state.lists.length;
  const items = state.lists.reduce((n, l) => n + l.items.length, 0);
  const done = state.lists.reduce((n, l) => n + l.items.filter((i) => i.done).length, 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 16, paddingBottom: 40 }}>
        <View style={{ alignItems: 'center' }}>
          <Donut size={120} pose="idle" />
          <TextInput
            value={name}
            onChangeText={setName}
            onEndEditing={() => setProfileName(name)}
            onBlur={() => setProfileName(name)}
            style={[font.title, styles.name]}
            placeholder="Your name"
            placeholderTextColor={colors.inkSoft}
          />
          <Text style={font.small}>Tap your name to change it</Text>
        </View>

        <View style={styles.stats}>
          <Stat n={lists} label="lists" />
          <Stat n={items - done} label="to get" />
          <Stat n={done} label="done" />
        </View>

        <View style={styles.card}>
          <Text style={font.h2}>👥 Roles in a shared list</Text>
          {(Object.keys(ROLE_INFO) as Role[]).map((r) => (
            <View key={r} style={{ marginTop: 8 }}>
              <Text style={[font.body, { fontWeight: '800' }]}>{ROLE_INFO[r].label}</Text>
              <Text style={font.small}>{ROLE_INFO[r].description}</Text>
            </View>
          ))}
          <Text style={[font.small, { marginTop: 12, fontStyle: 'italic' }]}>
            Inviting people to your lists is coming soon. Lists you share will also be saved on their phones, so they work offline.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={{ fontSize: 26, fontWeight: '900', color: colors.frosting }}>{n}</Text>
      <Text style={font.small}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  name: { textAlign: 'center', minWidth: 160, marginTop: 8 },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, alignItems: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16 },
});
