import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bell,
  CalendarDays,
  Check,
  Flame,
  Layers,
  Moon,
  Radar,
  ScrollText,
  Search,
  X,
} from 'lucide-react-native';
import { COLORS, FONTS, REALMS } from '../theme/tokens';
import { useAppStore } from '../store/useAppStore';
import { showDirectNotification } from '../utils/notifications';
import { SpringPressable } from './AnimatedPrimitives';

interface CommandPaletteProps {
  visible: boolean;
  onClose: () => void;
}

export function CommandPalette({ visible, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const tasks = useAppStore((s) => s.tasks);
  const toggleTask = useAppStore((s) => s.toggleTask);
  const rollUnfinishedToTomorrow = useAppStore((s) => s.rollUnfinishedToTomorrow);

  const [query, setQuery] = useState('');

  const quickActions = useMemo(
    () => [
      {
        id: 'nav-today',
        label: 'Go to Today',
        hint: 'Command Center',
        Icon: Radar,
        run: () => router.push('/(tabs)'),
      },
      {
        id: 'nav-cal',
        label: 'Go to Calendar & Timeline',
        hint: 'Schedule & Time-blocks',
        Icon: CalendarDays,
        run: () => router.push('/(tabs)/calendar'),
      },
      {
        id: 'nav-realms',
        label: 'Go to Realms',
        hint: 'Uni, Rotaract & Venture',
        Icon: Layers,
        run: () => router.push('/(tabs)/realms'),
      },
      {
        id: 'nav-focus',
        label: 'Start Focus Session',
        hint: 'Deep Work Timer',
        Icon: Flame,
        run: () => router.push('/(tabs)/focus'),
      },
      {
        id: 'nav-logbook',
        label: 'Go to Logbook',
        hint: 'Alerts, Review & Sync',
        Icon: ScrollText,
        run: () => router.push('/(tabs)/logbook'),
      },
      {
        id: 'act-test-alert',
        label: 'Send Test Notification',
        hint: 'Direct OS Alert',
        Icon: Bell,
        run: () =>
          showDirectNotification(
            'PulseOS Quick Ping',
            'Your notifications are active and working.'
          ),
      },
      {
        id: 'act-roll',
        label: 'Roll Today Unfinished to 9am',
        hint: 'Tomorrow morning',
        Icon: Moon,
        run: () => rollUnfinishedToTomorrow(),
      },
    ],
    [router, rollUnfinishedToTomorrow]
  );

  const q = query.trim().toLowerCase();

  const matchedActions = useMemo(
    () =>
      q
        ? quickActions.filter(
            (a) =>
              a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)
          )
        : quickActions,
    [q, quickActions]
  );

  const matchedTasks = useMemo(
    () =>
      tasks
        .filter((t) => !t.completed)
        .filter(
          (t) =>
            !q ||
            t.title.toLowerCase().includes(q) ||
            (t.courseOrClient ?? '').toLowerCase().includes(q)
        )
        .slice(0, 6),
    [q, tasks]
  );

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panel} onPress={(e) => e.stopPropagation()}>
          <View style={styles.searchRow}>
            <Search size={16} color={COLORS.inkMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Jump to tab, task, or action..."
              placeholderTextColor={COLORS.inkSubtle}
              autoFocus
              style={styles.input}
            />
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={16} color={COLORS.inkMuted} />
            </Pressable>
          </View>

          <ScrollView style={styles.results} showsVerticalScrollIndicator={false}>
            {matchedTasks.length > 0 && (
              <View style={styles.group}>
                <Text style={styles.groupLabel}>Active Tasks (Tap to Ship)</Text>
                {matchedTasks.map((t) => (
                  <SpringPressable
                    key={t.id}
                    onPress={() => {
                      toggleTask(t.id);
                      onClose();
                    }}
                    style={styles.itemRow}
                  >
                    <View
                      style={[
                        styles.realmDot,
                        { backgroundColor: REALMS[t.realm].accent },
                      ]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {t.title}
                      </Text>
                      {t.courseOrClient ? (
                        <Text style={styles.itemHint}>{t.courseOrClient}</Text>
                      ) : null}
                    </View>
                    <Check size={14} color={REALMS[t.realm].accent} />
                  </SpringPressable>
                ))}
              </View>
            )}

            {matchedActions.length > 0 && (
              <View style={styles.group}>
                <Text style={styles.groupLabel}>Quick Actions</Text>
                {matchedActions.map((act) => {
                  const Icon = act.Icon;
                  return (
                    <SpringPressable
                      key={act.id}
                      onPress={() => {
                        act.run();
                        setQuery('');
                        onClose();
                      }}
                      style={styles.itemRow}
                    >
                      <Icon size={15} color={REALMS.venture.accent} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{act.label}</Text>
                        <Text style={styles.itemHint}>{act.hint}</Text>
                      </View>
                    </SpringPressable>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 13, 16, 0.82)',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 72,
    paddingHorizontal: 16,
  },
  panel: {
    width: '100%',
    maxWidth: 540,
    maxHeight: '72%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    overflow: 'hidden',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  closeBtn: {
    padding: 4,
  },
  results: {
    padding: 12,
  },
  group: {
    gap: 6,
    marginBottom: 14,
  },
  groupLabel: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: COLORS.inkMuted,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  realmDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  itemTitle: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  itemHint: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: COLORS.inkMuted,
  },
});
