import { isSafeNotificationIdentifier } from "./notificationNavigation.js";

export function getPushNotificationPath(data) {
  return isSafeNotificationIdentifier(data?.notificationId)
    ? `/notifications/${data.notificationId}`
    : "/notifications";
}

export function getPushNotificationDisplay(payload) {
  return {
    title: payload.notification?.title || payload.data?.title || "MaintAI",
    options: {
      body: payload.notification?.body || payload.data?.body || "",
      tag: payload.messageId,
      data: { notificationId: payload.data?.notificationId },
    },
  };
}
