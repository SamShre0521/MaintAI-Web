import { initializeApp } from "firebase/app";
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";
import { firebaseConfig, pushConfigured } from "./firebaseConfig.js";
import { getPushNotificationDisplay, getPushNotificationPath } from "./pushNotificationPath.js";

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener("notificationclick", (event) => {
  event.stopImmediatePropagation();
  event.notification.close();
  const data = event.notification.data;
  const url = new URL(getPushNotificationPath(data?.FCM_MSG?.data ?? data), self.location.origin);

  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = clients.find((client) => client.url === url.href);
    if (existing) await existing.focus();
    else await self.clients.openWindow(url.href);
  })());
});

if (pushConfigured) {
  const messaging = getMessaging(initializeApp(firebaseConfig));
  onBackgroundMessage(messaging, (payload) => {
    // Firebase displays background messages that already contain a notification.
    if (payload.notification) return;
    const { title, options } = getPushNotificationDisplay(payload);
    return self.registration.showNotification(title, options);
  });
}
