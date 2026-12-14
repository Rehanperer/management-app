import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Pause, Play, X } from 'lucide-react-native';
import { COLORS, FONTS, REALMS } from '../theme/tokens';
import type { TaskItem } from '../types/models';
import { RealmBadge } from './RealmBadge';

interface FocusModalProps {
  task: TaskItem | null;
  onClose: () => void;
  onComplete: (task: TaskItem, elapsedMin: number) => void;
}

export function FocusModal({ task, onClose, onComplete }: FocusModalProps) {
  const [presetMin, setPresetMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (task) {
      setSecondsLeft(presetMin * 60);
      setRunning(true);
    }
  }, [task, presetMin]);

  useEffect(() => {
    if (!task || !running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [task, running]);

  if (!task) return null;

  const realmMeta = REALMS[task.realm];
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const elapsedMin = Math.max(1, Math.round((presetMin * 60 - secondsLeft) / 60));

  return (
    <Modal visible={Boolean(task)} animationType="fade" transparent>
      <View style={styles.backdrop}>
        <View style={[styles.panel, { borderColor: realmMeta.border }]}>
          <View style={styles.topBar}>
            <RealmBadge realm={task.realm} />
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={COLORS.inkMuted} />
            </Pressable>
          </View>

          <Text style={styles.kicker}>LOCK-IN FOCUS SESSION</Text>
          <Text style={styles.taskTitle}>{task.title}</Text>

          <View style={styles.clockBox}>
            <Text style={[styles.clockText, { color: realmMeta.accent }]}>
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </Text>
          </View>

          <View style={styles.presetRow}>
            {[15, 25, 45].map((m) => (
              <Pressable
                key={m}
                onPress={() => {
                  setPresetMin(m);
                  setSecondsLeft(m * 60);
                }}
                style={[
                  styles.presetChip,
                  presetMin === m && { borderColor: realmMeta.accent, backgroundColor: realmMeta.softBg },
                ]}
              >
                <Text
                  style={[
                    styles.presetText,
                    presetMin === m && { color: realmMeta.accent },
                  ]}
                >
                  {m}m
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.controlsRow}>
            <Pressable onPress={() => setRunning((r) => !r)} style={styles.pauseBtn}>
              {running ? <Pause size={16} color={COLORS.ink} /> : <Play size={16} color={COLORS.ink} />}
              <Text style={styles.pauseText}>{running ? 'Pause' : 'Resume'}</Text>
            </Pressable>

            <Pressable
              onPress={() => onComplete(task, elapsedMin)}
              style={[styles.doneBtn, { backgroundColor: realmMeta.accent }]}
            >
              <CheckCircle2 size={16} color={COLORS.bg} />
              <Text style={styles.doneText}>Ship & Log +{task.xp}XP</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 13, 16, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  panel: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    gap: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
  },
  kicker: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: COLORS.inkMuted,
  },
  taskTitle: {
    fontFamily: FONTS.display,
    fontSize: 20,
    color: COLORS.ink,
    lineHeight: 26,
  },
  clockBox: {
    alignItems: 'center',
    paddingVertical: 18,
    backgroundColor: COLORS.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  clockText: {
    fontFamily: FONTS.monoBold,
    fontSize: 54,
    letterSpacing: 2,
  },
  presetRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  presetText: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  pauseBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    backgroundColor: COLORS.surfaceElevated,
  },
  pauseText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    color: COLORS.ink,
  },
  doneBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
  },
  doneText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    color: COLORS.bg,
  },
});
