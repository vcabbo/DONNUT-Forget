import '../lib/storeReminders'; // registers the background store task at startup
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from '../lib/store';
import { syncGeofences } from '../lib/storeReminders';
import { colors } from '../lib/theme';

/** Keeps the store geofences in step with the settings. */
function GeofenceSync() {
  const { state, loaded } = useStore();
  const { settings } = state;
  useEffect(() => {
    if (loaded) syncGeofences(settings).catch(() => {});
  }, [loaded, settings.storeReminders, settings.autoStores, settings.pinnedStores, settings.autoStoresCache]);
  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <GeofenceSync />
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="list/[id]" />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
