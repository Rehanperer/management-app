import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addDays, addHours, format, isSameDay } from 'date-fns';
import { AlertTriangle, Bell, BellRing, Feather, Flame, Layers, Plus, Search, Sparkles, X, Zap } from 'lucide-react-native';
import { COLORS, FONTS, REALMS, type RealmId } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import type { EnergyLevel, MoodEnergy, TaskItem } from '../../src/types/models';
import { BalanceRings } from '../../src/components/BalanceRings';
import { BrainDumpBar } from '../../src/components/BrainDumpBar';
import { TaskCard } from '../../src/components/TaskCard';
import { FocusModal } from '../../src/components/FocusModal';
import { ApplePaySuccess } from '../../src/components/ApplePaySuccess';
import { CommandPalette } from '../../src/components/CommandPalette';
import { ScreenTransition, SpringPressable } from '../../src/components/AnimatedPrimitives';
import {
  getWebNotificationStatus,
  requestAppNotificationPermission,
  showDirectNotification,
} from '../../src/utils/notifications';
import { runAIBriefing } from '../../src/utils/aiClient';

type EnergyFilter = 'all' | 'deep' | 'quick' | 'urgent';

export default function CommandCenterScreen() {
  const tasks = useAppStore((s) => s.tasks);
  const shippedLogs = useAppStore((s) => s.shippedLogs);
  const totalXp = useAppStore((s) => s.totalXp);
  const streakDays = useAppStore((s) => s.streakDays);
  const moodEnergy = useAppStore((s) => s.moodEnergy);
  const setMoodEnergy = useAppStore((s) => s.setMoodEnergy);

  const toggleTask = useAppStore((s) => s.toggleTask);
  const snoozeTask = useAppStore((s) => s.snoozeTask);
  const deleteTask = useAppStore((s) => s.deleteTask);
  const toggleSubtask = useAppStore((s) => s.toggleSubtask);
  const addTask = useAppStore((s) => s.addTask);
  const addShippedLog = useAppStore((s) => s.addShippedLog);
  const rescheduleAllReminders = useAppStore((s) => s.rescheduleAllReminders);

  const [nowMs, setNowMs] = useState(Date.now());
  const [filter, setFilter] = useState<EnergyFilter>('all');
  const [topThreeOnly, setTopThreeOnly] = useState(false);
  const [focusTask, setFocusTask] = useState<TaskItem | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<{ label: string; xp?: number; accent?: string } | null>(null);
  const [notifPerm, setNotifPerm] = useState<'granted' | 'denied' | 'default' | 'unsupported'>(() =>
    getWebNotificationStatus()
  );

  // AI Daily Battle Plan
  const [battlePlan, setBattlePlan] = useState<string | null>(null);
  const [planLoading, setPlanLoading] = useState(false);

  // Quick Manual Add Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newRealm, setNewRealm] = useState<RealmId>('university');
  const [newEnergy, setNewEnergy] = useState<EnergyLevel>('deep');
  const [duePreset, setDuePreset] = useState<'3h' | 'tmrw' | '3d' | 'none'>('tmrw');

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const handleEnableAlerts = async () => {
    const res = await requestAppNotificationPermission();
    setNotifPerm(res === 'granted' ? 'granted' : res === 'denied' ? 'denied' : 'unsupported');
    if (res === 'granted') {
      await rescheduleAllReminders();
      await showDirectNotification(
        'PulseOS Alerts Active',
        'Direct reminders are armed for your deadlines.'
      );
    }
  };

  const handleGeneratePlan = async () => {
    setPlanLoading(true);
    try {
      const active = tasks
        .filter((t) => !t.completed)
        .slice(0, 10)
        .map((t) => `- [${t.realm}] ${t.title} (due: ${t.dueAt ?? 'none'}, energy: ${t.energy})`)
        .join('\n');
      const reply = await runAIBriefing('daily_plan', active || 'No active tasks yet.');
      setBattlePlan(reply);
    } catch (err) {
      setBattlePlan(err instanceof Error ? err.message : 'Failed to generate plan.');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleCreateManual = () => {
    if (!newTitle.trim()) return;
    const now = new Date();
    const dueAt =
      duePreset === '3h'
        ? addHours(now, 3).toISOString()
        : duePreset === 'tmrw'
          ? addDays(now, 1).toISOString()
          : duePreset === '3d'
            ? addDays(now, 3).toISOString()
            : null;
    addTask({
      title: newTitle.trim(),
      realm: newRealm,
      energy: newEnergy,
      dueAt,
    });
    setNewTitle('');
    setAddOpen(false);
  };

  const filteredTasks = useMemo(() => {
    const active = tasks.filter((t) => !t.completed);
    const done = tasks.filter((t) => t.completed).slice(0, 3);

    const matching = active.filter((t) => {
      if (filter === 'deep') return t.energy === 'deep';
      if (filter === 'quick') return t.energy === 'quick' || t.energy === 'admin';
      if (filter === 'urgent') {
        if (!t.dueAt) return false;
        const hrs = (new Date(t.dueAt).getTime() - nowMs) / 3600000;
        return hrs <= 24;
      }
      return true;
    });

    matching.sort((a, b) => {
      if (moodEnergy === 'high') {
        if (a.energy === 'deep' && b.energy !== 'deep') return -1;
        if (b.energy === 'deep' && a.energy !== 'deep') return 1;
      } else if (moodEnergy === 'drained') {
        if (a.energy !== 'deep' && b.energy === 'deep') return -1;
        if (b.energy !== 'deep' && a.energy === 'deep') return 1;
      }
      if (!a.dueAt && !b.dueAt) return 0;
      if (!a.dueAt) return 1;
      if (!b.dueAt) return -1;
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    });

    if (topThreeOnly) {
      return matching.slice(0, 3);
    }

    return [...matching, ...done];
  }, [tasks, filter, nowMs, moodEnergy, topThreeOnly]);

  const conflictDays = useMemo(() => {
    const active = tasks.filter((t) => !t.completed && t.dueAt);
    const uniDays = active.filter((t) => t.realm === 'university');
    const conflicts: string[] = [];
    for (const u of uniDays) {
      const uDate = new Date(u.dueAt!);
      const overlap = active.find(
        (other) =>
          other.realm !== 'university' &&
          other.realm !== 'personal' &&
          isSameDay(new Date(other.dueAt!), uDate)
      );
      if (overlap) {
        const label = format(uDate, 'MMM d');
        if (!conflicts.includes(label)) conflicts.push(label);
      }
    }
    return conflicts;
  }, [tasks]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenTransition>
        <ApplePaySuccess
          visible={Boolean(toast)}
          label={toast?.label ?? ''}
          xp={toast?.xp}
          accent={toast?.accent}
          onDone={() => setToast(null)}
        />
        <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Top Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.dateKicker}>
                {format(new Date(nowMs), 'EEEE · MMM d').toUpperCase()}
              </Text>
              <Text style={styles.brandTitle}>PulseOS</Text>
            </View>

            <View style={styles.headerActions}>
              <SpringPressable onPress={() => setPaletteOpen(true)} style={styles.searchBtn}>
                <Search size={15} color={COLORS.ink} />
              </SpringPressable>

              <SpringPressable
                onPress={handleEnableAlerts}
                style={[
                  styles.alertPill,
                  notifPerm === 'granted' && styles.alertPillActive,
                ]}
              >
                {notifPerm === 'granted' ? (
                  <BellRing size={13} color={REALMS.venture.accent} />
                ) : (
                  <Bell size={13} color={COLORS.spark} />
                )}
                <Text
                  style={[
                    styles.alertPillText,
                    { color: notifPerm === 'granted' ? REALMS.venture.accent : COLORS.spark },
                  ]}
                >
                  {notifPerm === 'granted' ? 'Alerts On' : 'Alerts'}
                </Text>
              </SpringPressable>

              <SpringPressable onPress={() => setAddOpen(true)} style={styles.addBtn}>
                <Plus size={18} color={COLORS.bg} />
              </SpringPressable>
            </View>
          </View>

          {/* 3-Realm Momentum Rings */}
          <BalanceRings logs={shippedLogs} totalXp={totalXp} streakDays={streakDays} />

          {/* Groq AI Brain Dump Omnibar */}
          <BrainDumpBar />

          {/* AI Daily Brief */}
          <View style={styles.planCard}>
            <View style={styles.planHeader}>
              <View style={styles.planTitleRow}>
                <Sparkles size={14} color={REALMS.university.accent} />
                <Text style={styles.planKicker}>Daily Brief</Text>
              </View>
              <SpringPressable onPress={handleGeneratePlan} disabled={planLoading}>
                {planLoading ? (
                  <ActivityIndicator size="small" color={REALMS.university.accent} />
                ) : (
                  <Text style={styles.planTrigger}>
                    {battlePlan ? 'Refresh' : 'Generate'}
                  </Text>
                )}
              </SpringPressable>
            </View>
            {battlePlan ? (
              <Text style={styles.planBody}>{battlePlan}</Text>
            ) : (
              <Text style={styles.planPlaceholder}>
                Prioritized summary of your Uni, Rotaract & Venture tasks.
              </Text>
            )}
          </View>

          {/* Smart Conflict Detector Banner */}
          {conflictDays.length > 0 && (
            <View style={styles.conflictBanner}>
              <AlertTriangle size={14} color={COLORS.spark} />
              <Text style={styles.conflictText}>
                Heavy overlap on {conflictDays.join(', ')} (Uni + Rotaract/Venture)
              </Text>
            </View>
          )}

          {/* Mood / Energy Auto-Scheduler */}
          <View style={styles.moodRow}>
            <Text style={styles.moodLabel}>Energy</Text>
            {(
              [
                { id: 'high', label: 'High' },
                { id: 'steady', label: 'Steady' },
                { id: 'drained', label: 'Drained' },
              ] as Array<{ id: MoodEnergy; label: string }>
            ).map((m) => {
              const active = moodEnergy === m.id;
              return (
                <SpringPressable
                  key={m.id}
                  onPress={() => setMoodEnergy(m.id)}
                  style={[styles.moodChip, active && styles.moodChipActive]}
                >
                  <Text style={[styles.moodText, active && styles.moodTextActive]}>
                    {m.label}
                  </Text>
                </SpringPressable>
              );
            })}

            <SpringPressable
              onPress={() => setTopThreeOnly((v) => !v)}
              style={[styles.topThreeBtn, topThreeOnly && styles.topThreeBtnActive]}
            >
              <Layers size={12} color={topThreeOnly ? COLORS.bg : REALMS.venture.accent} />
              <Text style={[styles.topThreeText, topThreeOnly && { color: COLORS.bg }]}>
                Top 3
              </Text>
            </SpringPressable>
          </View>

          {/* Energy-State Filter Chips */}
          <View style={styles.filterRow}>
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'urgent', label: 'Urgent', Icon: Flame },
                { id: 'deep', label: 'Deep', Icon: Zap },
                { id: 'quick', label: 'Quick', Icon: Feather },
              ] as Array<{ id: EnergyFilter; label: string; Icon?: typeof Flame }>
            ).map((chip) => {
              const active = filter === chip.id;
              const Icon = chip.Icon;
              return (
                <SpringPressable
                  key={chip.id}
                  onPress={() => setFilter(chip.id)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  {Icon ? (
                    <Icon size={12} color={active ? COLORS.bg : COLORS.inkMuted} />
                  ) : null}
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {chip.label}
                  </Text>
                </SpringPressable>
              );
            })}
          </View>

          {/* Task Queue */}
          <View style={styles.listCol}>
            {filteredTasks.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Nothing in this energy mode.</Text>
                <Text style={styles.emptySub}>
                  Dump a thought above or switch filters to see your queue.
                </Text>
              </View>
            ) : (
              filteredTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  nowMs={nowMs}
                  onToggle={(id) => {
                    if (!task.completed) {
                      setToast({
                        label: task.title,
                        xp: task.xp,
                        accent: REALMS[task.realm].accent,
                      });
                    }
                    toggleTask(id);
                  }}
                  onSnooze={snoozeTask}
                  onDelete={deleteTask}
                  onToggleSubtask={toggleSubtask}
                  onFocus={(t) => setFocusTask(t)}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>
      </ScreenTransition>

      {/* Lock-In Focus Modal */}
      <CommandPalette visible={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <FocusModal
        task={focusTask}
        onClose={() => setFocusTask(null)}
        onComplete={(task, elapsedMin) => {
          if (!task.completed) toggleTask(task.id);
          addShippedLog({
            title: `Focus Lock-In: ${task.title}`,
            realm: task.realm,
            xp: 25,
            source: 'focus_session',
            durationMin: elapsedMin,
          });
          setFocusTask(null);
        }}
      />

      {/* Quick Manual Add Modal */}
      <Modal visible={addOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>New Task</Text>
              <Pressable onPress={() => setAddOpen(false)}>
                <X size={20} color={COLORS.inkMuted} />
              </Pressable>
            </View>

            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="What needs to ship?"
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.modalInput}
            />

            <Text style={styles.modalLabel}>REALM</Text>
            <View style={styles.chipGroup}>
              {(['university', 'rotaract', 'venture', 'personal'] as RealmId[]).map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setNewRealm(r)}
                  style={[
                    styles.selectChip,
                    newRealm === r && {
                      borderColor: REALMS[r].accent,
                      backgroundColor: REALMS[r].softBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.selectChipText,
                      newRealm === r && { color: REALMS[r].accent },
                    ]}
                  >
                    {REALMS[r].label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.modalLabel}>ENERGY & DEADLINE</Text>
            <View style={styles.chipGroup}>
              {(['deep', 'quick', 'admin'] as EnergyLevel[]).map((e) => (
                <Pressable
                  key={e}
                  onPress={() => setNewEnergy(e)}
                  style={[styles.selectChip, newEnergy === e && styles.selectChipActive]}
                >
                  <Text style={styles.selectChipText}>{e.toUpperCase()}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.chipGroup}>
              {(
                [
                  { id: '3h', label: '+3 Hours' },
                  { id: 'tmrw', label: 'Tomorrow' },
                  { id: '3d', label: 'In 3 Days' },
                  { id: 'none', label: 'No Deadline' },
                ] as const
              ).map((d) => (
                <Pressable
                  key={d.id}
                  onPress={() => setDuePreset(d.id)}
                  style={[styles.selectChip, duePreset === d.id && styles.selectChipActive]}
                >
                  <Text style={styles.selectChipText}>{d.label}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable onPress={handleCreateManual} style={styles.createBtn}>
              <Text style={styles.createBtnText}>ADD TO QUEUE</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    paddingBottom: 40,
    alignItems: Platform.OS === 'web' ? 'center' : undefined,
  },
  container: {
    width: '100%',
    maxWidth: 740,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateKicker: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: COLORS.inkMuted,
  },
  brandTitle: {
    fontFamily: FONTS.displayExtra,
    fontSize: 28,
    color: COLORS.ink,
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.sparkSoft,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  alertPillActive: {
    backgroundColor: REALMS.venture.softBg,
    borderColor: REALMS.venture.border,
  },
  alertPillText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  planKicker: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 1,
    color: REALMS.university.accent,
  },
  planTrigger: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: REALMS.university.accent,
    textDecorationLine: 'underline',
  },
  planBody: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.ink,
    lineHeight: 20,
  },
  planPlaceholder: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  filterText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  filterTextActive: {
    color: COLORS.bg,
  },
  listCol: {
    gap: 10,
  },
  conflictBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.sparkSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  conflictText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.spark,
    flex: 1,
  },
  moodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  moodLabel: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    color: COLORS.inkMuted,
    marginRight: 2,
  },
  moodChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  moodChipActive: {
    borderColor: REALMS.university.accent,
    backgroundColor: REALMS.university.softBg,
  },
  moodText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    color: COLORS.inkMuted,
  },
  moodTextActive: {
    color: REALMS.university.accent,
  },
  topThreeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginLeft: 'auto',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: REALMS.venture.softBg,
    borderWidth: 1,
    borderColor: REALMS.venture.border,
  },
  topThreeBtnActive: {
    backgroundColor: REALMS.venture.accent,
  },
  topThreeText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    color: REALMS.venture.accent,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
    color: COLORS.ink,
  },
  emptySub: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 13, 16, 0.85)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.borderBright,
    padding: 20,
    gap: 12,
  },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: FONTS.display,
    fontSize: 20,
    color: COLORS.ink,
  },
  modalInput: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.ink,
  },
  modalLabel: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 1,
    color: COLORS.inkMuted,
    marginTop: 4,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  selectChipActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.surfaceElevated,
  },
  selectChipText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.ink,
  },
  createBtn: {
    backgroundColor: REALMS.venture.accent,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  createBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    color: COLORS.bg,
    letterSpacing: 0.8,
  },
});
