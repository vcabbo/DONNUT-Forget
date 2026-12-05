import { Tabs } from 'expo-router';
import React from 'react';
import { GearIcon, HomeIcon, PersonIcon } from '../../components/Icons';
import { colors } from '../../lib/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.frosting,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          height: 76,
          paddingTop: 10,
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="settings" options={{ tabBarIcon: ({ color }) => <GearIcon color={String(color)} /> }} />
      <Tabs.Screen name="index" options={{ tabBarIcon: ({ color }) => <HomeIcon color={String(color)} size={30} /> }} />
      <Tabs.Screen name="profile" options={{ tabBarIcon: ({ color }) => <PersonIcon color={String(color)} /> }} />
    </Tabs>
  );
}
