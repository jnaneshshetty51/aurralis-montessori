// ── AurraLIS Admin — Firebase Cloud Messaging Service Worker ──────────────────
// Handles background push notifications for the admin web portal.
// Config is sent from the main thread via postMessage so env vars aren't
// hardcoded here (service workers cannot access Vite import.meta.env).

importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-messaging-compat.js');

let messaging = null;

// ── Receive Firebase config from the main thread ──────────────────────────────
self.addEventListener('message', (event) => {
    if (!event.data || event.data.type !== 'FIREBASE_SW_CONFIG') return;

    // Only initialize once
    if (!firebase.apps.length) {
        firebase.initializeApp(event.data.config);
    }

    messaging = firebase.messaging();

    // Background message handler — shows a browser notification
    messaging.onBackgroundMessage((payload) => {
        const notification = payload.notification ?? {};
        const data         = payload.data ?? {};

        const title = notification.title ?? 'AurraLIS';
        const body  = notification.body  ?? 'You have a new update.';
        const icon  = notification.icon  ?? '/vite.svg';

        self.registration.showNotification(title, {
            body,
            icon,
            badge:     icon,
            tag:       data.tag ?? 'aurralis-admin',
            data:      data,
            requireInteraction: true,
        });
    });
});

// ── Notification click → focus or open admin tab ──────────────────────────────
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    const targetUrl = event.notification.data?.url ?? '/';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
            // If admin tab already open, focus it
            for (const client of windowClients) {
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    return client.focus();
                }
            }
            // Otherwise open a new tab
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});
