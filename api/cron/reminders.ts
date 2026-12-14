import type { VercelRequest, VercelResponse } from '@vercel/node';
import webpush from 'web-push';
import { getAllSubscriptions, getDueReminders, removeReminder } from '../push/_store';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    return res.status(200).json({ ok: false, reason: 'VAPID keys missing' });
  }

  webpush.setVapidDetails('mailto:pulseos@example.com', publicKey, privateKey);

  const subs = await getAllSubscriptions();
  const due = await getDueReminders(Date.now());
  let dispatched = 0;

  if (subs.length > 0) {
    for (const rem of due) {
      const payload = JSON.stringify({
        title: rem.title,
        body: rem.body,
        taskId: rem.taskId ?? null,
      });
      for (const sub of subs) {
        try {
          await webpush.sendNotification(sub, payload);
          dispatched += 1;
        } catch {
          // Ignore expired sub
        }
      }
      await removeReminder(rem.id);
    }
  }

  return res.status(200).json({ ok: true, dueCount: due.length, dispatched });
}
