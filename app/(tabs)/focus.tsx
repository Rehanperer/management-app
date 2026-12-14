import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { CheckCircle2, Pause, Play, RotateCcw } from 'lucide-react-native';
import { COLORS, FONTS, REALMS, type RealmId } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { FadeSlideIn, PulseDot, SpringPressable } from '../../src/components/AnimatedPrimitives';
import { ApplePaySuccess } from '../../src/components/ApplePaySuccess';
import { showDirectNotification } from '../../src/utils/notifications';

export default function FocusStudioScreen() {
  const shippedLogs = useAppStore((s) => s.shippedLogs);
  const addShippedLog = useAppStore((s) => s.addShippedLog);
  const totalXp = useAppStore((s) => s.totalXp);

  const [realm, setRealm] = useState<RealmId>('university');
  const [label, setLabel] = useState('');
  const [presetMin, setPresetMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState<{ label: string; xp?: number; accent?: string } | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          showDirectNotification(
            `[${REALMS[realm].shortLabel}] Focus Session Complete!`,
            label.trim() || 'Great deep work block — log your win!'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, realm, label]);

  const activeMeta = REALMS[realm];
  const totalSecs = presetMin * 60;
  const progress = Math.max(0, Math.min(1, (totalSecs - secondsLeft) / totalSecs));
  const radius = 84;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - progress);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const handleComplete = () => {
    const elapsed = Math.max(1, Math.round((totalSecs - secondsLeft) / 60));
    const earned = elapsed >= 25 ? 60 : 35;
    addShippedLog({
      title: label.trim() || `${presetMin}m Deep Focus (${activeMeta.label})`,
      realm,
      xp: earned,
      source: 'focus_session',
      durationMin: elapsed,
    });
    setToast({
      label: label.trim() || `${activeMeta.label} Focus Logged`,
      xp: earned,
      accent: activeMeta.accent,
    });
    setRunning(false);
    setSecondsLeft(presetMin * 60);
    setLabel('');
  };

  // Realm XP breakdown
  const xpByRealm: Record<RealmId, number> = {
    university: 0,
    rotaract: 0,
    venture: 0,
    personal: 0,
  };
  shippedLogs.forEach((l) => {
    xpByRealm[l.realm] = (xpByRealm[l.realm] || 0) + l.xp;
  });
  const maxXp = Math.max(100, ...Object.values(xpByRealm));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ApplePaySuccess
        visible={Boolean(toast)}
        label={toast?.label ?? ''}
        xp={toast?.xp}
        accent={toast?.accent}
        onDone={() => setToast(null)}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <FadeSlideIn delay={0}>
            <View style={styles.header}>
              <View>
                <Text style={styles.kicker}>DEEP WORK & TELEMETRY</Text>
                <Text style={styles.pageTitle}>Focus Studio</Text>
              </View>
              {running && (
                <View style={styles.livePill}>
                  <PulseDot color={activeMeta.accent} size={7} />
                  <Text style={[styles.liveText, { color: activeMeta.accent }]}>LOCKED IN</Text>
                </View>
              )}
            </View>
          </FadeSlideIn>

          {/* Timer Card */}
          <FadeSlideIn delay={50}>
            <View style={[styles.timerCard, { borderColor: activeMeta.border }]}>
              <View style={styles.realmRow}>
                {(['university', 'rotaract', 'venture', 'personal'] as RealmId[]).map((r) => {
                  const active = realm === r;
                  return (
                    <SpringPressable
                      key={r}
                      onPress={() => setRealm(r)}
                      style={[
                        styles.realmChip,
                        active && {
                          backgroundColor: REALMS[r].softBg,
                          borderColor: REALMS[r].border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.realmChipText,
                          active && { color: REALMS[r].accent },
                        ]}
                      >
                        {REALMS[r].shortLabel}
                      </Text>
                    </SpringPressable>
                  );
                })}
              </View>

              <TextInput
                value={label}
                onChangeText={setLabel}
                placeholder="What are you locking in on?"
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.focusInput}
              />

              <View style={styles.ringWrap}>
                <Svg width={200} height={200} viewBox="0 0 200 200">
                  <Circle
                    cx={100}
                    cy={100}
                    r={radius}
                    stroke={COLORS.border}
                    strokeWidth={8}
                    fill="none"
                  />
                  <Circle
                    cx={100}
                    cy={100}
                    r={radius}
                    stroke={activeMeta.accent}
                    strokeWidth={8}
                    strokeLinecap="round"
                    strokeDasharray={`${circ} ${circ}`}
                    strokeDashoffset={dashOffset}
                    rotation={-90}
                    origin="100, 100"
                    fill="none"
                  />
                </Svg>
                <View style={styles.clockOverlay}>
                  <Text style={[styles.clockText, { color: activeMeta.accent }]}>
                    {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                  </Text>
                  <Text style={styles.clockSub}>{activeMeta.label.toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.presetRow}>
                {[15, 25, 45, 60].map((m) => (
                  <SpringPressable
                    key={m}
                    onPress={() => {
                      setRunning(false);
                      setPresetMin(m);
                      setSecondsLeft(m * 60);
                    }}
                    style={[
                      styles.presetBtn,
                      presetMin === m && {
                        borderColor: activeMeta.accent,
                        backgroundColor: activeMeta.softBg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        presetMin === m && { color: activeMeta.accent },
                      ]}
                    >
                      {m}m
                    </Text>
                  </SpringPressable>
                ))}
              </View>

              <View style={styles.controlsRow}>
                <SpringPressable
                  onPress={() => {
                    setRunning(false);
                    setSecondsLeft(presetMin * 60);
                  }}
                  style={styles.resetBtn}
                >
                  <RotateCcw size={16} color={COLORS.inkMuted} />
                </SpringPressable>

                <SpringPressable
                  onPress={() => setRunning((r) => !r)}
                  style={[styles.playBtn, { backgroundColor: activeMeta.accent }]}
                >
                  {running ? (
                    <Pause size={16} color={COLORS.bg} />
                  ) : (
                    <Play size={16} color={COLORS.bg} />
                  )}
                  <Text style={styles.playText} numberOfLines={1}>
                    {running ? 'PAUSE' : 'START'}
                  </Text>
                </SpringPressable>

                <SpringPressable onPress={handleComplete} style={styles.shipBtn}>
                  <CheckCircle2 size={16} color={COLORS.ink} />
                  <Text style={styles.shipText}>LOG</Text>
                </SpringPressable>
              </View>
            </View>
          </FadeSlideIn>

          {/* Realm Telemetry */}
          <FadeSlideIn delay={110}>
            <View style={styles.statsCard}>
              <View style={styles.statsHeader}>
                <Text style={styles.kicker}>REALM XP DISTRIBUTION</Text>
                <Text style={styles.totalXpText}>{totalXp} TOTAL XP</Text>
              </View>

              {(['university', 'rotaract', 'venture', 'personal'] as RealmId[]).map((r) => {
                const meta = REALMS[r];
                const pct = Math.max(6, Math.round((xpByRealm[r] / maxXp) * 100));
                return (
                  <View key={r} style={styles.barRow}>
                    <View style={styles.barLabels}>
                      <Text style={[styles.barRealm, { color: meta.accent }]}>{meta.label}</Text>
                      <Text style={styles.barVal}>{xpByRealm[r]} XP</Text>
                    </View>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { width: `${pct}%`, backgroundColor: meta.accent },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </FadeSlideIn>
        </View>
      </ScrollView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  liveText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  timerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 14,
    alignItems: 'center',
  },
  realmRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  realmChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  realmChipText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    color: COLORS.inkMuted,
  },
  focusInput: {
    width: '100%',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.ink,
    textAlign: 'center',
  },
  ringWrap: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockOverlay: {
    position: 'absolute',
    alignItems: 'center',
  },
  clockText: {
    fontFamily: FONTS.monoBold,
    fontSize: 40,
    letterSpacing: 1,
  },
  clockSub: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.inkMuted,
    letterSpacing: 1,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  presetText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  resetBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 46,
    borderRadius: 12,
  },
  playText: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    color: COLORS.bg,
    letterSpacing: 0.6,
  },
  shipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
  },
  shipText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.ink,
  },
  statsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalXpText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: REALMS.venture.accent,
  },
  barRow: {
    gap: 5,
  },
  barLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barRealm: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
  },
  barVal: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  barTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.bg,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
});
