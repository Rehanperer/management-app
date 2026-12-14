const CACHE_NAME = 'pulseos-v1';
const APP_SHELL = ['/', '/manifest.json'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.url.includes('/api/')) {
    return;
  }
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('/')))
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'PulseOS Reminder',
    body: 'You have an upcoming deadline.',
    taskId: null,
    realm: 'university',
  };
  try {
    if (event.data) {
      payload = { ...payload, ...event.data.json() };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: payload.taskId ? `pulse-task-${payload.taskId}` : 'pulse-general',
      renotify: true,
      requireInteraction: true,
      data: { taskId: payload.taskId, url: '/' },
      actions: payload.taskId
        ? [
            { action: 'mark_done', title: '✓ Mark Done' },
            { action: 'snooze_30', title: '⏱ Snooze 30m' },
          ]
        : [],
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action;
  const taskId = notification.data?.taskId;
  notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (clients.length > 0) {
        const client = clients[0];
        if (action && taskId) {
          client.postMessage({ type: 'NOTIFICATION_ACTION', action, taskId });
        }
        return client.focus();
      }
      const query = action && taskId ? `/?notifAction=${action}&taskId=${encodeURIComponent(taskId)}` : '/';
      return self.clients.openWindow(query);
    })
  );
});
