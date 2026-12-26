import { Caveat_400Regular, Caveat_700Bold } from '@expo-google-fonts/caveat';
import { PatrickHand_400Regular } from '@expo-google-fonts/patrick-hand';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { setMuted } from '../lib/sfx';
import { loadDrawn } from '../lib/lazyScreen';
import { StoreProvider, useStore } from '../lib/store';
import { syncGeofences } from '../lib/storeReminders'; // importing it also registers the background store task at startup
import { colors } from '../lib/theme';

/** Keeps the store geofences and sound setting in step with the settings. */
function SettingsSync() {
  const { state, loaded } = useStore();
  const { settings } = state;
  useEffect(() => {
    if (loaded) syncGeofences(settings).catch(() => {});
  }, [loaded, settings.storeReminders, settings.autoStores, settings.pinnedStores, settings.autoStoresCache]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setMuted(!settings.sound), [settings.sound]);
  return null;
}

/** Screens wait for the saved lists, so nothing shows (or acts on) an empty app for a moment. */
function WhenLoaded({ children }: { children: React.ReactNode }) {
  const { loaded } = useStore();
  return loaded ? <>{children}</> : null;
}

export default function RootLayout() {
  const [fontsLoaded, fontsFailed] = useFonts({ Caveat_400Regular, Caveat_700Bold, PatrickHand_400Regular });
  const ready = fontsLoaded || !!fontsFailed; // no handwriting is better than no app
  useEffect(() => {
    if (!ready) return;
    // your lists come first; once they show, get the game and the trash ready so they open at once
    const t = setTimeout(() => loadDrawn().catch(() => {}), 900);
    return () => clearTimeout(t);
  }, [ready]);
  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StoreProvider>
        <SettingsSync />
        <StatusBar style="dark" />
        <WhenLoaded>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="list/[id]" />
            <Stack.Screen name="toss/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'fade' }} />
            <Stack.Screen name="trash/[id]" options={{ presentation: 'modal' }} />
          </Stack>
        </WhenLoaded>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
