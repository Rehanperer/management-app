import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONTS, REALMS, type RealmId } from '../theme/tokens';

export function RealmBadge({ realm, compact = false }: { realm: RealmId; compact?: boolean }) {
  const meta = REALMS[realm];
  return (
    <View style={[styles.badge, { backgroundColor: meta.softBg, borderColor: meta.border }]}>
      <View style={[styles.dot, { backgroundColor: meta.accent }]} />
      <Text style={[styles.label, { color: meta.accent }]}>
        {compact ? meta.shortLabel : meta.label.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
});
