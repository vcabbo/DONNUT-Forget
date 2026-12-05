import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeadlineSheet, formatDeadline } from '../../components/DeadlineSheet';
import { Donut } from '../../components/Donut';
import { HandStrike } from '../../components/HandStrike';
import { HandButton, RuledLines, TornEdge, Desk } from '../../components/Paper';
import { buzz, play } from '../../lib/sfx';
import { canEdit, MAX_ITEM, MAX_NAME, myRole, useStore } from '../../lib/store';
import { colors, fonts, LINE } from '../../lib/theme';
import { Item, ROLE_INFO } from '../../lib/types';

const HEADER = LINE * 3; // title area above the first rule line
const MARGIN_X = 46;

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
  const [justToggled, setJustToggled] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const nameText = useRef('');
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const tossTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (tossTimer.current) clearTimeout(tossTimer.current);
  }, []);

  if (!list) {
    return (
      <Desk style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Text style={styles.gone}>This list is gone 🍩</Text>
        <HandButton label="Back" onPress={() => router.back()} />
      </Desk>
    );
  }

  const role = myRole(list, store.state.profile.id);
  const editable = canEdit(role);
  const allDone = list.items.length > 0 && list.items.every((i) => i.done);

  const toggle = (item: Item) => {
    if (!editable) return;
    setMenuFor(null);
    setJustToggled(item.id);
    if (!item.done) {
      play('pen', 0.8);
      buzz.light();
    }
    const allDoneNow = store.toggleItem(list.id, item.id);
    if (tossTimer.current) clearTimeout(tossTimer.current);
    // last one crossed out: off to the game (unless something changes in the next moment)
    if (allDoneNow)
      tossTimer.current = setTimeout(() => {
        const l = store.getList(list.id);
        if (l && l.items.length > 0 && l.items.every((i) => i.done)) router.push(`/toss/${list.id}`);
      }, 900);
  };

  const add = () => {
    if (tossTimer.current) clearTimeout(tossTimer.current); // adding something means the list isn't finished
    store.addItem(list.id, draft);
    setDraft('');
    inputRef.current?.focus();
  };
  const saveName = (text: string) => {
    if (text.trim() && text.trim() !== list.name) store.updateList(list.id, { name: text });
    setEditingName(false);
  };

  return (
    <Desk>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {/* on the desk, above the pad */}
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
              <Text style={styles.deskText}>‹ lists</Text>
            </Pressable>
            {role === 'owner' && (
              <Pressable
                hitSlop={12}
                accessibilityLabel="Delete list"
                onPress={() =>
                  confirm('Delete list?', `"${list.name}" will be removed without throwing it.`, () => {
                    store.deleteList(list.id);
                    router.back();
                  })
                }
              >
                <Text style={styles.deskText}>delete</Text>
              </Pressable>
            )}
          </View>

          {/* the legal pad page */}
          <View style={styles.pad}>
            <TornEdge seed={list.id} color={list.color} />
            <View style={[styles.page, { backgroundColor: list.color }]}>
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
                <View style={{ flexGrow: 1, minHeight: '100%' }}>
                  <RuledLines top={HEADER} marginX={MARGIN_X} />

                  {/* title area */}
                  <View style={styles.header}>
                    <Donut size={74} pose="basket" holeColor={list.color} />
                    <View style={{ flex: 1 }}>
                      {editingName ? (
                        <TextInput
                          autoFocus
                          defaultValue={list.name}
                          maxLength={MAX_NAME}
                          style={[styles.title, { outlineWidth: 0 }]}
                          onChangeText={(t) => (nameText.current = t)}
                          onSubmitEditing={() => saveName(nameText.current)}
                          onBlur={() => saveName(nameText.current)}
                        />
                      ) : (
                        <Pressable
                          onPress={() => {
                            if (!editable) return;
                            nameText.current = list.name;
                            setEditingName(true);
                          }}
                        >
                          <Text style={styles.title} numberOfLines={1}>
                            {list.name}
                          </Text>
                        </Pressable>
                      )}
                      <View style={styles.meta}>
                        <Pressable disabled={!editable} onPress={() => setDeadlineFor('list')}>
                          <Text style={styles.pencil}>⏰ {list.deadline ? formatDeadline(list.deadline) : 'no deadline'}</Text>
                        </Pressable>
                        <Text style={styles.pencil}>
                          · {list.members.map((m) => `${m.name} (${ROLE_INFO[m.role].label.toLowerCase()})`).join(', ')}
                        </Text>
                        {role === 'owner' && (
                          <Pressable
                            onPress={() =>
                              Alert.alert('Invite people', 'Sharing lists with other phones is coming in the next version! 🍩')
                            }
                          >
                            <Text style={[styles.pencil, { color: colors.frostingDark }]}> + invite</Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* items, one per line */}
                  {list.items.map((item) => (
                    <ItemLine
                      key={item.id}
                      item={item}
                      animate={justToggled === item.id && item.done}
                      editable={editable}
                      menuOpen={menuFor === item.id}
                      editing={editingItem === item.id}
                      onEdit={() => {
                        setMenuFor(null);
                        setEditingItem(item.id);
                      }}
                      onRename={(text) => {
                        store.renameItem(list.id, item.id, text);
                        setEditingItem(null);
                      }}
                      onToggle={() => toggle(item)}
                      onLongPress={() => editable && setMenuFor(menuFor === item.id ? null : item.id)}
                      onDeadline={() => {
                        setMenuFor(null);
                        setDeadlineFor(item);
                      }}
                      onDelete={() => {
                        setMenuFor(null);
                        store.deleteItem(list.id, item.id);
                      }}
                    />
                  ))}

                  {editable && (
                    <View style={styles.row}>
                      <TextInput
                        ref={inputRef}
                        maxLength={MAX_ITEM}
                        value={draft}
                        onChangeText={setDraft}
                        placeholder="+ write something…"
                        placeholderTextColor="rgba(34,52,143,0.35)"
                        style={[styles.itemText, styles.input]}
                        returnKeyType="done"
                        blurOnSubmit={false}
                        onSubmitEditing={add}
                      />
                    </View>
                  )}

                  {allDone && (
                    <View style={styles.doneBox}>
                      <Text style={styles.doneText}>All done! ✓</Text>
                      <HandButton label="✊ Crumple & throw it!" big onPress={() => router.push(`/toss/${list.id}`)} color={colors.danger} />
                    </View>
                  )}

                  {list.items.length === 0 && (
                    <Text style={[styles.pencil, { marginLeft: MARGIN_X + 12, marginTop: 6 }]}>
                      tip: tap an item to cross it out · hold it for more
                    </Text>
                  )}
                  {!editable && <Text style={[styles.pencil, { textAlign: 'center', marginTop: 12 }]}>You can only read this list.</Text>}
                </View>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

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
    </Desk>
  );
}

