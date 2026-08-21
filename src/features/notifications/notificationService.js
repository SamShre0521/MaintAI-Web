import apiClient from "../../api/apiClient.js";

export function normalizeNotification(record = {}) {
  const source = record && typeof record === "object" ? record : {};
  const feedback = source.feedback && typeof source.feedback === "object"
    ? source.feedback
    : {};

  return {
    id: source._id?.toString() || "",
    type: source.type?.toString() || "",
    title: source.title?.toString() || "",
    message: source.message?.toString() || "",
    isRead: source.isRead === true,
    feedbackId:
      feedback._id?.toString() || source.feedbackId?.toString() || null,
    sessionId:
      feedback.sessionId?.toString() || source.sessionId?.toString() || null,
    managerComment: feedback.managerComment?.toString() || null,
    question: feedback.question?.toString() || null,
    answer: feedback.answer?.toString() || null,
    managerStatus: feedback.managerStatus?.toString() || null,
    createdAt: source.createdAt?.toString() || "",
  };
}

export function createNotificationService(client = apiClient) {
  return {
    async getNotifications() {
      const response = await client.get("/notifications");
      const records = response.data?.notifications;
      return Array.isArray(records) ? records.map(normalizeNotification) : [];
    },

    async getUnreadCount() {
      const response = await client.get("/notifications/unread-count");
      const count = Number(response.data?.unreadCount);
      return Number.isFinite(count) && count > 0 ? Math.trunc(count) : 0;
    },

    async getNotification(notificationId) {
      const response = await client.get(`/notifications/${notificationId}`);
      return normalizeNotification(response.data?.notification || response.data);
    },

    async markAsRead(notificationId) {
      await client.patch(`/notifications/${notificationId}/read`);
    },

    async markAllAsRead() {
      await client.patch("/notifications/read-all");
    },
  };
}

const notificationService = createNotificationService();

export const getNotifications = notificationService.getNotifications;
export const getUnreadCount = notificationService.getUnreadCount;
export const getNotification = notificationService.getNotification;
export const markNotificationAsRead = notificationService.markAsRead;
export const markAllNotificationsAsRead = notificationService.markAllAsRead;
