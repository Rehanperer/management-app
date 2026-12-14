import React, { useState } from 'react';
import {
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
import { BellRing, CheckCircle2, Send, Smartphone } from 'lucide-react-native';
import { COLORS, FONTS, REALMS, type RealmId } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { RealmBadge } from '../../src/components/RealmBadge';
import { ScreenTransition, SpringPressable } from '../../src/components/AnimatedPrimitives';
import {
  getWebNotificationStatus,
  requestAppNotificationPermission,
  showDirectNotification,
} from '../../src/utils/notifications';

export default function LogbookScreen() {
  const shippedLogs = useAppStore((s) => s.shippedLogs);
  const addShippedLog = useAppStore((s) => s.addShippedLog);
  const rescheduleAllReminders = useAppStore((s) => s.rescheduleAllReminders);

  const [quickWin, setQuickWin] = useState('');
  const [realm, setRealm] = useState<RealmId>('venture');
  const [notifStatus, setNotifStatus] = useState(() => getWebNotificationStatus());
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const handleLogWin = () => {
    if (!quickWin.trim()) return;
    addShippedLog({
      title: quickWin.trim(),
      realm,
      xp: 35,
      source: 'manual',
    });
    setQuickWin('');
  };

  const handleTestNotification = async () => {
    const perm = await requestAppNotificationPermission();
    setNotifStatus(perm === 'granted' ? 'granted' : perm === 'denied' ? 'denied' : 'unsupported');
    if (perm !== 'granted') {
      setNotifFeedback('Permission blocked. Allow notifications in browser/OS settings.');
      return;
    }
    await rescheduleAllReminders();
    const sent = await showDirectNotification(
      'PulseOS Direct Reminder',
      'Notifications are working! Deadline alerts will appear right here.',
      'test-ping'
    );
    setNotifFeedback(
      sent
        ? 'Test notification fired! Check your OS notification tray.'
        : 'Could not trigger browser notification in this context.'
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenTransition>
        <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Text style={styles.pageTitle}>Logbook</Text>

          {/* Direct Notifications Control Panel */}
          <View style={styles.notifCard}>
            <View style={styles.notifTop}>
              <View style={styles.notifTitleRow}>
                <BellRing size={16} color={REALMS.venture.accent} />
                <Text style={styles.notifTitle}>Direct App Notifications</Text>
              </View>
              <Text style={styles.statusTag}>
                {notifStatus === 'granted' ? 'ACTIVE' : notifStatus.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.notifDesc}>
              PulseOS fires native OS alerts 24h, 3h, and 30m before deadlines with Mark Done &
              Snooze buttons. Install as a PWA for mobile lock-screen alerts.
            </Text>

            <View style={styles.notifActions}>
              <SpringPressable onPress={handleTestNotification} style={styles.testBtn}>
                <Text style={styles.testBtnText}>Send Test Alert</Text>
              </SpringPressable>
              <View style={styles.pwaHint}>
                <Smartphone size={13} color={COLORS.inkMuted} />
                <Text style={styles.pwaHintText}>Add to Home Screen</Text>
              </View>
            </View>

            {notifFeedback && <Text style={styles.notifFeedback}>{notifFeedback}</Text>}
          </View>

          {/* Quick Manual Shipped Logger */}
          <View style={styles.shipBox}>
            <Text style={styles.sectionKicker}>LOG A WIN RIGHT NOW (+35 XP)</Text>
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
                placeholder="What did you just finish or ship?"
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.input}
                onSubmitEditing={handleLogWin}
              />
              <Pressable onPress={handleLogWin} style={styles.sendBtn}>
                <Send size={15} color={COLORS.bg} />
              </Pressable>
            </View>
          </View>

          {/* Shipped Timeline */}
          <Text style={styles.sectionKicker}>RECENTLY SHIPPED ({shippedLogs.length})</Text>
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
                <Text style={styles.logXp}>+{log.xp} XP · {log.source.replace('_', ' ')}</Text>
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
  kicker: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: COLORS.inkMuted,
  },
  pageTitle: {
    fontFamily: FONTS.displayExtra,
    fontSize: 28,
    color: COLORS.ink,
    marginTop: -8,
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
  },
  notifTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notifTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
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
    justifyContent: 'space-between',
    gap: 10,
  },
  testBtn: {
    backgroundColor: REALMS.venture.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  testBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.bg,
  },
  pwaHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pwaHintText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  notifFeedback: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: REALMS.venture.accent,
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
    fontSize: 10,
    letterSpacing: 1,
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
