import test from "node:test";
import assert from "node:assert/strict";

import notificationReducer, {
  canLoadNotificationDetail,
  initialNotificationState,
  loadNotificationDetail,
  loadNotifications,
  refreshUnreadCount,
} from "../src/features/notifications/notificationSlice.js";

test("notification list and unread-count loading have independent state", () => {
  let state = notificationReducer(undefined, loadNotifications.pending("list-request"));
  assert.equal(state.listStatus, "loading");

  state = notificationReducer(
    state,
    loadNotifications.fulfilled([{ id: "one", isRead: false }], "list-request"),
  );
  assert.equal(state.listStatus, "succeeded");
  assert.equal(state.items.length, 1);

  state = notificationReducer(
    state,
    refreshUnreadCount.pending("count-request"),
  );
  state = notificationReducer(state, refreshUnreadCount.fulfilled(4, "count-request"));
  assert.equal(state.unreadCount, 4);
});

test("detail completion marks the record read and refreshes unread count", () => {
  let state = {
    ...initialNotificationState,
    items: [{ id: "notification-1", isRead: false }],
    unreadCount: 2,
  };
  state = notificationReducer(
    state,
    loadNotificationDetail.pending("detail-request", "notification-1"),
  );

  assert.equal(canLoadNotificationDetail(state, "notification-1"), false);
  assert.deepEqual(state.markingIds, ["notification-1"]);

  state = notificationReducer(
    state,
    loadNotificationDetail.fulfilled(
      {
        notification: { id: "notification-1", isRead: true },
        unreadCount: 1,
        wasUnread: true,
      },
      "detail-request",
      "notification-1",
    ),
  );

  assert.equal(state.detailStatus, "succeeded");
  assert.equal(state.detail.isRead, true);
  assert.equal(state.items[0].isRead, true);
  assert.equal(state.unreadCount, 1);
  assert.deepEqual(state.markingIds, []);
});

test("notification failures remain retryable and logout clears user data", () => {
  const loading = notificationReducer(
    undefined,
    loadNotifications.pending("failed-list-request"),
  );
  const failed = notificationReducer(loading, {
    type: loadNotifications.rejected.type,
    payload: "API unavailable",
    error: { message: "Rejected" },
    meta: { condition: false, requestId: "failed-list-request" },
  });
  assert.equal(failed.listStatus, "failed");
  assert.equal(failed.listError, "API unavailable");

  const populated = {
    ...failed,
    items: [{ id: "notification-1" }],
    unreadCount: 5,
  };
  assert.deepEqual(
    notificationReducer(populated, { type: "auth/logout" }),
    initialNotificationState,
  );
});

test("responses started before logout cannot restore another user's notification state", () => {
  let state = notificationReducer(
    undefined,
    loadNotifications.pending("old-list-request"),
  );
  state = notificationReducer(
    state,
    refreshUnreadCount.pending("old-count-request"),
  );
  state = notificationReducer(state, { type: "auth/logout" });

  state = notificationReducer(
    state,
    loadNotifications.fulfilled(
      [{ id: "old-user-notification" }],
      "old-list-request",
    ),
  );
  state = notificationReducer(
    state,
    refreshUnreadCount.fulfilled(8, "old-count-request"),
  );

  assert.deepEqual(state, initialNotificationState);
});

test("an older unread-count response cannot overwrite a post-read count", () => {
  let state = {
    ...initialNotificationState,
    unreadCount: 3,
    items: [{ id: "notification-1", isRead: false }],
  };
  state = notificationReducer(
    state,
    refreshUnreadCount.pending("older-count-request"),
  );
  state = notificationReducer(
    state,
    loadNotificationDetail.pending("detail-request", "notification-1"),
  );
  state = notificationReducer(
    state,
    loadNotificationDetail.fulfilled(
      {
        notification: { id: "notification-1", isRead: true },
        unreadCount: 2,
        wasUnread: true,
      },
      "detail-request",
      "notification-1",
    ),
  );
  state = notificationReducer(
    state,
    refreshUnreadCount.fulfilled(3, "older-count-request"),
  );

  assert.equal(state.unreadCount, 2);
});
