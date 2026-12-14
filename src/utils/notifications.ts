import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { TaskItem } from '../types/models';
import { REALMS } from '../theme/tokens';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

const webTimers = new Map<string, ReturnType<typeof setTimeout>[]>();

export async function requestAppNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    if (Notification.permission === 'granted') return 'granted';
    const result = await Notification.requestPermission();
    return result === 'granted' ? 'granted' : 'denied';
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return 'granted';
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted' ? 'granted' : 'denied';
}

export function getWebNotificationStatus(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function showDirectNotification(
  title: string,
  body: string,
  taskId?: string
): Promise<boolean> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission !== 'granted') return false;

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.showNotification(title, {
            body,
            icon: '/icon-192.png',
            badge: '/icon-192.png',
            tag: taskId ? `pulse-task-${taskId}` : `pulse-instant-${Date.now()}`,
            requireInteraction: Boolean(taskId),
            data: { taskId, url: '/' },
            ...(taskId
              ? {
                  actions: [
                    { action: 'mark_done', title: '✓ Mark Done' },
                    { action: 'snooze_30', title: '⏱ Snooze 30m' },
                  ],
                }
              : {}),
          } as NotificationOptions);
          return true;
        }
      }
      new Notification(title, { body, icon: '/icon-192.png' });
      return true;
    } catch {
      return false;
    }
  }

  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { taskId } },
    trigger: null,
  });
  return true;
}

export function clearTaskReminders(taskId: string) {
  if (Platform.OS === 'web') {
    const existing = webTimers.get(taskId);
    if (existing) {
      existing.forEach((t) => clearTimeout(t));
      webTimers.delete(taskId);
    }
  }
}

export async function scheduleTaskReminders(task: TaskItem) {
  clearTaskReminders(task.id);
  if (task.completed || !task.dueAt) return;

  const dueMs = new Date(task.dueAt).getTime();
  if (Number.isNaN(dueMs)) return;

  const realmMeta = REALMS[task.realm];
  const now = Date.now();
  const offsets = task.reminderOffsetsMin.length > 0 ? task.reminderOffsetsMin : [180, 30];

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const timers: ReturnType<typeof setTimeout>[] = [];
    offsets.forEach((offsetMin) => {
      const fireAt = dueMs - offsetMin * 60 * 1000;
      const delay = fireAt - now;
      // Browser setTimeout caps reliably around 24 days; schedule anything within 7 days
      if (delay > 1000 && delay < 7 * 24 * 60 * 60 * 1000) {
        const label =
          offsetMin >= 60 ? `${Math.round(offsetMin / 60)}h left` : `${offsetMin}m left`;
        const timer = setTimeout(() => {
          showDirectNotification(
            `[${realmMeta.shortLabel}] ${label}: ${task.title}`,
            task.courseOrClient
              ? `${task.courseOrClient} · Tap to Lock In or Mark Done`
              : `Due soon · Tap to Lock In or Mark Done`,
            task.id
          );
        }, delay);
        timers.push(timer);
      }
    });
    if (timers.length > 0) {
      webTimers.set(task.id, timers);
    }
    return;
  }

  // Native Expo Notifications
  for (const offsetMin of offsets) {
    const fireDate = new Date(dueMs - offsetMin * 60 * 1000);
    if (fireDate.getTime() > now + 2000) {
      const label = offsetMin >= 60 ? `${Math.round(offsetMin / 60)}h left` : `${offsetMin}m left`;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `[${realmMeta.shortLabel}] ${label}: ${task.title}`,
          body: task.courseOrClient ?? 'Due soon — tap to open PulseOS',
          data: { taskId: task.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireDate,
        },
      });
    }
  }
}
