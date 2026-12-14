import React from 'react';
import { Tabs } from 'expo-router';
import { Layers, Radar, ScrollText } from 'lucide-react-native';
import { COLORS, FONTS, REALMS } from '../../src/theme/tokens';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: REALMS.venture.accent,
        tabBarInactiveTintColor: COLORS.inkSubtle,
        tabBarLabelStyle: {
          fontFamily: FONTS.monoBold,
          fontSize: 10,
          letterSpacing: 0.6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'COMMAND',
          tabBarIcon: ({ color, size }) => <Radar size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="realms"
        options={{
          title: 'REALMS',
          tabBarIcon: ({ color, size }) => <Layers size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="logbook"
        options={{
          title: 'LOGBOOK',
          tabBarIcon: ({ color, size }) => <ScrollText size={size - 2} color={color} />,
        }}
      />
    </Tabs>
  );
}
