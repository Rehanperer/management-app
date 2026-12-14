import React, { useMemo, useState } from 'react';
import {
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
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react-native';
import { COLORS, FONTS, REALMS, type RealmId } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { FadeSlideIn, ScreenTransition, SpringPressable } from '../../src/components/AnimatedPrimitives';
import { ApplePaySuccess } from '../../src/components/ApplePaySuccess';
import { RealmBadge } from '../../src/components/RealmBadge';

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export default function CalendarScreen() {
  const tasks = useAppStore((s) => s.tasks);
  const rotaractProjects = useAppStore((s) => s.rotaractProjects);
  const toggleTask = useAppStore((s) => s.toggleTask);
  const addTask = useAppStore((s) => s.addTask);

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'timeline'>('month');
  const [realmFilter, setRealmFilter] = useState<RealmId | 'all'>('all');
  const [toast, setToast] = useState<{ label: string; xp?: number; accent?: string } | null>(null);

  // Add to selected date modal
  const [addOpen, setAddOpen] = useState(false);
  const [scheduleHour, setScheduleHour] = useState(18);
  const [newTitle, setNewTitle] = useState('');
  const [newRealm, setNewRealm] = useState<RealmId>('university');
  const [newType, setNewType] = useState('Assignment');
  const snoozeTask = useAppStore((s) => s.snoozeTask);

  const weeksGrid = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    const allDays = eachDayOfInterval({ start, end });
    const weeks: Date[][] = [];
    for (let i = 0; i < allDays.length; i += 7) {
      weeks.push(allDays.slice(i, i + 7));
    }
    return weeks;
  }, [currentMonth]);

  const itemsForDay = (day: Date) => {
    const dayTasks = tasks.filter((t) => {
      if (!t.dueAt) return false;
      if (realmFilter !== 'all' && t.realm !== realmFilter) return false;
      return isSameDay(new Date(t.dueAt), day);
    });
    const dayEvents =
      realmFilter === 'all' || realmFilter === 'rotaract'
        ? rotaractProjects.filter((p) => p.eventDate && isSameDay(new Date(p.eventDate), day))
        : [];
    return { dayTasks, dayEvents };
  };

  const selectedAgenda = useMemo(
    () => itemsForDay(selectedDate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedDate, tasks, rotaractProjects, realmFilter]
  );

  const handleAddToDate = () => {
    if (!newTitle.trim()) return;
    const due = new Date(selectedDate);
    due.setHours(scheduleHour, 0, 0, 0);
    addTask({
      title: newTitle.trim(),
      realm: newRealm,
      energy: 'deep',
      taskType: newType,
      dueAt: due.toISOString(),
    });
    setToast({
      label: `Blocked ${String(scheduleHour).padStart(2, '0')}:00 on ${format(selectedDate, 'MMM d')}`,
      accent: REALMS[newRealm].accent,
    });
    setNewTitle('');
    setAddOpen(false);
  };

  const HOURS = useMemo(() => Array.from({ length: 15 }, (_, i) => i + 8), []);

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

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          {/* Header */}
          <FadeSlideIn delay={0}>
            <View style={styles.header}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.pageTitle} numberOfLines={1} adjustsFontSizeToFit>
                  {format(currentMonth, 'MMM yyyy').toUpperCase()}
                </Text>
              </View>
              <View style={styles.navRow}>
                <SpringPressable
                  onPress={() => setCurrentMonth((m) => subMonths(m, 1))}
                  style={styles.navBtn}
                >
                  <ChevronLeft size={16} color={COLORS.ink} />
                </SpringPressable>
                <SpringPressable
                  onPress={() => {
                    const now = new Date();
                    setCurrentMonth(now);
                    setSelectedDate(now);
                  }}
                  style={styles.todayBtn}
                >
                  <Text style={styles.todayText}>TODAY</Text>
                </SpringPressable>
                <SpringPressable
                  onPress={() => setCurrentMonth((m) => addMonths(m, 1))}
                  style={styles.navBtn}
                >
                  <ChevronRight size={16} color={COLORS.ink} />
                </SpringPressable>
              </View>
            </View>
          </FadeSlideIn>

          {/* View Mode + Realm Filter Pills */}
          <View style={styles.controlsBar}>
            <View style={styles.modeSwitch}>
              {(['month', 'timeline'] as const).map((m) => (
                <SpringPressable
                  key={m}
                  onPress={() => setViewMode(m)}
                  style={[styles.modeBtn, viewMode === m && styles.modeBtnActive]}
                >
                  <Text style={[styles.modeText, viewMode === m && styles.modeTextActive]}>
                    {m === 'month' ? 'Month' : 'Timeline'}
                  </Text>
                </SpringPressable>
              ))}
            </View>

            <View style={styles.filterRow}>
              <SpringPressable
                onPress={() => setRealmFilter('all')}
                style={[styles.filterChip, realmFilter === 'all' && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, realmFilter === 'all' && styles.filterTextActive]}>
                  ALL
                </Text>
              </SpringPressable>
              {(['university', 'rotaract', 'venture', 'personal'] as RealmId[]).map((r) => {
                const active = realmFilter === r;
                const meta = REALMS[r];
                return (
                  <SpringPressable
                    key={r}
                    onPress={() => setRealmFilter(r)}
                    style={[
                      styles.filterChip,
                      active && { backgroundColor: meta.softBg, borderColor: meta.border },
                    ]}
                  >
                    <Text style={[styles.filterText, active && { color: meta.accent }]}>
                      {meta.shortLabel}
                    </Text>
                  </SpringPressable>
                );
              })}
            </View>
          </View>

          {/* Calendar Grid Card OR Day Timeline */}
          {viewMode === 'month' ? (
            <>
              <FadeSlideIn delay={60}>
            <View style={styles.calendarCard}>
              <View style={styles.weekHeader}>
                {WEEKDAYS.map((w) => (
                  <View key={w} style={styles.weekLabelCell}>
                    <Text style={styles.weekLabel}>{w}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.weeksCol}>
                {weeksGrid.map((week, wIdx) => (
                  <View key={wIdx} style={styles.weekRow}>
                    {week.map((day) => {
                      const inMonth = isSameMonth(day, currentMonth);
                      const selected = isSameDay(day, selectedDate);
                      const today = isToday(day);
                      const { dayTasks, dayEvents } = itemsForDay(day);
                      const dots: string[] = [
                        ...dayTasks.map((t) => REALMS[t.realm].accent),
                        ...dayEvents.map(() => REALMS.rotaract.accent),
                      ];

                      return (
                        <SpringPressable
                          key={day.toISOString()}
                          onPress={() => setSelectedDate(day)}
                          scaleTo={0.9}
                          style={[
                            styles.dayCell,
                            !inMonth && styles.dayOutside,
                            today && styles.dayToday,
                            selected && styles.daySelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayNum,
                              !inMonth && styles.dayNumMuted,
                              today && { color: REALMS.venture.accent, fontFamily: FONTS.monoBold },
                              selected && { color: COLORS.ink, fontFamily: FONTS.monoBold },
                            ]}
                          >
                            {format(day, 'd')}
                          </Text>

                          <View style={styles.dotsRow}>
                            {dots.slice(0, 3).map((color, idx) => (
                              <View key={idx} style={[styles.dot, { backgroundColor: color }]} />
                            ))}
                          </View>
                        </SpringPressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          </FadeSlideIn>

          {/* Selected Day Agenda */}
          <FadeSlideIn delay={120}>
            <View style={styles.agendaHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.agendaTitle}>{format(selectedDate, 'EEEE, MMM d')}</Text>
              </View>
              <SpringPressable onPress={() => setAddOpen(true)} style={styles.addDateBtn}>
                <Plus size={14} color={COLORS.bg} />
                <Text style={styles.addDateText}>ADD TO DAY</Text>
              </SpringPressable>
            </View>

            <View style={styles.agendaList}>
              {selectedAgenda.dayTasks.length === 0 && selectedAgenda.dayEvents.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>
                    Clear schedule on {format(selectedDate, 'MMM d')}. Tap ADD TO DAY to schedule
                    something.
                  </Text>
                </View>
              ) : (
                <>
                  {selectedAgenda.dayEvents.map((ev) => (
                    <View key={ev.id} style={styles.agendaCard}>
                      <View style={[styles.bar, { backgroundColor: REALMS.rotaract.accent }]} />
                      <View style={styles.agendaBody}>
                        <RealmBadge realm="rotaract" compact />
                        <Text style={styles.agendaItemTitle}>{ev.name}</Text>
                        <Text style={styles.agendaMeta}>
                          {ev.committee} · Role: {ev.role}
                        </Text>
                      </View>
                    </View>
                  ))}

                  {selectedAgenda.dayTasks.map((t) => (
                    <SpringPressable
                      key={t.id}
                      onPress={() => {
                        if (!t.completed) {
                          setToast({
                            label: t.title,
                            xp: t.xp,
                            accent: REALMS[t.realm].accent,
                          });
                        }
                        toggleTask(t.id);
                      }}
                      style={[styles.agendaCard, t.completed && { opacity: 0.5 }]}
                    >
                      <View style={[styles.bar, { backgroundColor: REALMS[t.realm].accent }]} />
                      <View style={styles.agendaBody}>
                        <View style={styles.agendaTop}>
                          <RealmBadge realm={t.realm} compact />
                          <Text style={styles.agendaTime}>
                            {t.dueAt ? format(new Date(t.dueAt), 'h:mm a') : ''}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.agendaItemTitle,
                            t.completed && { textDecorationLine: 'line-through' },
                          ]}
                        >
                          {t.title}
                        </Text>
                        {t.courseOrClient && (
                          <Text style={styles.agendaMeta}>
                            {t.taskType ? `${t.taskType} · ` : ''}
                            {t.courseOrClient}
                          </Text>
                        )}
                      </View>
                      <View
                        style={[
                          styles.checkBox,
                          t.completed && {
                            backgroundColor: REALMS[t.realm].accent,
                            borderColor: REALMS[t.realm].accent,
                          },
                        ]}
                      >
                        {t.completed && <Check size={12} color={COLORS.bg} strokeWidth={3} />}
                      </View>
                    </SpringPressable>
                  ))}
                </>
              )}
            </View>
          </FadeSlideIn>
            </>
          ) : (
            <FadeSlideIn delay={60}>
              <View style={styles.timelineCard}>
                <Text style={styles.timelineSub}>
                  Tap any hour to block time on {format(selectedDate, 'EEE, MMM d')}
                </Text>
                {HOURS.map((hr) => {
                  const slotTasks = selectedAgenda.dayTasks.filter(
                    (t) => t.dueAt && new Date(t.dueAt).getHours() === hr
                  );
                  return (
                    <View key={hr} style={styles.hourRow}>
                      <Text style={styles.hourLabel}>{`${String(hr).padStart(2, '0')}:00`}</Text>
                      <View style={styles.hourSlot}>
                        {slotTasks.length === 0 ? (
                          <SpringPressable
                            onPress={() => {
                              setScheduleHour(hr);
                              setAddOpen(true);
                            }}
                            style={styles.emptySlot}
                          >
                            <Text style={styles.emptySlotText}>+ Block {String(hr).padStart(2, '0')}:00</Text>
                          </SpringPressable>
                        ) : (
                          slotTasks.map((t) => (
                            <View
                              key={t.id}
                              style={[
                                styles.timeBlock,
                                {
                                  borderColor: REALMS[t.realm].border,
                                  backgroundColor: REALMS[t.realm].softBg,
                                },
                              ]}
                            >
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={[
                                    styles.timeBlockTitle,
                                    t.completed && { textDecorationLine: 'line-through', opacity: 0.6 },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {t.title}
                                </Text>
                                <Text style={[styles.timeBlockMeta, { color: REALMS[t.realm].accent }]}>
                                  {REALMS[t.realm].shortLabel}
                                  {t.courseOrClient ? ` · ${t.courseOrClient}` : ''}
                                </Text>
                              </View>
                              <SpringPressable
                                onPress={() => snoozeTask(t.id, 60)}
                                style={styles.shiftBtn}
                              >
                                <Text style={styles.shiftText}>+1h</Text>
                              </SpringPressable>
                              <SpringPressable
                                onPress={() => {
                                  if (!t.completed) {
                                    setToast({
                                      label: t.title,
                                      xp: t.xp,
                                      accent: REALMS[t.realm].accent,
                                    });
                                  }
                                  toggleTask(t.id);
                                }}
                                style={[styles.blockCheck, t.completed && { backgroundColor: REALMS[t.realm].accent }]}
                              >
                                <Check size={12} color={t.completed ? COLORS.bg : REALMS[t.realm].accent} />
                              </SpringPressable>
                            </View>
                          ))
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </FadeSlideIn>
          )}
        </View>
      </ScrollView>
      </ScreenTransition>

      {/* Add to Selected Date Modal */}
      <Modal visible={addOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Schedule for {format(selectedDate, 'MMM d')}</Text>
              <Pressable onPress={() => setAddOpen(false)}>
                <X size={20} color={COLORS.inkMuted} />
              </Pressable>
            </View>

            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Assignment, Rotaract deliverable, or client milestone..."
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.modalInput}
            />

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

            <View style={styles.chipGroup}>
              {['Assignment', 'Lab', 'Exam', 'Deliverable', 'Milestone'].map((tp) => (
                <Pressable
                  key={tp}
                  onPress={() => setNewType(tp)}
                  style={[styles.selectChip, newType === tp && styles.selectChipActive]}
                >
                  <Text style={styles.selectChipText}>{tp}</Text>
                </Pressable>
              ))}
            </View>

            <SpringPressable onPress={handleAddToDate} style={styles.createBtn}>
              <Text style={styles.createBtnText}>
                {`Schedule for ${String(scheduleHour).padStart(2, '0')}:00`}
              </Text>
            </SpringPressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: {
    paddingBottom: 40,
    alignItems: Platform.OS === 'web' ? 'center' : undefined,
  },
  container: {
    width: '100%',
    maxWidth: 740,
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  kicker: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 1.1,
    color: COLORS.inkMuted,
  },
  pageTitle: {
    fontFamily: FONTS.displayExtra,
    fontSize: 22,
    color: COLORS.ink,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBtn: {
    paddingHorizontal: 9,
    height: 32,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: REALMS.venture.accent,
  },
  controlsBar: {
    gap: 10,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 3,
    alignSelf: 'flex-start',
    gap: 4,
  },
  modeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modeBtnActive: {
    backgroundColor: COLORS.ink,
  },
  modeText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  modeTextActive: {
    color: COLORS.bg,
  },
  timelineCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 8,
  },
  timelineSub: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkMuted,
    marginBottom: 4,
  },
  hourRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hourLabel: {
    width: 44,
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkSubtle,
  },
  hourSlot: {
    flex: 1,
    gap: 6,
  },
  emptySlot: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  emptySlotText: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: COLORS.inkSubtle,
  },
  timeBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  timeBlockTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.ink,
  },
  timeBlockMeta: {
    fontFamily: FONTS.mono,
    fontSize: 10,
  },
  shiftBtn: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  shiftText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: COLORS.inkMuted,
  },
  blockCheck: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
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
    fontSize: 10.5,
    color: COLORS.inkMuted,
  },
  filterTextActive: {
    color: COLORS.bg,
  },
  calendarCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    gap: 8,
  },
  weekHeader: {
    flexDirection: 'row',
    gap: 5,
  },
  weekLabelCell: {
    flex: 1,
    alignItems: 'center',
  },
  weekLabel: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: COLORS.inkSubtle,
  },
  weeksCol: {
    gap: 5,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 5,
  },
  dayCell: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  dayOutside: {
    opacity: 0.32,
  },
  dayToday: {
    borderColor: REALMS.venture.accent,
  },
  daySelected: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.ink,
    borderWidth: 1.5,
  },
  dayNum: {
    fontFamily: FONTS.mono,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  dayNumMuted: {
    color: COLORS.inkSubtle,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    minHeight: 6,
    alignItems: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  agendaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  agendaTitle: {
    fontFamily: FONTS.display,
    fontSize: 18,
    color: COLORS.ink,
  },
  addDateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: REALMS.venture.accent,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    flexShrink: 0,
  },
  addDateText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: COLORS.bg,
  },
  agendaList: {
    gap: 8,
    marginTop: 8,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  agendaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    paddingRight: 14,
  },
  bar: {
    width: 4,
    alignSelf: 'stretch',
  },
  agendaBody: {
    flex: 1,
    padding: 12,
    gap: 4,
  },
  agendaTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  agendaTime: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  agendaItemTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    color: COLORS.ink,
  },
  agendaMeta: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: COLORS.borderBright,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 14,
    color: COLORS.ink,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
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
    marginTop: 6,
  },
  createBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    color: COLORS.bg,
    letterSpacing: 0.8,
  },
});
