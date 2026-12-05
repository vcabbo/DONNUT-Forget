import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TrashIcon } from '../../components/Icons';
import { ensureNotifications } from '../../lib/notifications';
import { useStore } from '../../lib/store';
import { currentPosition, findNearbyStores, MAX_AUTO_STORES, requestLocationAccess } from '../../lib/storeReminders';
import { colors, font, radius } from '../../lib/theme';

export default function SettingsScreen() {
  const { state, updateSettings, pinStore, removeStore } = useStore();
  const { settings } = state;
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinName, setPinName] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 16, paddingBottom: 40 }}>
        <Text style={font.title}>Settings</Text>

        <View style={styles.card}>
          <Row
            title="🛒 Store reminders"
            subtitle="When you walk into a grocery store, get a reminder for grocery lists that are 3+ days old and still have unchecked items. Only works if you allow location."
            value={settings.storeReminders}
            onChange={toggleReminders}
          />
        </View>

        <View style={[styles.card, !settings.storeReminders && { opacity: 0.5 }]} pointerEvents={settings.storeReminders ? 'auto' : 'none'}>
          <Row
            title="Find stores automatically"
            subtitle="Looks up supermarkets within 3 km using OpenStreetMap."
            value={settings.autoStores}
            onChange={(v) => updateSettings({ autoStores: v })}
          />
          {settings.autoStores && (
            <>
              <Pressable style={styles.secondary} onPress={refreshAutoStores}>
                <Text style={styles.secondaryText}>Find stores near me now</Text>
              </Pressable>
              {settings.autoStoresCache.slice(0, 6).map((s) => (
                <Text key={s.id} style={font.small}>
                  • {s.name}
                </Text>
              ))}
              {settings.autoStoresCache.length > 6 && (
                <Text style={font.small}>…and {settings.autoStoresCache.length - 6} more</Text>
              )}
            </>
          )}

          <View style={styles.divider} />
          <Text style={font.h2}>📍 My stores</Text>
          <Text style={font.small}>Standing in your favourite store? Pin it.</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <TextInput
              value={pinName}
              onChangeText={setPinName}
              placeholder="Store name"
              placeholderTextColor={colors.inkSoft}
              style={styles.input}
            />
            <Pressable style={styles.primary} onPress={pinHere}>
              <Text style={styles.primaryText}>Pin here</Text>
            </Pressable>
          </View>
          {settings.pinnedStores.map((s) => (
            <View key={s.id} style={styles.storeRow}>
              <Text style={[font.body, { flex: 1 }]}>{s.name}</Text>
              <Pressable onPress={() => removeStore(s.id)} hitSlop={8}>
                <TrashIcon color={colors.inkSoft} />
              </Pressable>
            </View>
          ))}
        </View>

        {busy && <ActivityIndicator color={colors.frosting} />}
        {msg && <Text style={[font.small, styles.msg]}>{msg}</Text>}

        <View style={styles.card}>
          <Text style={font.h2}>🔔 Notifications</Text>
          <Text style={font.small}>Needed for deadlines and store reminders.</Text>
          <Pressable
            style={styles.secondary}
            onPress={() => run(async () => setMsg((await ensureNotifications()) ? 'Notifications are on ✅' : 'Notifications are off. Turn them on in your phone settings.'))}
          >
            <Text style={styles.secondaryText}>Check notifications</Text>
          </Pressable>
        </View>

        <Text style={[font.small, { textAlign: 'center' }]}>
          Everything is saved on this phone, so the app works offline.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ title, subtitle, value, onChange }: { title: string; subtitle: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={font.h2}>{title}</Text>
        <Text style={font.small}>{subtitle}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.frosting }} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, gap: 6 },
  divider: { height: 1.5, backgroundColor: colors.line, marginVertical: 10 },
  input: { flex: 1, minWidth: 0, backgroundColor: colors.bg, borderRadius: radius.md, paddingHorizontal: 12, fontSize: 16, color: colors.ink },
  primary: { flexShrink: 0, backgroundColor: colors.frosting, borderRadius: radius.md, paddingHorizontal: 16, justifyContent: 'center', height: 46 },
  primaryText: { color: '#fff', fontWeight: '800' },
  secondary: { alignSelf: 'flex-start', marginTop: 8, borderWidth: 2, borderColor: colors.frosting, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  secondaryText: { color: colors.frostingDark, fontWeight: '800' },
  storeRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line },
  msg: { textAlign: 'center', color: colors.ink },
});
