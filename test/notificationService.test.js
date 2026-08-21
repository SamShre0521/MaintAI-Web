import test from "node:test";
import assert from "node:assert/strict";

import {
  createNotificationService,
  normalizeNotification,
} from "../src/features/notifications/notificationService.js";

test("notification list and unread count use the Flutter API envelopes", async () => {
  const calls = [];
  const service = createNotificationService({
    async get(url) {
      calls.push(url);
      if (url === "/notifications/unread-count") {
        return { data: { unreadCount: 3 } };
      }
      return {
        data: {
          notifications: [{ _id: "notification-1", type: "feedback_approved" }],
        },
      };
    },
  });

  assert.deepEqual(await service.getNotifications(), [{
    id: "notification-1",
    type: "feedback_approved",
    title: "",
    message: "",
    isRead: false,
    feedbackId: null,
    sessionId: null,
    managerComment: null,
    question: null,
    answer: null,
    managerStatus: null,
    createdAt: "",
  }]);
  assert.equal(await service.getUnreadCount(), 3);
  assert.deepEqual(calls, ["/notifications", "/notifications/unread-count"]);
});

test("notification details and read updates use exact backend paths", async () => {
  const calls = [];
  const service = createNotificationService({
    async get(url) {
      calls.push(["get", url]);
      return {
        data: {
          notification: {
            _id: "notification-1",
            feedback: {
              _id: "feedback-1",
              sessionId: "session-1",
              question: "Issue",
            },
          },
        },
      };
    },
    async patch(url) {
      calls.push(["patch", url]);
      return { data: {} };
    },
  });

  const detail = await service.getNotification("notification-1");
  await service.markAsRead("notification-1");
  await service.markAllAsRead();

  assert.equal(detail.feedbackId, "feedback-1");
  assert.equal(detail.sessionId, "session-1");
  assert.equal(detail.question, "Issue");
  assert.deepEqual(calls, [
    ["get", "/notifications/notification-1"],
    ["patch", "/notifications/notification-1/read"],
    ["patch", "/notifications/read-all"],
  ]);
});

test("notification normalization safely handles malformed records", () => {
  assert.deepEqual(normalizeNotification(null), {
    id: "",
    type: "",
    title: "",
    message: "",
    isRead: false,
    feedbackId: null,
    sessionId: null,
    managerComment: null,
    question: null,
    answer: null,
    managerStatus: null,
    createdAt: "",
  });
});
