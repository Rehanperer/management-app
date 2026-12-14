import type { VercelRequest, VercelResponse } from '@vercel/node';
import webpush, { type PushSubscription } from 'web-push';
import { getAllSubscriptions } from './_store';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    return res.status(500).json({ error: 'VAPID keys not configured on server.' });
  }

  webpush.setVapidDetails('mailto:pulseos@example.com', publicKey, privateKey);

  const { title, body, taskId, subscription } = (req.body ?? {}) as {
    title?: string;
    body?: string;
    taskId?: string;
    subscription?: PushSubscription;
  };

  const targets = subscription ? [subscription] : await getAllSubscriptions();
  if (targets.length === 0) {
    return res.status(400).json({ error: 'No active push subscriptions found.' });
  }

  const payload = JSON.stringify({
    title: title || 'PulseOS Reminder',
    body: body || 'You have an upcoming deadline.',
    taskId: taskId || null,
  });

  let sent = 0;
  for (const sub of targets) {
    try {
      await webpush.sendNotification(sub, payload);
      sent += 1;
    } catch {
      // Ignore expired endpoints
    }
  }

  return res.status(200).json({ ok: true, sent });
}
