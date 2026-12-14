import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { CalendarDays, Flame, Layers, Radar, ScrollText } from 'lucide-react-native';
import { COLORS, FONTS, REALMS } from '../../src/theme/tokens';
import { triggerHaptic } from '../../src/utils/haptics';

const TAB_ICONS: Record<string, typeof Radar> = {
  index: Radar,
  calendar: CalendarDays,
  realms: Layers,
  focus: Flame,
  logbook: ScrollText,
};

function AnimatedTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const [barWidth, setBarWidth] = useState(0);
  const tabCount = state.routes.length;
  const tabWidth = barWidth > 0 ? barWidth / tabCount : 0;
  const indicatorX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (tabWidth <= 0) return;
    Animated.spring(indicatorX, {
      toValue: state.index * tabWidth,
      speed: 24,
      bounciness: 8,
      useNativeDriver: true,
    }).start();
  }, [state.index, tabWidth, indicatorX]);

  return (
    <View
      style={styles.tabBar}
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
    >
      {tabWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activePill,
            {
              width: tabWidth - 12,
              transform: [{ translateX: Animated.add(indicatorX, 6) }],
            },
          ]}
        />
      )}

      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = (options.title ?? route.name) as string;
        const focused = state.index === index;
        const Icon = TAB_ICONS[route.name] ?? Radar;
        const color = focused ? REALMS.venture.accent : COLORS.inkSubtle;

        const onPress = () => {
          triggerHaptic('light');
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable key={route.key} onPress={onPress} style={styles.tabItem}>
            <Icon size={19} color={color} strokeWidth={focused ? 2.3 : 1.8} />
            <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
      <Tabs.Screen name="realms" options={{ title: 'Realms' }} />
      <Tabs.Screen name="focus" options={{ title: 'Focus' }} />
      <Tabs.Screen name="logbook" options={{ title: 'Logbook' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopColor: COLORS.border,
    borderTopWidth: 1,
    height: 66,
    paddingBottom: 8,
    paddingTop: 8,
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    top: 6,
    bottom: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(200, 245, 96, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(200, 245, 96, 0.25)',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    zIndex: 1,
  },
  tabLabel: {
    fontFamily: FONTS.monoBold,
    fontSize: 9.5,
    letterSpacing: 0.3,
  },
});
