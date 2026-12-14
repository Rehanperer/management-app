import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { CheckCircle2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react-native';
import { COLORS, FONTS, REALMS, type RealmId } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { FadeSlideIn, PulseDot, ScreenTransition, SpringPressable } from '../../src/components/AnimatedPrimitives';
import { ApplePaySuccess } from '../../src/components/ApplePaySuccess';
import { showDirectNotification } from '../../src/utils/notifications';
import { triggerHaptic } from '../../src/utils/haptics';
import { startSoundscape, stopSoundscape, type SoundscapeType } from '../../src/utils/soundscape';

export default function FocusStudioScreen() {
  const shippedLogs = useAppStore((s) => s.shippedLogs);
  const tasks = useAppStore((s) => s.tasks);
  const rotaractProjects = useAppStore((s) => s.rotaractProjects);
  const ventures = useAppStore((s) => s.ventures);
  const personalHabits = useAppStore((s) => s.personalHabits);
  const addShippedLog = useAppStore((s) => s.addShippedLog);
  const totalXp = useAppStore((s) => s.totalXp);

  const [timerMode, setTimerMode] = useState<'study' | 'gym'>('study');
  const [realm, setRealm] = useState<RealmId>('university');
  const [label, setLabel] = useState('');
  const [presetSec, setPresetSec] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [soundscape, setSoundscape] = useState<SoundscapeType>('off');
  const [toast, setToast] = useState<{ label: string; xp?: number; accent?: string } | null>(null);

  useEffect(() => {
    return () => stopSoundscape();
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          triggerHaptic('success');
          showDirectNotification(
            timerMode === 'gym'
              ? 'Gym Rest Complete — Next Set!'
              : `[${REALMS[realm].shortLabel}] Focus Session Complete!`,
            label.trim() || (timerMode === 'gym' ? 'Hit your next set.' : 'Log your deep work win!')
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, realm, label, timerMode]);

  const activeMeta = timerMode === 'gym' ? REALMS.personal : REALMS[realm];
  const progress = Math.max(0, Math.min(1, (presetSec - secondsLeft) / presetSec));
  const radius = 84;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - progress);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const handleSwitchMode = (mode: 'study' | 'gym') => {
    setRunning(false);
    setTimerMode(mode);
    const nextSec = mode === 'study' ? 25 * 60 : 90;
    setPresetSec(nextSec);
    setSecondsLeft(nextSec);
  };

  const handleSoundscape = (next: SoundscapeType) => {
    setSoundscape(next);
    startSoundscape(next);
  };

  const handleComplete = () => {
    const elapsedMin = Math.max(1, Math.round((presetSec - secondsLeft) / 60));
    const earned = timerMode === 'gym' ? 25 : elapsedMin >= 25 ? 60 : 35;
    const targetRealm: RealmId = timerMode === 'gym' ? 'personal' : realm;
    const title =
      label.trim() ||
      (timerMode === 'gym' ? 'Gym Set / Workout Block' : `${Math.round(presetSec / 60)}m Deep Focus`);

    addShippedLog({
      title,
      realm: targetRealm,
      xp: earned,
      source: 'focus_session',
      durationMin: elapsedMin,
    });
    setToast({ label: title, xp: earned, accent: activeMeta.accent });
    setRunning(false);
    setSecondsLeft(presetSec);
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

  // Semester Wrapped Telemetry
  const uniDone = tasks.filter((t) => t.realm === 'university' && t.completed).length;
  const racHours = rotaractProjects.reduce((a, p) => a + p.hoursLogged, 0);
  const ventureTotal = ventures.reduce((a, v) => a + v.valueUsd, 0);
  const habitSessions = personalHabits.reduce((a, h) => a + h.sessionsThisWeek, 0);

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
            <FadeSlideIn delay={0}>
              <View style={styles.header}>
                <Text style={styles.pageTitle}>Focus</Text>
                <View style={styles.modeSwitch}>
                  {(['study', 'gym'] as const).map((m) => (
                    <SpringPressable
                      key={m}
                      onPress={() => handleSwitchMode(m)}
                      style={[styles.modeBtn, timerMode === m && styles.modeBtnActive]}
                    >
                      <Text style={[styles.modeText, timerMode === m && styles.modeTextActive]}>
                        {m === 'study' ? 'Study' : 'Gym Rest'}
                      </Text>
                    </SpringPressable>
                  ))}
                </View>
              </View>
            </FadeSlideIn>

            {/* Timer Card */}
            <FadeSlideIn delay={50}>
              <View style={[styles.timerCard, { borderColor: activeMeta.border }]}>
                {timerMode === 'study' && (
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
                )}

                <TextInput
                  value={label}
                  onChangeText={setLabel}
                  placeholder={
                    timerMode === 'gym' ? 'Exercise / Set name (optional)' : 'What are you locking in on?'
                  }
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
                    <View style={styles.clockStatusRow}>
                      {running && <PulseDot color={activeMeta.accent} size={6} />}
                      <Text style={styles.clockSub}>
                        {timerMode === 'gym' ? 'REST TIMER' : activeMeta.label.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.presetRow}>
                  {(timerMode === 'study'
                    ? [
                        { sec: 15 * 60, label: '15m' },
                        { sec: 25 * 60, label: '25m' },
                        { sec: 45 * 60, label: '45m' },
                        { sec: 60 * 60, label: '60m' },
                      ]
                    : [
                        { sec: 60, label: '60s' },
                        { sec: 90, label: '90s' },
                        { sec: 120, label: '120s' },
                      ]
                  ).map((p) => (
                    <SpringPressable
                      key={p.sec}
                      onPress={() => {
                        setRunning(false);
                        setPresetSec(p.sec);
                        setSecondsLeft(p.sec);
                      }}
                      style={[
                        styles.presetBtn,
                        presetSec === p.sec && {
                          borderColor: activeMeta.accent,
                          backgroundColor: activeMeta.softBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          presetSec === p.sec && { color: activeMeta.accent },
                        ]}
                      >
                        {p.label}
                      </Text>
                    </SpringPressable>
                  ))}
                </View>

                {/* Ambient Soundscape Bar (Web Audio API) */}
                {Platform.OS === 'web' && (
                  <View style={styles.soundRow}>
                    {soundscape === 'off' ? (
                      <VolumeX size={14} color={COLORS.inkSubtle} />
                    ) : (
                      <Volume2 size={14} color={activeMeta.accent} />
                    )}
                    {(
                      [
                        { id: 'off', label: 'Silent' },
                        { id: 'brown', label: 'Brown Noise' },
                        { id: 'rain', label: 'Soft Rain' },
                      ] as Array<{ id: SoundscapeType; label: string }>
                    ).map((s) => (
                      <SpringPressable
                        key={s.id}
                        onPress={() => handleSoundscape(s.id)}
                        style={[
                          styles.soundChip,
                          soundscape === s.id && {
                            borderColor: activeMeta.border,
                            backgroundColor: activeMeta.softBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.soundText,
                            soundscape === s.id && { color: activeMeta.accent },
                          ]}
                        >
                          {s.label}
                        </Text>
                      </SpringPressable>
                    ))}
                  </View>
                )}

                <View style={styles.controlsRow}>
                  <SpringPressable
                    onPress={() => {
                      setRunning(false);
                      setSecondsLeft(presetSec);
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

            {/* Semester Wrapped Telemetry */}
            <FadeSlideIn delay={90}>
              <View style={styles.wrappedCard}>
                <Text style={styles.kicker}>PulseOS Wrapped</Text>
                <View style={styles.wrappedGrid}>
                  <View style={styles.wrappedCell}>
                    <Text style={[styles.wrappedVal, { color: REALMS.university.accent }]}>
                      {uniDone}
                    </Text>
                    <Text style={styles.wrappedLabel}>Uni Shipped</Text>
                  </View>
                  <View style={styles.wrappedCell}>
                    <Text style={[styles.wrappedVal, { color: REALMS.rotaract.accent }]}>
                      {racHours.toFixed(1)}h
                    </Text>
                    <Text style={styles.wrappedLabel}>Rotaract</Text>
                  </View>
                  <View style={styles.wrappedCell}>
                    <Text style={[styles.wrappedVal, { color: REALMS.venture.accent }]}>
                      ${ventureTotal}
                    </Text>
                    <Text style={styles.wrappedLabel}>Venture</Text>
                  </View>
                  <View style={styles.wrappedCell}>
                    <Text style={[styles.wrappedVal, { color: REALMS.personal.accent }]}>
                      {habitSessions}
                    </Text>
                    <Text style={styles.wrappedLabel}>Gym & Habits</Text>
                  </View>
                </View>
              </View>
            </FadeSlideIn>

            {/* Realm Telemetry */}
            <FadeSlideIn delay={120}>
              <View style={styles.statsCard}>
                <View style={styles.statsHeader}>
                  <Text style={styles.kicker}>XP Breakdown</Text>
                  <Text style={styles.totalXpText}>{totalXp} XP</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
  },
  pageTitle: {
    fontFamily: FONTS.displayExtra,
    fontSize: 28,
    color: COLORS.ink,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 3,
    gap: 4,
  },
  modeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modeBtnActive: {
    backgroundColor: COLORS.ink,
  },
  modeText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    color: COLORS.inkMuted,
  },
  modeTextActive: {
    color: COLORS.bg,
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
    gap: 3,
  },
  clockText: {
    fontFamily: FONTS.monoBold,
    fontSize: 40,
    letterSpacing: 1,
  },
  clockStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  soundChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  soundText: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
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
  wrappedCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  wrappedGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  wrappedCell: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  wrappedVal: {
    fontFamily: FONTS.displayExtra,
    fontSize: 18,
  },
  wrappedLabel: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    color: COLORS.inkMuted,
    textAlign: 'center',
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
