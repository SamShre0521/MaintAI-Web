export const SUPPORTED_NOTIFICATION_TYPES = Object.freeze([
  "feedback_approved",
  "feedback_rejected",
  "feedback_submitted",
  "feedback_resubmitted",
]);

const SAFE_IDENTIFIER = /^[A-Za-z0-9_-]{1,128}$/;

export const isSafeNotificationIdentifier = (value) =>
  typeof value === "string" && SAFE_IDENTIFIER.test(value);

export function getNotificationDestination(notification, userRole) {
  const type = notification?.type;

  if (!SUPPORTED_NOTIFICATION_TYPES.includes(type)) {
    return {
      path: null,
      label: null,
      fallback: "This notification type is not supported by the web application.",
    };
  }

  if (type === "feedback_submitted" || type === "feedback_resubmitted") {
    if (typeof userRole !== "string" || userRole.toLowerCase() !== "manager") {
      return {
        path: null,
        label: null,
        fallback: "The linked review is available only to a manager.",
      };
    }

    if (!isSafeNotificationIdentifier(notification.feedbackId)) {
      return {
        path: null,
        label: null,
        fallback: "The linked feedback review is unavailable or has expired.",
      };
    }

    return {
      path: `/manager/review/${notification.feedbackId}`,
      label: "Review feedback",
      fallback: null,
    };
  }

  if (!isSafeNotificationIdentifier(notification.sessionId)) {
    return {
      path: null,
      label: null,
      fallback: "The linked feedback conversation is unavailable or has expired.",
    };
  }

  return {
    path: `/feedback/session/${notification.sessionId}`,
    label: "Open feedback details",
    fallback: null,
  };
}
