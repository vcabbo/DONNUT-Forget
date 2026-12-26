import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { notebook, NotebookPage } from '../../components/NotebookPage';
import { HandButton, HandCheck } from '../../components/Paper';
import { THROW_STYLES } from '../../game/styles';
import { ensureNotifications } from '../../lib/notifications';
import { MAX_NAME, useStore } from '../../lib/store';
import { currentPosition, findNearbyStores, MAX_AUTO_STORES, requestLocationAccess } from '../../lib/storeReminders';
import { colors } from '../../lib/theme';

export default function SettingsScreen() {
  const { state, updateSettings, pinStore, removeStore } = useStore();
  const { settings } = state;
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinName, setPinName] = useState('');
  const [notifMsg, setNotifMsg] = useState<string | null>(null);
  const working = useRef(0);

  const run = async (fn: () => Promise<void>) => {
    working.current++;
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      working.current--;
      setBusy(working.current > 0);
    }
  };
  /** From a button: a second tap while it is still working does nothing (no double pins). */
  const tap = (fn: () => Promise<void>) => () => {
    if (!working.current) fn();
  };

  const refreshAutoStores = () =>
    run(async () => {
      const here = await currentPosition();
      const found = await findNearbyStores(here, MAX_AUTO_STORES(settings.pinnedStores.length));
      updateSettings({ autoStoresCache: found });
      setMsg(found.length ? `Found ${found.length} grocery stores near you.` : 'No grocery stores found within 3 km.');
    });

  const toggleReminders = (on: boolean) =>
    run(async () => {
      if (!on) return updateSettings({ storeReminders: false });
      const problem = await requestLocationAccess();
      if (problem) {
        setMsg(problem);
        return;
      }
      updateSettings({ storeReminders: true });
      if (settings.autoStores && settings.autoStoresCache.length === 0) await refreshAutoStores();
    });

  const pinHere = () =>
    run(async () => {
      const problem = await requestLocationAccess();
      if (problem) {
        setMsg(problem);
        return;
      }
      const here = await currentPosition();
      pinStore({ name: pinName.trim() || 'My store', ...here });
      setPinName('');
      setMsg('Store pinned 📍');
    });

  return (
    <NotebookPage title="Settings" seed="settings">
      <Text style={notebook.h}>🛒 Store reminders</Text>
      <View style={notebook.row}>
        <HandCheck seed="remind" label="remind me near a grocery store" checked={settings.storeReminders} onPress={tap(() => toggleReminders(!settings.storeReminders))} />
        <Text style={[notebook.text, { flex: 1 }]}>remind me near a grocery store</Text>
      </View>
      <Text style={notebook.small}>
        Only for grocery lists that are 3+ days old and still have things to get. Needs location.
      </Text>

      <View style={{ opacity: settings.storeReminders ? 1 : 0.45 }} pointerEvents={settings.storeReminders ? 'auto' : 'none'}>
        <View style={notebook.row}>
          <HandCheck seed="auto" label="find stores for me" checked={settings.autoStores} onPress={() => updateSettings({ autoStores: !settings.autoStores })} />
          <Text style={[notebook.text, { flex: 1 }]}>find stores for me</Text>
        </View>
        <Text style={notebook.small}>Supermarkets within 3 km, from OpenStreetMap.</Text>
        {settings.autoStores && (
          <>
            <HandButton label="find stores near me now" onPress={tap(refreshAutoStores)} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
            {settings.autoStoresCache.slice(0, 6).map((s) => (
              <Text key={s.id} style={notebook.text}>
                · {s.name}
              </Text>
            ))}
            {settings.autoStoresCache.length > 6 && <Text style={notebook.small}>…and {settings.autoStoresCache.length - 6} more</Text>}
          </>
        )}

        <Text style={notebook.h}>📍 My stores</Text>
        <Text style={notebook.small}>Standing in your favourite store? Pin it.</Text>
        <View style={notebook.row}>
          <TextInput
            value={pinName}
            onChangeText={setPinName}
            maxLength={MAX_NAME}
            placeholder="store name…"
            placeholderTextColor={colors.hint}
            style={[notebook.text, styles.input]}
          />
          <HandButton label="pin here" onPress={tap(pinHere)} color={colors.danger} />
        </View>
        {settings.pinnedStores.map((s) => (
          <View key={s.id} style={notebook.row}>
            <Text style={[notebook.text, { flex: 1 }]}>📍 {s.name}</Text>
            <Pressable onPress={() => removeStore(s.id)} accessibilityLabel={`Remove ${s.name}`} style={styles.remove}>
              <Text style={[notebook.text, { color: colors.danger }]}>✕</Text>
            </Pressable>
          </View>
        ))}
      </View>

      {busy && <ActivityIndicator color={colors.ink} style={{ marginTop: 8 }} />}
      {msg && <Text style={[notebook.text, { color: colors.danger, marginTop: 8 }]}>{msg}</Text>}

      <Text style={notebook.h}>🏀 Throw style</Text>
      {THROW_STYLES.map((t) => (
        <View key={t.id} style={notebook.row}>
          <HandCheck role="radio" label={t.label} seed={'style' + t.id} checked={settings.throwStyle === t.id} onPress={() => updateSettings({ throwStyle: t.id })} />
          <Pressable onPress={() => updateSettings({ throwStyle: t.id })} style={{ flex: 1 }}>
            <Text style={notebook.text}>{t.label}</Text>
            <Text style={notebook.small}>{t.hint}</Text>
          </Pressable>
        </View>
      ))}

      <Text style={notebook.h}>🔔 Sound & notifications</Text>
      <View style={notebook.row}>
        <HandCheck seed="sound" label="game sounds" checked={settings.sound} onPress={() => updateSettings({ sound: !settings.sound })} />
        <Text style={[notebook.text, { flex: 1 }]}>game sounds (crunch, swish…)</Text>
      </View>
      <HandButton
        label="check notifications"
        onPress={async () => setNotifMsg((await ensureNotifications()) ? 'Notifications are on ✓' : 'Notifications are off. Turn them on in your phone settings.')}
        style={{ alignSelf: 'flex-start', marginTop: 10 }}
      />
      {notifMsg && <Text style={[notebook.text, { color: colors.danger, marginTop: 8 }]}>{notifMsg}</Text>}

      <Text style={[notebook.small, { marginTop: 24 }]}>Everything is saved on this phone, so the app works offline.</Text>
    </NotebookPage>
  );
}

const styles = StyleSheet.create({
  remove: { width: 44, height: 44, marginVertical: -6, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, padding: 0, height: 36, borderBottomWidth: 1.5, borderColor: colors.inkSoft, outlineWidth: 0 },
});
