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
                    { action: 'mark_done', title: 'Mark Done' },
                    { action: 'snooze_30', title: 'Snooze 30m' },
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

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToBackgroundPush(tasks: TaskItem[]): Promise<{
  ok: boolean;
  message: string;
}> {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return { ok: false, message: 'Background Web Push is supported in installed Web PWAs.' };
  }
  const vapidPublic = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidPublic) {
    return { ok: false, message: 'EXPO_PUBLIC_VAPID_PUBLIC_KEY not configured.' };
  }

  const perm = await requestAppNotificationPermission();
  if (perm !== 'granted') {
    return { ok: false, message: 'Notification permission denied.' };
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublic) as BufferSource,
      });
    }

    const reminders = tasks
      .filter((t) => !t.completed && t.dueAt)
      .flatMap((t) =>
        (t.reminderOffsetsMin.length ? t.reminderOffsetsMin : [180, 30]).map((offset) => ({
          id: `${t.id}-${offset}`,
          title: `[${REALMS[t.realm].shortLabel}] ${t.title}`,
          body: `${offset >= 60 ? `${Math.round(offset / 60)}h` : `${offset}m`} until deadline`,
          fireAt: new Date(new Date(t.dueAt!).getTime() - offset * 60000).toISOString(),
          taskId: t.id,
        }))
      )
      .filter((r) => new Date(r.fireAt).getTime() > Date.now());

    const res = await fetch(`${window.location.origin}/api/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), reminders }),
    });
    if (!res.ok) {
      return { ok: false, message: `Server sync failed (${res.status}).` };
    }
    return { ok: true, message: `Background Push armed (${reminders.length} reminders synced).` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Push subscription failed.',
    };
  }
}
