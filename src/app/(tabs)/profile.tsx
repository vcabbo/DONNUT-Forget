import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Donut } from '../../components/Donut';
import { notebook, NotebookPage } from '../../components/NotebookPage';
import { HandBox } from '../../components/Paper';
import { useStore } from '../../lib/store';
import { colors, fonts } from '../../lib/theme';
import { ROLE_INFO, Role } from '../../lib/types';

export default function ProfileScreen() {
  const { state, setProfileName } = useStore();
  const [name, setName] = useState(state.profile.name);
  const { game } = state;

  const items = state.lists.reduce((n, l) => n + l.items.length, 0);
  const done = state.lists.reduce((n, l) => n + l.items.filter((i) => i.done).length, 0);
  const accuracy = game.throws ? Math.round((game.hits / game.throws) * 100) : 0;

  return (
    <NotebookPage title="Me" seed="profile">
      <View style={styles.top}>
        <Donut size={96} pose="wave" holeColor={colors.paperWhite} />
        <View style={{ flex: 1 }}>
          <TextInput
            value={name}
            onChangeText={setName}
            onEndEditing={() => setProfileName(name)}
            onBlur={() => setProfileName(name)}
            style={styles.name}
            placeholder="your name"
            placeholderTextColor="rgba(34,52,143,0.35)"
          />
          <Text style={notebook.small}>tap your name to change it</Text>
        </View>
      </View>

      <Text style={notebook.h}>🏀 Throwing</Text>
      <View style={styles.stats}>
        <Stat seed="st1" n={`🔥${game.streak}`} label="streak" color={colors.danger} />
        <Stat seed="st2" n={`${game.best}`} label="best" />
        <Stat seed="st3" n={`${game.swishes}`} label="swishes" />
        <Stat seed="st4" n={`${accuracy}%`} label="in the bin" />
      </View>

      <Text style={notebook.h}>📝 Lists</Text>
      <Text style={notebook.text}>
        {state.lists.length} lists · {items - done} to get · {done} crossed out · {state.trash.length} in the trash
      </Text>

      <Text style={notebook.h}>👥 Roles in a shared list</Text>
      {(Object.keys(ROLE_INFO) as Role[]).map((r) => (
        <Text key={r} style={notebook.text}>
          <Text style={{ fontFamily: fonts.handBold }}>{ROLE_INFO[r].label}:</Text> {ROLE_INFO[r].description}
        </Text>
      ))}
      <Text style={[notebook.small, { marginTop: 8 }]}>
        Inviting people is coming soon. Shared lists will be saved on their phones too, so they work offline.
      </Text>
    </NotebookPage>
  );
}

function Stat({ seed, n, label, color = colors.ink }: { seed: string; n: string; label: string; color?: string }) {
  return (
    <HandBox seed={seed} style={styles.stat}>
      <Text style={[styles.statN, { color }]}>{n}</Text>
      <Text style={notebook.small}>{label}</Text>
    </HandBox>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -40 },
  name: { fontFamily: fonts.handBold, fontSize: 40, color: colors.ink, padding: 0, outlineWidth: 0 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  stat: { paddingHorizontal: 12, paddingVertical: 6, alignItems: 'center', minWidth: 70 },
  statN: { fontFamily: fonts.handBold, fontSize: 30 },
});
