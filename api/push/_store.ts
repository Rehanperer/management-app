import type { PushSubscription } from 'web-push';

export interface ScheduledReminder {
  id: string;
  title: string;
  body: string;
  fireAt: string; // ISO
  taskId?: string;
}

const memorySubs = new Map<string, PushSubscription>();
const memoryReminders = new Map<string, ScheduledReminder>();

const kvUrl = process.env.UPSTASH_REDIS_REST_URL;
const kvToken = process.env.UPSTASH_REDIS_REST_TOKEN;

async function kvCommand(args: Array<string | number>) {
  if (!kvUrl || !kvToken) return null;
  const res = await fetch(kvUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${kvToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.result;
}

export async function saveSubscription(sub: PushSubscription, reminders: ScheduledReminder[] = []) {
  memorySubs.set(sub.endpoint, sub);
  for (const r of reminders) {
    memoryReminders.set(r.id, r);
  }

  if (kvUrl && kvToken) {
    await kvCommand(['HSET', 'pulseos:push_subs', sub.endpoint, JSON.stringify(sub)]);
    for (const r of reminders) {
      await kvCommand(['HSET', 'pulseos:reminders', r.id, JSON.stringify(r)]);
    }
  }
}

export async function getAllSubscriptions(): Promise<PushSubscription[]> {
  if (kvUrl && kvToken) {
    const raw = (await kvCommand(['HVALS', 'pulseos:push_subs'])) as string[] | null;
    if (Array.isArray(raw)) {
      return raw.map((item) => JSON.parse(item) as PushSubscription);
    }
  }
  return Array.from(memorySubs.values());
}

export async function getDueReminders(nowMs: number): Promise<ScheduledReminder[]> {
  let all: ScheduledReminder[] = Array.from(memoryReminders.values());
  if (kvUrl && kvToken) {
    const raw = (await kvCommand(['HVALS', 'pulseos:reminders'])) as string[] | null;
    if (Array.isArray(raw)) {
      all = raw.map((item) => JSON.parse(item) as ScheduledReminder);
    }
  }
  return all.filter((r) => new Date(r.fireAt).getTime() <= nowMs);
}

export async function removeReminder(id: string) {
  memoryReminders.delete(id);
  if (kvUrl && kvToken) {
    await kvCommand(['HDEL', 'pulseos:reminders', id]);
  }
}
