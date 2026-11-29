import test from "node:test";
import assert from "node:assert/strict";

import {
  getNotificationDestination,
  isSafeNotificationIdentifier,
} from "../src/features/notifications/notificationNavigation.js";

test("manager notification types map only to manager review routes", () => {
  assert.deepEqual(
    getNotificationDestination({
      type: "feedback_submitted",
      feedbackId: "feedback_123",
    }, "manager"),
    {
      path: "/manager/review/feedback_123",
      label: "Review feedback",
      fallback: null,
    },
  );

  assert.equal(
    getNotificationDestination({
      type: "feedback_resubmitted",
      feedbackId: "feedback_123",
    }, "engineer").path,
    null,
  );
});

test("approval and rejection types map to protected feedback details", () => {
  for (const type of ["feedback_approved", "feedback_rejected"]) {
    assert.equal(
      getNotificationDestination({ type, sessionId: "session-123" }, "engineer").path,
      "/feedback/session/session-123",
    );
  }
});

test("unsupported types and malformed identifiers never create routes", () => {
  assert.equal(
    getNotificationDestination({ type: "external_url", sessionId: "safe" }, "manager").path,
    null,
  );
  assert.equal(
    getNotificationDestination({ type: "feedback_approved", sessionId: "../admin" }, "engineer").path,
    null,
  );
  assert.equal(isSafeNotificationIdentifier("valid_ID-123"), true);
  assert.equal(isSafeNotificationIdentifier("https://example.com"), false);
});

test("push notifications open only the inbox or a valid notification detail", async () => {
  const { getPushNotificationPath } = await import("../src/features/notifications/pushNotificationPath.js");

  assert.equal(getPushNotificationPath({ notificationId: "notification_42" }), "/notifications/notification_42");
  assert.equal(getPushNotificationPath({ notificationId: "../manager", url: "https://example.com" }), "/notifications");
  assert.equal(getPushNotificationPath(undefined), "/notifications");
});
