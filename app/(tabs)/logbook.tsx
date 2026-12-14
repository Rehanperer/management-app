import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { BellRing, CheckCircle2, Cloud, Moon, Send, Sparkles } from 'lucide-react-native';
import { COLORS, FONTS, REALMS, type RealmId } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { RealmBadge } from '../../src/components/RealmBadge';
import { ScreenTransition, SpringPressable } from '../../src/components/AnimatedPrimitives';
import { ApplePaySuccess } from '../../src/components/ApplePaySuccess';
import {
  getWebNotificationStatus,
  requestAppNotificationPermission,
  showDirectNotification,
  subscribeToBackgroundPush,
} from '../../src/utils/notifications';
import { runAIBriefing } from '../../src/utils/aiClient';

export default function LogbookScreen() {
  const tasks = useAppStore((s) => s.tasks);
  const shippedLogs = useAppStore((s) => s.shippedLogs);
  const addShippedLog = useAppStore((s) => s.addShippedLog);
  const rescheduleAllReminders = useAppStore((s) => s.rescheduleAllReminders);
  const rollUnfinishedToTomorrow = useAppStore((s) => s.rollUnfinishedToTomorrow);
  const exportSnapshot = useAppStore((s) => s.exportSnapshot);
  const importSnapshot = useAppStore((s) => s.importSnapshot);

  const [syncText, setSyncText] = useState('');
  const [syncOpen, setSyncOpen] = useState(false);

  const [quickWin, setQuickWin] = useState('');
  const [realm, setRealm] = useState<RealmId>('venture');
  const [notifStatus, setNotifStatus] = useState(() => getWebNotificationStatus());
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [reviewText, setReviewText] = useState<string | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [toast, setToast] = useState<{ label: string; xp?: number; accent?: string } | null>(null);

  const handleLogWin = () => {
    if (!quickWin.trim()) return;
    addShippedLog({
      title: quickWin.trim(),
      realm,
      xp: 35,
      source: 'manual',
    });
    setToast({ label: quickWin.trim(), xp: 35, accent: REALMS[realm].accent });
    setQuickWin('');
  };

  const handleTestNotification = async () => {
    const perm = await requestAppNotificationPermission();
    setNotifStatus(perm === 'granted' ? 'granted' : perm === 'denied' ? 'denied' : 'unsupported');
    if (perm !== 'granted') {
      setNotifFeedback('Permission blocked. Allow notifications in browser or OS settings.');
      return;
    }
    await rescheduleAllReminders();
    const sent = await showDirectNotification(
      'PulseOS Reminder',
      'Direct notifications are active for your deadlines.',
      'test-ping'
    );
    setNotifFeedback(
      sent
        ? 'Test notification sent to your OS tray.'
        : 'Could not trigger browser notification in this context.'
    );
  };

  const handleArmBackgroundPush = async () => {
    const res = await subscribeToBackgroundPush(tasks);
    setNotifFeedback(res.message);
    if (res.ok) {
      setNotifStatus('granted');
      setToast({ label: 'Background Push Armed', accent: REALMS.venture.accent });
    }
  };

  const handleRunReview = async (mode: 'evening_winddown' | 'weekly_review') => {
    setReviewLoading(true);
    try {
      const shippedSummary = shippedLogs
        .slice(0, 12)
        .map((l) => `- [${l.realm}] ${l.title}`)
        .join('\n');
      const activeSummary = tasks
        .filter((t) => !t.completed)
        .slice(0, 10)
        .map((t) => `- [${t.realm}] ${t.title} (due: ${t.dueAt ?? 'none'})`)
        .join('\n');
      const reply = await runAIBriefing(
        mode,
        `Shipped:\n${shippedSummary || 'None yet'}\n\nActive Queue:\n${activeSummary || 'All clear'}`
      );
      setReviewText(reply);
    } catch (err) {
      setReviewText(err instanceof Error ? err.message : 'Failed to generate review.');
    } finally {
      setReviewLoading(false);
    }
  };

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
            <Text style={styles.pageTitle}>Logbook</Text>

            {/* Direct & Background Web Push Panel */}
            <View style={styles.notifCard}>
              <View style={styles.notifTop}>
                <View style={styles.notifTitleRow}>
                  <BellRing size={16} color={REALMS.venture.accent} />
                  <Text style={styles.notifTitle}>Notifications & Background Push</Text>
                </View>
                <Text style={styles.statusTag}>
                  {notifStatus === 'granted' ? 'Active' : notifStatus}
                </Text>
              </View>
              <Text style={styles.notifDesc}>
                Direct alerts fire 24h, 3h, and 30m before deadlines. Arm Background Push for
                closed-tab PWA alerts.
              </Text>

              <View style={styles.notifActions}>
                <SpringPressable onPress={handleTestNotification} style={styles.testBtn}>
                  <Text style={styles.testBtnText}>Test Alert</Text>
                </SpringPressable>
                <SpringPressable onPress={handleArmBackgroundPush} style={styles.pushBtn}>
                  <Text style={styles.pushBtnText}>Arm Background Push</Text>
                </SpringPressable>
              </View>

              {notifFeedback && <Text style={styles.notifFeedback}>{notifFeedback}</Text>}
            </View>

            {/* Evening Wind-Down & Weekly Review */}
            <View style={styles.reviewCard}>
              <View style={styles.notifTop}>
                <View style={styles.notifTitleRow}>
                  <Moon size={15} color={REALMS.personal.accent} />
                  <Text style={styles.notifTitle}>Wind-Down & Review</Text>
                </View>
                <SpringPressable
                  onPress={() => {
                    const count = rollUnfinishedToTomorrow();
                    setToast({
                      label:
                        count > 0
                          ? `Rolled ${count} tasks to tomorrow 9:00 AM`
                          : 'No unfinished tasks for today',
                      accent: REALMS.personal.accent,
                    });
                  }}
                  style={styles.rollBtn}
                >
                  <Text style={styles.rollText}>Roll Today to 9am</Text>
                </SpringPressable>
              </View>

              <View style={styles.reviewBtns}>
                <SpringPressable
                  onPress={() => handleRunReview('evening_winddown')}
                  style={styles.reviewChip}
                >
                  <Sparkles size={12} color={REALMS.personal.accent} />
                  <Text style={styles.reviewChipText}>Evening Wind-Down</Text>
                </SpringPressable>

                <SpringPressable
                  onPress={() => handleRunReview('weekly_review')}
                  style={styles.reviewChip}
                >
                  <Sparkles size={12} color={REALMS.university.accent} />
                  <Text style={styles.reviewChipText}>Weekly Review</Text>
                </SpringPressable>
              </View>

              {reviewLoading ? (
                <ActivityIndicator size="small" color={REALMS.personal.accent} />
              ) : reviewText ? (
                <View style={styles.reviewBodyBox}>
                  <Text style={styles.reviewBody}>{reviewText}</Text>
                </View>
              ) : null}
            </View>

            {/* Cross-Device Sync & Snapshot */}
            <View style={styles.reviewCard}>
              <View style={styles.notifTop}>
                <View style={styles.notifTitleRow}>
                  <Cloud size={15} color={REALMS.university.accent} />
                  <Text style={styles.notifTitle}>Cross-Device Sync</Text>
                </View>
                <SpringPressable
                  onPress={() => {
                    const snap = exportSnapshot();
                    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
                      navigator.clipboard.writeText(snap).catch(() => {});
                    }
                    setToast({ label: 'Snapshot Copied to Clipboard', accent: REALMS.university.accent });
                  }}
                  style={styles.rollBtn}
                >
                  <Text style={styles.rollText}>Copy Snapshot</Text>
                </SpringPressable>
              </View>
              <SpringPressable onPress={() => setSyncOpen((v) => !v)}>
                <Text style={styles.notifDesc}>
                  {syncOpen
                    ? 'Paste a snapshot JSON below to restore on this device:'
                    : 'Tap here to paste a snapshot from another device.'}
                </Text>
              </SpringPressable>
              {syncOpen && (
                <View style={{ gap: 8 }}>
                  <TextInput
                    value={syncText}
                    onChangeText={setSyncText}
                    multiline
                    placeholder="Paste exported PulseOS JSON..."
                    placeholderTextColor={COLORS.inkSubtle}
                    style={[styles.input, { minHeight: 68 }]}
                  />
                  <SpringPressable
                    onPress={() => {
                      const ok = importSnapshot(syncText);
                      setToast({
                        label: ok ? 'Device Data Restored' : 'Invalid Snapshot JSON',
                        accent: ok ? REALMS.venture.accent : COLORS.danger,
                      });
                      if (ok) {
                        setSyncText('');
                        setSyncOpen(false);
                      }
                    }}
                    style={styles.testBtn}
                  >
                    <Text style={styles.testBtnText}>Restore Snapshot</Text>
                  </SpringPressable>
                </View>
              )}
            </View>

            {/* Quick Manual Shipped Logger */}
            <View style={styles.shipBox}>
              <Text style={styles.sectionKicker}>Log a Win</Text>
              <View style={styles.realmPills}>
                {(['university', 'rotaract', 'venture', 'personal'] as RealmId[]).map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => setRealm(r)}
                    style={[
                      styles.realmChip,
                      realm === r && {
                        backgroundColor: REALMS[r].softBg,
                        borderColor: REALMS[r].border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.realmChipText,
                        realm === r && { color: REALMS[r].accent },
                      ]}
                    >
                      {REALMS[r].shortLabel}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.inputRow}>
                <TextInput
                  value={quickWin}
                  onChangeText={setQuickWin}
                  placeholder="What did you just finish?"
                  placeholderTextColor={COLORS.inkSubtle}
                  style={styles.input}
                  onSubmitEditing={handleLogWin}
                />
                <SpringPressable onPress={handleLogWin} style={styles.sendBtn}>
                  <Send size={15} color={COLORS.bg} />
                </SpringPressable>
              </View>
            </View>

            {/* Shipped Timeline */}
            <Text style={styles.sectionKicker}>Shipped ({shippedLogs.length})</Text>
            <View style={styles.timeline}>
              {shippedLogs.map((log) => (
                <View key={log.id} style={styles.logCard}>
                  <View style={styles.logTop}>
                    <RealmBadge realm={log.realm} compact />
                    <Text style={styles.logTime}>
                      {format(new Date(log.shippedAt), 'MMM d · h:mm a')}
                    </Text>
                  </View>
                  <View style={styles.logMain}>
                    <CheckCircle2 size={15} color={REALMS[log.realm].accent} />
                    <Text style={styles.logTitle}>{log.title}</Text>
                  </View>
                  <Text style={styles.logXp}>+{log.xp} XP</Text>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </ScreenTransition>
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
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 14,
  },
  pageTitle: {
    fontFamily: FONTS.displayExtra,
    fontSize: 28,
    color: COLORS.ink,
  },
  notifCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: REALMS.venture.border,
    padding: 14,
    gap: 10,
  },
  notifTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  notifTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  notifTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  statusTag: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: REALMS.venture.accent,
    backgroundColor: REALMS.venture.softBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    textTransform: 'uppercase',
  },
  notifDesc: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
    lineHeight: 18,
  },
  notifActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  testBtn: {
    backgroundColor: REALMS.venture.accent,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
  },
  testBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.bg,
  },
  pushBtn: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
  },
  pushBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.ink,
  },
  notifFeedback: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: REALMS.venture.accent,
  },
  reviewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  rollBtn: {
    backgroundColor: REALMS.personal.softBg,
    borderWidth: 1,
    borderColor: REALMS.personal.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  rollText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: REALMS.personal.accent,
  },
  reviewBtns: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  reviewChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  reviewChipText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.ink,
  },
  reviewBodyBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  reviewBody: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.ink,
    lineHeight: 20,
  },
  shipBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  sectionKicker: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    letterSpacing: 0.6,
    color: COLORS.inkMuted,
  },
  realmPills: {
    flexDirection: 'row',
    gap: 8,
  },
  realmChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  realmChipText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: COLORS.inkMuted,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.ink,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeline: {
    gap: 10,
  },
  logCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 6,
  },
  logTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logTime: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: COLORS.inkSubtle,
  },
  logMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logTitle: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 14,
    color: COLORS.ink,
    flex: 1,
  },
  logXp: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: COLORS.inkMuted,
  },
});
