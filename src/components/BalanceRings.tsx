import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { COLORS, FONTS, REALMS, type RealmId } from '../theme/tokens';
import type { ShippedLog } from '../types/models';

interface BalanceRingsProps {
  logs: ShippedLog[];
  totalXp: number;
  streakDays: number;
}

export function BalanceRings({ logs, totalXp, streakDays }: BalanceRingsProps) {
  const counts: Record<RealmId, number> = {
    university: 0,
    rotaract: 0,
    venture: 0,
    personal: 0,
  };
  logs.forEach((l) => {
    counts[l.realm] = (counts[l.realm] || 0) + 1;
  });

  const maxCount = Math.max(3, counts.university, counts.rotaract, counts.venture);
  const rings: Array<{ realm: RealmId; r: number }> = [
    { realm: 'university', r: 34 },
    { realm: 'rotaract', r: 25 },
    { realm: 'venture', r: 16 },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.svgWrap}>
        <Svg width={84} height={84} viewBox="0 0 84 84">
          {rings.map(({ realm, r }) => {
            const circ = 2 * Math.PI * r;
            const pct = Math.min(1, Math.max(0.12, counts[realm] / maxCount));
            const dashOffset = circ * (1 - pct);
            const meta = REALMS[realm];
            return (
              <React.Fragment key={realm}>
                <Circle
                  cx={42}
                  cy={42}
                  r={r}
                  stroke={COLORS.border}
                  strokeWidth={5}
                  fill="none"
                />
                <Circle
                  cx={42}
                  cy={42}
                  r={r}
                  stroke={meta.accent}
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeDasharray={`${circ} ${circ}`}
                  strokeDashoffset={dashOffset}
                  rotation={-90}
                  origin="42, 42"
                  fill="none"
                />
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <View style={styles.statsCol}>
        <View style={styles.topRow}>
          <Text style={styles.xpValue}>{totalXp} XP</Text>
          <View style={styles.streakPill}>
            <Text style={styles.streakText}>{streakDays}D STREAK</Text>
          </View>
        </View>
        <Text style={styles.subtitle}>Realm Momentum</Text>
        <View style={styles.legendRow}>
          {(['university', 'rotaract', 'venture'] as RealmId[]).map((r) => (
            <View key={r} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: REALMS[r].accent }]} />
              <Text style={styles.legendText}>
                {REALMS[r].shortLabel} {counts[r]}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 14,
  },
  svgWrap: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCol: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  xpValue: {
    fontFamily: FONTS.displayExtra,
    fontSize: 22,
    color: COLORS.ink,
  },
  streakPill: {
    backgroundColor: COLORS.sparkSoft,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  streakText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: COLORS.spark,
  },
  subtitle: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.ink,
  },
});
