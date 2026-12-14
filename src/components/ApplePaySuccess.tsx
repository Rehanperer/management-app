import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { COLORS, FONTS, REALMS } from '../theme/tokens';
import { triggerHaptic } from '../utils/haptics';

interface ApplePaySuccessProps {
  visible: boolean;
  label: string;
  xp?: number;
  accent?: string;
  onDone: () => void;
}

/**
 * Apple Pay-style floating confirmation pill with spring ring pop + XP float.
 */
export function ApplePaySuccess({
  visible,
  label,
  xp,
  accent = REALMS.venture.accent,
  onDone,
}: ApplePaySuccessProps) {
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.3)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    triggerHaptic('success');

    translateY.setValue(-60);
    opacity.setValue(0);
    ringScale.setValue(0.3);
    checkScale.setValue(0);

    Animated.sequence([
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          speed: 22,
          bounciness: 10,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.spring(ringScale, {
          toValue: 1,
          speed: 18,
          bounciness: 14,
          useNativeDriver: true,
        }),
        Animated.spring(checkScale, {
          toValue: 1,
          delay: 90,
          speed: 20,
          bounciness: 14,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(1300),
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: -30,
          duration: 240,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      onDone();
    });
  }, [visible, label, xp, accent, onDone, translateY, opacity, ringScale, checkScale]);

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View
        style={[
          styles.pill,
          { borderColor: accent, opacity, transform: [{ translateY }] },
        ]}
      >
        <Animated.View
          style={[
            styles.ring,
            { borderColor: accent, backgroundColor: `${accent}22`, transform: [{ scale: ringScale }] },
          ]}
        >
          <Animated.View style={{ transform: [{ scale: checkScale }] }}>
            <Check size={16} color={accent} strokeWidth={3} />
          </Animated.View>
        </Animated.View>

        <View style={styles.textCol}>
          <Text style={styles.title} numberOfLines={1}>
            {label}
          </Text>
          {xp ? (
            <Text style={[styles.xp, { color: accent }]}>+{xp} XP SHIPPED</Text>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 18,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(19, 22, 28, 0.96)',
    borderWidth: 1.5,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 16,
    maxWidth: 360,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  ring: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flexShrink: 1,
  },
  title: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  xp: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    letterSpacing: 0.6,
  },
});
