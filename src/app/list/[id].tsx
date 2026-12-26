import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextStyle, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeadlineSheet, formatDeadline } from '../../components/DeadlineSheet';
import { Donut } from '../../components/Donut';
import { HandStrike } from '../../components/HandStrike';
import { HandButton, RuledLines, TornEdge, Desk } from '../../components/Paper';
import { confirm } from '../../lib/confirm';
import { goBack } from '../../lib/nav';
import { buzz, play } from '../../lib/sfx';
import { canEdit, MAX_ITEM, MAX_NAME, myRole, useStore } from '../../lib/store';
import { colors, fonts, LINE } from '../../lib/theme';
import { Item, ROLE_INFO } from '../../lib/types';

const HEADER = LINE * 3; // title area above the first rule line
const MARGIN_X = 46;

export default function ListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const list = store.state.lists.find((l) => l.id === id);
  const draft = useRef('');
  const addInput = useRef<(() => void) | null>(null); // puts what is being written on the list
  const [editingName, setEditingName] = useState(false);
  const [deadlineFor, setDeadlineFor] = useState<'list' | Item | null>(null);
  const [justToggled, setJustToggled] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const tossTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopTimer = () => {
    if (tossTimer.current) clearTimeout(tossTimer.current);
    tossTimer.current = null;
  };
  useEffect(() => stopTimer, []);

  // in the middle of something? then the game waits (the "Crumple & throw it!" button is there)
  const busy = useRef(false);
  useEffect(() => {
    busy.current = editingName || editingItem !== null || menuFor !== null || deadlineFor !== null;
  });

  // keep the writing line in view: after adding an item, and when the keyboard opens
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const justAdded = useRef(false);
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      if (inputRef.current?.isFocused()) scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => sub.remove();
  }, []);

  if (!list) {
    return (
      <Desk style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Text style={styles.gone}>This list is gone 🍩</Text>
        <HandButton label="Back" onPress={() => goBack()} />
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
    stopTimer();
    // last one crossed out: off to the game (unless something changes in the next moment)
    if (allDoneNow)
      tossTimer.current = setTimeout(() => {
        const l = store.getList(list.id);
        if (!busy.current && !draft.current.trim() && l && l.items.length > 0 && l.items.every((i) => i.done)) router.push(`/toss/${list.id}`);
      }, 900);
  };

  const openGame = () => {
    stopTimer(); // or a second game would open on top of this one
    if (draft.current.trim()) return addInput.current?.(); // still something being written: that goes on the list first
    router.push(`/toss/${list.id}`);
  };

  const add = (text: string) => {
    stopTimer(); // adding something means the list isn't finished
    justAdded.current = !!text.trim();
    store.addItem(list.id, text);
    inputRef.current?.focus();
  };
  const saveName = (text: string) => {
    if (text.trim() && text.trim() !== list.name) store.updateList(list.id, { name: text });
  };

  return (
    <Desk>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          {/* on the desk, above the pad */}
          <View style={styles.topBar}>
            <Pressable onPress={() => goBack()} hitSlop={12} accessibilityLabel="Back" style={styles.topButton}>
              <Text style={styles.deskText}>‹ lists</Text>
            </Pressable>
            {role === 'owner' && (
              <Pressable
                hitSlop={12}
                accessibilityLabel="Delete list"
                style={styles.topButton}
                onPress={() =>
                  confirm('Delete list?', `"${list.name}" will be removed without throwing it.`, 'Delete', () => {
                    store.deleteList(list.id);
                    goBack();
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
              <ScrollView
                ref={scrollRef}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ flexGrow: 1 }}
                onContentSizeChange={() => {
                  if (justAdded.current) scrollRef.current?.scrollToEnd({ animated: true });
                  justAdded.current = false;
                }}
              >
                <View style={{ flexGrow: 1, minHeight: '100%' }}>
                  <RuledLines top={HEADER} marginX={MARGIN_X} />

                  {/* title area */}
                  <View style={styles.header}>
                    <Donut size={74} pose="basket" holeColor={list.color} />
                    <View style={{ flex: 1 }}>
                      {editingName ? (
                        <EditInput
                          text={list.name}
                          maxLength={MAX_NAME}
                          style={[styles.title, { outlineWidth: 0 }]}
                          onSave={saveName}
                          onClose={() => setEditingName(false)}
                        />
                      ) : (
                        <Pressable
                          onPress={() => {
                            if (!editable) return;
                            setEditingName(true);
                          }}
                        >
                          <Text style={styles.title} numberOfLines={1}>
                            {list.name}
                          </Text>
                        </Pressable>
                      )}
                      <View style={styles.meta}>
                        <Pressable disabled={!editable} onPress={() => setDeadlineFor('list')} style={styles.deadline}>
                          <Text style={styles.pencil}>⏰ {list.deadline ? formatDeadline(list.deadline) : 'no deadline'}</Text>
                        </Pressable>
                        {list.members.length > 1 && (
                          <Text style={styles.pencil}>
                            · {list.members.map((m) => `${m.name} (${ROLE_INFO[m.role].label.toLowerCase()})`).join(', ')}
                          </Text>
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
                      }}
                      onEditEnd={() => setEditingItem((cur) => (cur === item.id ? null : cur))}
                      onToggle={() => toggle(item)}
                      onLongPress={() => {
                        setMenuFor(menuFor === item.id ? null : item.id);
                        store.tipDone('menu');
                      }}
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
                      <AddInput inputRef={inputRef} draft={draft} submitRef={addInput} onAdd={add} onLeave={(text) => store.addItem(list.id, text)} />
                    </View>
                  )}

                  {allDone && (
                    <View style={styles.doneBox}>
                      <Text style={styles.doneText}>All done! ✓</Text>
                      <HandButton label="✊ Crumple & throw it!" big onPress={openGame} color={colors.danger} />
                    </View>
                  )}

                  {editable && !allDone && !store.state.tips.menu && (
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

/** The writing line. It keeps its own text, so typing doesn't redraw the whole list (slow in long lists). */
function AddInput({
  inputRef,
  draft,
  submitRef,
  onAdd,
  onLeave,
}: {
  inputRef: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  draft: React.RefObject<string>;
  submitRef: React.RefObject<(() => void) | null>;
  onAdd: (text: string) => void;
  /** The screen closes while something is still written here: keep it. */
  onLeave: (text: string) => void;
}) {
  const [text, setText] = useState('');
  const change = (t: string) => {
    draft.current = t;
    setText(t);
  };
  const submit = () => {
    change('');
    onAdd(text);
  };
  const leave = useRef(onLeave);
  useEffect(() => {
    submitRef.current = submit;
    leave.current = onLeave;
  });
  useEffect(
    () => () => {
      if (draft.current.trim()) leave.current(draft.current);
      draft.current = '';
    },
    [draft],
  );
  return (
    <TextInput
      ref={inputRef}
      maxLength={MAX_ITEM}
      value={text}
      onChangeText={change}
      placeholder="+ write something…"
      placeholderTextColor={colors.hint}
      style={[styles.itemText, styles.input]}
      returnKeyType="done"
      blurOnSubmit={false}
      onSubmitEditing={submit}
    />
  );
}

/** Text being edited. Saved once: on Enter, when the keyboard closes, or when the screen closes (phone back). */
function EditInput({
  text,
  maxLength,
  style,
  onSave,
  onClose,
}: {
  text: string;
  maxLength: number;
  style: StyleProp<TextStyle>;
  onSave: (text: string) => void;
  onClose: () => void;
}) {
  const typed = useRef(text);
  const saved = useRef(false);
  const save = useRef(onSave);
  useEffect(() => {
    save.current = onSave;
  });
  const commit = () => {
    if (saved.current) return;
    saved.current = true;
    save.current(typed.current);
  };
  const finish = () => {
    commit();
    onClose();
  };
  useEffect(() => commit, []);
  return (
    <TextInput
      autoFocus
      defaultValue={text}
      maxLength={maxLength}
      style={style}
      onChangeText={(t) => (typed.current = t)}
      onSubmitEditing={finish}
      onBlur={finish}
    />
  );
}

const HOLD_MS = 350;
/** When a touch really happened (browsers and phones name it differently). */
const when = (e: GestureResponderEvent) => e.nativeEvent.timestamp ?? (e.nativeEvent as unknown as { timeStamp: number }).timeStamp ?? 0;

/** Redrawn only when something about this line changes (the handlers always work on the newest list). */
const ItemLine = React.memo(ItemLineView, (a, b) =>
  a.item === b.item && a.animate === b.animate && a.editable === b.editable && a.menuOpen === b.menuOpen && a.editing === b.editing,
);

function ItemLineView({
  item,
  animate,
  editable,
  menuOpen,
  editing,
  onEdit,
  onRename,
  onEditEnd,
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
  onEditEnd: () => void;
  onToggle: () => void;
  onLongPress: () => void;
  onDeadline: () => void;
  onDelete: () => void;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  // The menu opens under the finger that is still holding the line. In a browser, letting go would then
  // press "erase" by itself, so the menu only listens after that finger is up.
  const holding = useRef(false);
  const hold = () => {
    holding.current = true;
    onLongPress();
  };
  // When the phone is busy, the hold can be noticed too late and look like a tap. So check how long the finger was really down.
  const downAt = useRef(0);
  const tapped = (e: GestureResponderEvent) => {
    const long = downAt.current > 0 && when(e) - downAt.current >= HOLD_MS;
    downAt.current = 0;
    if (long) onLongPress();
    else onToggle();
  };
  const letGo = () => setTimeout(() => (holding.current = false), 60);
  const menuButton = (fn: () => void) => ({
    style: styles.menuButton,
    accessibilityRole: 'button' as const,
    onPressIn: () => (holding.current = false),
    onPress: () => {
      if (!holding.current) fn();
    },
  });
  const overdue = item.deadline !== undefined && !item.done && item.deadline < Date.now();
  if (editing) {
    return (
      <View style={styles.row}>
        <EditInput text={item.text} maxLength={MAX_ITEM} style={[styles.itemText, styles.input]} onSave={onRename} onClose={onEditEnd} />
      </View>
    );
  }
  const due = item.deadline !== undefined && !item.done ? formatDeadline(item.deadline) : null;
  return (
    <View>
      <Pressable
        onTouchStart={(e) => (downAt.current = when(e))}
        onPress={tapped}
        onLongPress={hold}
        onPressOut={letGo}
        delayLongPress={HOLD_MS}
        disabled={!editable}
        style={styles.row}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.done }}
        accessibilityLabel={due ? `${item.text}, due ${due}` : item.text}
        accessibilityActions={[
          { name: 'activate' },
          { name: 'edit', label: 'Edit' },
          { name: 'deadline', label: 'Deadline' },
          { name: 'erase', label: 'Erase' },
        ]}
        onAccessibilityAction={(e) => {
          const act = { activate: onToggle, edit: onEdit, deadline: onDeadline, erase: onDelete }[e.nativeEvent.actionName];
          act?.();
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <View
            style={{ alignSelf: 'flex-start', maxWidth: '100%' }}
            onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
          >
            <Text style={[styles.itemText, item.done && { opacity: 0.75 }]} numberOfLines={1}>
              {item.text}
            </Text>
            {item.done && size.w > 0 && <HandStrike seed={item.id} width={size.w} height={size.h} animate={animate} />}
          </View>
        </View>
        <View style={{ flex: 1 }} />
        {due && (
          <Text style={[styles.pencil, { flexShrink: 0, marginLeft: 8 }, overdue && { color: colors.danger }]} numberOfLines={1}>
            ⏰ {due}
          </Text>
        )}
      </Pressable>
      {menuOpen && (
        <View style={styles.menu}>
          <Pressable {...menuButton(onEdit)}>
            <Text style={styles.menuText}>✎ edit</Text>
          </Pressable>
          <Pressable {...menuButton(onDeadline)}>
            <Text style={styles.menuText}>⏰ deadline</Text>
          </Pressable>
          <Pressable {...menuButton(onDelete)}>
            <Text style={[styles.menuText, { color: colors.danger }]}>✕ erase</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
  topButton: { paddingVertical: 6, minHeight: 45, justifyContent: 'center' },
  // bigger to tap than it looks
  deadline: { paddingTop: 8, marginTop: -8, paddingBottom: 16, marginBottom: -16, paddingRight: 20 },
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
  title: { fontFamily: fonts.handBold, fontSize: 40, color: colors.ink, padding: 0, paddingRight: 5 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  pencil: { paddingRight: 5, fontFamily: fonts.print, fontSize: 14, color: colors.pencil },
  row: {
    height: LINE,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: MARGIN_X + 12,
    paddingRight: 12,
    paddingBottom: 2,
  },
  itemText: { paddingRight: 5, fontFamily: fonts.hand, fontSize: 30, lineHeight: 34, color: colors.ink },
  input: { flex: 1, minWidth: 0, padding: 0, margin: 0, height: 34, outlineWidth: 0 },
  // on the next line of the page, with room for a finger around each word
  menu: { height: LINE, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', maxWidth: 330, paddingLeft: MARGIN_X + 6, paddingRight: 12 },
  menuButton: { height: 44, justifyContent: 'center', paddingHorizontal: 6 },
  menuText: { fontFamily: fonts.handBold, fontSize: 20, color: colors.ink },
  doneBox: { alignItems: 'center', marginTop: LINE * 0.5, gap: 6 },
  doneText: { fontFamily: fonts.handBold, fontSize: 36, color: colors.danger, transform: [{ rotate: '-3deg' }] },
});
