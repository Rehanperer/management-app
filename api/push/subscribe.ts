import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { PushSubscription } from 'web-push';
import { saveSubscription, type ScheduledReminder } from './_store';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { subscription, reminders } = (req.body ?? {}) as {
    subscription?: PushSubscription;
    reminders?: ScheduledReminder[];
  };

  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: 'Missing push subscription.' });
  }

  await saveSubscription(subscription, reminders ?? []);
  return res.status(200).json({ ok: true, count: (reminders ?? []).length });
}