function ItemLine({
  item,
  animate,
  editable,
  menuOpen,
  editing,
  onEdit,
  onRename,
  onToggle,
  onLongPress,
  onDeadline,
  onDelete,
}: {
  item: Item;
  animate: boolean;
  editable: boolean;
  menuOpen: boolean;
  editing: boolean;
  onEdit: () => void;
  onRename: (text: string) => void;
  onToggle: () => void;
  onLongPress: () => void;
  onDeadline: () => void;
  onDelete: () => void;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const overdue = item.deadline !== undefined && !item.done && item.deadline < Date.now();
  if (editing) {
    let text = item.text;
    return (
      <View style={styles.row}>
        <TextInput
          autoFocus
          defaultValue={item.text}
          maxLength={MAX_ITEM}
          onChangeText={(t) => (text = t)}
          onSubmitEditing={() => onRename(text)}
          onBlur={() => onRename(text)}
          style={[styles.itemText, styles.input]}
        />
      </View>
    );
  }
  return (
    <Pressable onPress={onToggle} onLongPress={onLongPress} delayLongPress={350} disabled={!editable} style={styles.row}>
      <View style={{ flexShrink: 1 }}>
        <View
          style={{ alignSelf: 'flex-start' }}
          onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        >
          <Text style={[styles.itemText, item.done && { opacity: 0.75 }]} numberOfLines={1}>
            {item.text}
          </Text>
          {item.done && size.w > 0 && <HandStrike seed={item.id} width={size.w} height={size.h} animate={animate} />}
        </View>
      </View>
      <View style={{ flex: 1 }} />
      {menuOpen ? (
        <View style={styles.menu}>
          <Pressable onPress={onEdit} hitSlop={6}>
            <Text style={styles.menuText}>✎ edit</Text>
          </Pressable>
          <Pressable onPress={onDeadline} hitSlop={6}>
            <Text style={styles.menuText}>⏰ deadline</Text>
          </Pressable>
          <Pressable onPress={onDelete} hitSlop={6}>
            <Text style={[styles.menuText, { color: colors.danger }]}>✕ erase</Text>
          </Pressable>
        </View>
      ) : (
        item.deadline !== undefined &&
        !item.done && (
          <Text style={[styles.pencil, overdue && { color: colors.danger }]} numberOfLines={1}>
            ⏰ {formatDeadline(item.deadline)}
          </Text>
        )
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 6 },
  deskText: { fontFamily: fonts.handBold, fontSize: 26, color: '#4A2E14' },
  gone: { fontFamily: fonts.handBold, fontSize: 34, color: '#4A2E14', marginBottom: 12 },
  pad: {
    flex: 1,
    marginHorizontal: 10,
    marginBottom: 6,
    shadowColor: '#3A2410',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 2, height: 6 },
    elevation: 6,
    transform: [{ rotate: '-0.5deg' }],
  },
  page: { flex: 1, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, overflow: 'hidden' },
  header: { height: HEADER, flexDirection: 'row', alignItems: 'center', paddingLeft: 4, paddingRight: 12, gap: 2 },
  title: { fontFamily: fonts.handBold, fontSize: 40, color: colors.ink, padding: 0 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  pencil: { fontFamily: fonts.print, fontSize: 14, color: colors.pencil },
  row: {
    height: LINE,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: MARGIN_X + 12,
    paddingRight: 12,
    paddingBottom: 2,
  },
  itemText: { fontFamily: fonts.hand, fontSize: 30, lineHeight: 34, color: colors.ink },
  input: { flex: 1, padding: 0, margin: 0, height: 34, outlineWidth: 0 },
  menu: { flexDirection: 'row', gap: 14, paddingBottom: 6 },
  menuText: { fontFamily: fonts.handBold, fontSize: 20, color: colors.ink },
  doneBox: { alignItems: 'center', marginTop: LINE * 0.5, gap: 6 },
  doneText: { fontFamily: fonts.handBold, fontSize: 36, color: colors.danger, transform: [{ rotate: '-3deg' }] },
});
