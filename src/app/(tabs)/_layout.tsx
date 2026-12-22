import { Tabs } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { GearIcon, HomeIcon, PersonIcon, TrashIcon } from '../../components/Icons';
import { HandCircle } from '../../components/Paper';
import { colors } from '../../lib/theme';

/** Tab icon; the active one gets a circle drawn around it in pen. */
function TabIcon({ name, focused, children }: { name: string; focused: boolean; children: React.ReactNode }) {
  return (
    <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
      {focused && <HandCircle seed={'tab' + name} size={52} color={colors.danger} />}
      {children}
    </View>
  );
}

export default function TabsLayout() {
  const c = (f: boolean) => (f ? colors.ink : colors.inkSoft);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: colors.paperWhite,
          borderTopColor: colors.rule,
          borderTopWidth: 2,
          height: 82,
          paddingTop: 12,
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="settings" options={{ tabBarAccessibilityLabel: 'Settings', tabBarIcon: ({ focused }) => <TabIcon name="s" focused={focused}><GearIcon color={c(focused)} /></TabIcon> }} />
      <Tabs.Screen name="index" options={{ tabBarAccessibilityLabel: 'Lists', tabBarIcon: ({ focused }) => <TabIcon name="h" focused={focused}><HomeIcon color={c(focused)} size={30} /></TabIcon> }} />
      <Tabs.Screen name="trash" options={{ tabBarAccessibilityLabel: 'Trash', tabBarIcon: ({ focused }) => <TabIcon name="t" focused={focused}><TrashIcon color={c(focused)} size={26} /></TabIcon> }} />
      <Tabs.Screen name="profile" options={{ tabBarAccessibilityLabel: 'Me', tabBarIcon: ({ focused }) => <TabIcon name="p" focused={focused}><PersonIcon color={c(focused)} /></TabIcon> }} />
    </Tabs>
  );
}
