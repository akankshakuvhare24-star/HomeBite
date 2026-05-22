/// <reference lib="webworker" />
declare const self: ServiceWorkerGlobalScope;

import { precacheAndRoute } from 'workbox-precaching';

// Use with precache injection
precacheAndRoute(self.__WB_MANIFEST || []);

// Listen for push events
self.addEventListener('push', (event) => {
  if (event.data) {
    try {
      const payload = event.data.json();
      event.waitUntil(
        self.registration.showNotification(payload.title || 'HomeBite', {
          body: payload.body || 'You have a new update.',
          icon: '/icon-192x192.png',
          badge: '/masked-icon.svg',
          data: payload.data,
        })
      );
    } catch (e) {
      // Fallback if not JSON
      event.waitUntil(
        self.registration.showNotification('HomeBite', {
          body: event.data.text(),
          icon: '/icon-192x192.png',
        })
      );
    }
  }
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
    })
  );
});
