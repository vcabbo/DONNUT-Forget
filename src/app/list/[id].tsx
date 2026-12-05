import { router, useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeadlineSheet, formatDeadline } from '../../components/DeadlineSheet';
import { Donut } from '../../components/Donut';
import { BackIcon, ClockIcon, TrashIcon } from '../../components/Icons';
import { canEdit, myRole, useStore } from '../../lib/store';
import { colors, font, radius } from '../../lib/theme';
import { Item, ROLE_INFO } from '../../lib/types';

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onYes },
  ]);
}

export default function ListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const list = store.state.lists.find((l) => l.id === id);
  const [draft, setDraft] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [deadlineFor, setDeadlineFor] = useState<'list' | Item | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  if (!list) {
    return (
      <SafeAreaView style={[styles.screen, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={font.h2}>This list is gone 🍩</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 12 }}>
          <Text style={{ color: colors.frosting, fontWeight: '800' }}>Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const role = myRole(list, store.state.profile.id);
  const editable = canEdit(role);
  const items = [...list.items].sort((a, b) => Number(a.done) - Number(b.done));
  const doneCount = list.items.filter((i) => i.done).length;

  const add = () => {
    store.addItem(list.id, draft);
    setDraft('');
    inputRef.current?.focus();
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: list.color }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* top bar */}
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
            <BackIcon color={colors.ink} />
          </Pressable>
          <View style={{ flex: 1 }} />
          {role === 'owner' && (
            <Pressable
              hitSlop={12}
              accessibilityLabel="Delete list"
              onPress={() =>
                confirm('Delete list?', `"${list.name}" and all its items will be removed.`, () => {
                  store.deleteList(list.id);
                  router.back();
                })
              }
            >
              <TrashIcon color={colors.ink} size={22} />
            </Pressable>
          )}
        </View>

        {/* the paper card from the sketch */}
        <View style={styles.paper}>
          <View style={styles.titleRow}>
            <Donut size={76} pose="basket" />
            <View style={{ flex: 1 }}>
              {editingName ? (
                <TextInput
                  autoFocus
                  defaultValue={list.name}
                  style={[font.title, styles.nameInput]}
                  onSubmitEditing={(e) => {
                    store.updateList(list.id, { name: e.nativeEvent.text.trim() || list.name });
                    setEditingName(false);
                  }}
                  onBlur={() => setEditingName(false)}
                />
              ) : (
                <Pressable onPress={() => editable && setEditingName(true)}>
                  <Text style={font.title} numberOfLines={2}>
                    {list.name}
                  </Text>
                </Pressable>
              )}
              <Pressable
                disabled={!editable}
                onPress={() => setDeadlineFor('list')}
                style={styles.deadlineChip}
              >
                <ClockIcon color={colors.inkSoft} size={14} />
                <Text style={font.small}>{list.deadline ? formatDeadline(list.deadline) : 'Add deadline'}</Text>
              </Pressable>
            </View>
          </View>

          {/* people + roles */}
          <View style={styles.members}>
            {list.members.map((m) => (
              <View key={m.id} style={styles.member}>
                <Text style={styles.memberText}>
                  {m.name} · {ROLE_INFO[m.role].label}
                </Text>
              </View>
            ))}
            {role === 'owner' && (
              <Pressable
                style={[styles.member, { borderStyle: 'dashed' }]}
                onPress={() =>
                  Alert.alert('Invite people', 'Sharing lists with other phones is coming in the next version! 🍩')
                }
              >
                <Text style={[styles.memberText, { color: colors.frostingDark }]}>+ Invite</Text>
              </Pressable>
            )}
          </View>

          <FlatList
            data={items}
            keyExtractor={(i) => i.id}
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 12 }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <ItemRow
                item={item}
                editable={editable}
                onToggle={() => store.toggleItem(list.id, item.id)}
                onDelete={() => store.deleteItem(list.id, item.id)}
                onDeadline={() => setDeadlineFor(item)}
              />
            )}
            ListEmptyComponent={<Text style={[font.small, { paddingVertical: 20 }]}>Nothing here yet. Add your first item below.</Text>}
            ListFooterComponent={
              doneCount > 0 && editable ? (
                <Pressable onPress={() => store.clearDone(list.id)} style={{ paddingVertical: 14 }}>
                  <Text style={{ color: colors.inkSoft, fontWeight: '700' }}>Clear {doneCount} checked item{doneCount > 1 ? 's' : ''}</Text>
                </Pressable>
              ) : undefined
            }
          />

          {editable ? (
            <View style={styles.addRow}>
              <TextInput
                ref={inputRef}
                value={draft}
                onChangeText={setDraft}
                placeholder="Add an item…"
                placeholderTextColor={colors.inkSoft}
                style={styles.addInput}
                returnKeyType="done"
                blurOnSubmit={false}
                onSubmitEditing={add}
              />
              <Pressable style={styles.addBtn} onPress={add} accessibilityLabel="Add item">
                <Text style={{ color: '#fff', fontSize: 26, fontWeight: '900', marginTop: -2 }}>+</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={[font.small, { textAlign: 'center', padding: 12 }]}>You can view this list but not edit it.</Text>
          )}
        </View>
      </KeyboardAvoidingView>

      <DeadlineSheet
        visible={deadlineFor !== null}
        title={deadlineFor === 'list' ? 'List deadline' : `Deadline: ${deadlineFor?.text ?? ''}`}
        value={deadlineFor === 'list' ? list.deadline : deadlineFor?.deadline}
        onClose={() => setDeadlineFor(null)}
        onChange={(d) => {
          if (deadlineFor === 'list') store.setListDeadline(list.id, d);
          else if (deadlineFor) store.setItemDeadline(list.id, deadlineFor.id, d);
        }}
      />
    </SafeAreaView>
  );
}

