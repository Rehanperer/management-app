import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell, Check, Clock, Flame, Play, Trash2 } from 'lucide-react-native';
import { COLORS, FONTS, REALMS } from '../theme/tokens';
import type { TaskItem } from '../types/models';
import { formatCountdown } from '../utils/time';
import { showDirectNotification } from '../utils/notifications';
import { RealmBadge } from './RealmBadge';
import { PulseDot, SpringPressable } from './AnimatedPrimitives';

interface TaskCardProps {
  task: TaskItem;
  nowMs: number;
  onToggle: (id: string) => void;
  onSnooze: (id: string, mins: number) => void;
  onDelete: (id: string) => void;
  onToggleSubtask: (taskId: string, subId: string) => void;
  onFocus: (task: TaskItem) => void;
}

export function TaskCard({
  task,
  nowMs,
  onToggle,
  onSnooze,
  onDelete,
  onToggleSubtask,
  onFocus,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);
  const realmMeta = REALMS[task.realm];
  const countdown = formatCountdown(task.dueAt, nowMs);

  const handleTestPing = async () => {
    await showDirectNotification(
      `[${realmMeta.shortLabel}] ${task.title}`,
      `${countdown.label} · Tap Mark Done or Snooze 30m`,
      task.id
    );
  };

  return (
    <View style={[styles.card, task.completed && styles.cardDone]}>
      <View style={[styles.accentBar, { backgroundColor: realmMeta.accent }]} />

      <View style={styles.content}>
        <View style={styles.topRow}>
          <RealmBadge realm={task.realm} compact />

          <View style={styles.metaRight}>
            {task.amountUsd ? (
              <View style={styles.moneyPill}>
                <Text style={styles.moneyText}>${task.amountUsd}</Text>
              </View>
            ) : null}

            <View
              style={[
                styles.countdownPill,
                countdown.isOverdue
                  ? styles.countdownOverdue
                  : countdown.isUrgent
                    ? styles.countdownUrgent
                    : null,
              ]}
            >
              {countdown.isUrgent && !task.completed ? (
                <PulseDot color={countdown.isOverdue ? COLORS.danger : COLORS.spark} size={6} />
              ) : null}
              <Text
                style={[
                  styles.countdownText,
                  countdown.isOverdue && { color: COLORS.danger },
                  countdown.isUrgent && !countdown.isOverdue && { color: COLORS.spark },
                ]}
              >
                {task.completed ? 'SHIPPED' : countdown.label}
              </Text>
            </View>
          </View>
        </View>

        <Pressable onPress={() => setExpanded((e) => !e)}>
          <Text style={[styles.title, task.completed && styles.titleDone]}>{task.title}</Text>
          {task.courseOrClient ? (
            <Text style={styles.contextTag}>{task.courseOrClient}</Text>
          ) : null}
        </Pressable>

        {task.subtasks.length > 0 && (
          <View style={styles.subtaskBox}>
            {(expanded ? task.subtasks : task.subtasks.slice(0, 2)).map((st) => (
              <Pressable
                key={st.id}
                onPress={() => onToggleSubtask(task.id, st.id)}
                style={styles.subtaskRow}
              >
                <View style={[styles.subCheck, st.done && { backgroundColor: realmMeta.accent, borderColor: realmMeta.accent }]}>
                  {st.done && <Check size={10} color={COLORS.bg} strokeWidth={3} />}
                </View>
                <Text style={[styles.subText, st.done && styles.subTextDone]}>{st.title}</Text>
              </Pressable>
            ))}
            {task.subtasks.length > 2 && !expanded ? (
              <Pressable onPress={() => setExpanded(true)}>
                <Text style={styles.moreSub}>+{task.subtasks.length - 2} more steps</Text>
              </Pressable>
            ) : null}
          </View>
        )}

        <View style={styles.actionsRow}>
          <SpringPressable
            onPress={() => onToggle(task.id)}
            style={[
              styles.shipBtn,
              task.completed
                ? styles.shipBtnDone
                : { backgroundColor: realmMeta.softBg, borderColor: realmMeta.border },
            ]}
          >
            <Check size={13} color={task.completed ? COLORS.inkMuted : realmMeta.accent} />
            <Text
              style={[
                styles.shipBtnText,
                { color: task.completed ? COLORS.inkMuted : realmMeta.accent },
              ]}
            >
              {task.completed ? 'Undo' : `Ship +${task.xp}XP`}
            </Text>
          </SpringPressable>

          {!task.completed && (
            <>
              <SpringPressable onPress={() => onFocus(task)} style={styles.miniBtn}>
                <Play size={12} color={COLORS.ink} />
                <Text style={styles.miniBtnText}>Lock In</Text>
              </SpringPressable>

              <SpringPressable onPress={() => onSnooze(task.id, 60)} style={styles.miniBtn}>
                <Clock size={12} color={COLORS.inkMuted} />
                <Text style={styles.miniBtnText}>+1h</Text>
              </SpringPressable>

              <SpringPressable onPress={handleTestPing} style={styles.iconAction}>
                <Bell size={13} color={COLORS.inkMuted} />
              </SpringPressable>
            </>
          )}

          <SpringPressable onPress={() => onDelete(task.id)} style={styles.iconAction}>
            <Trash2 size={13} color={COLORS.inkSubtle} />
          </SpringPressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  cardDone: {
    opacity: 0.55,
  },
  accentBar: {
    width: 4,
  },
  content: {
    flex: 1,
    padding: 14,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  moneyPill: {
    backgroundColor: REALMS.venture.softBg,
    borderColor: REALMS.venture.border,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  moneyText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: REALMS.venture.accent,
  },
  countdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  countdownUrgent: {
    backgroundColor: COLORS.sparkSoft,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  countdownOverdue: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  countdownText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: COLORS.inkMuted,
  },
  title: {
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
    color: COLORS.ink,
    lineHeight: 21,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: COLORS.inkMuted,
  },
  contextTag: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  subtaskBox: {
    gap: 6,
    paddingTop: 2,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subCheck: {
    width: 15,
    height: 15,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: COLORS.borderBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subText: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
    flex: 1,
  },
  subTextDone: {
    textDecorationLine: 'line-through',
    color: COLORS.inkSubtle,
  },
  moreSub: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkSubtle,
    marginLeft: 23,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  shipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  shipBtnDone: {
    backgroundColor: COLORS.bg,
    borderColor: COLORS.border,
  },
  shipBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
  },
  miniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  miniBtnText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.ink,
  },
  iconAction: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: 'auto',
  },
});