function ItemRow({
  item,
  editable,
  onToggle,
  onDelete,
  onDeadline,
}: {
  item: Item;
  editable: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onDeadline: () => void;
}) {
  const overdue = item.deadline !== undefined && !item.done && item.deadline < Date.now();
  return (
    <View style={styles.item}>
      <Pressable onPress={onToggle} disabled={!editable} style={styles.itemMain} hitSlop={6}>
        <View style={[styles.check, item.done && styles.checkOn]}>{item.done && <Text style={styles.tick}>✓</Text>}</View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.itemText, item.done && styles.itemDone]}>{item.text}</Text>
          {item.deadline !== undefined && (
            <Text style={[font.small, overdue && { color: colors.danger, fontWeight: '700' }]}>
              ⏰ {formatDeadline(item.deadline)}
            </Text>
          )}
        </View>
      </Pressable>
      {editable && (
        <>
          <Pressable onPress={onDeadline} hitSlop={8} style={styles.iconBtn} accessibilityLabel="Set deadline">
            <ClockIcon color={item.deadline ? colors.frosting : colors.inkSoft} />
          </Pressable>
          <Pressable onPress={onDelete} hitSlop={8} style={styles.iconBtn} accessibilityLabel="Delete item">
            <TrashIcon color={colors.inkSoft} />
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  paper: {
    flex: 1,
    backgroundColor: colors.surface,
    marginHorizontal: 12,
    marginBottom: 8,
    borderRadius: radius.lg,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameInput: { borderBottomWidth: 2, borderColor: colors.frosting, paddingVertical: 2 },
  deadlineChip: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  members: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 },
  member: { borderWidth: 1.5, borderColor: colors.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  memberText: { fontSize: 12, fontWeight: '700', color: colors.inkSoft },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderColor: colors.line,
    paddingVertical: 12,
  },
  itemMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.5,
    borderColor: colors.frosting,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.frosting },
  tick: { color: '#fff', fontWeight: '900', fontSize: 14 },
  itemText: { fontSize: 17, color: colors.ink },
  itemDone: { textDecorationLine: 'line-through', color: colors.inkSoft },
  iconBtn: { padding: 6 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  addInput: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
  },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.frosting,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
