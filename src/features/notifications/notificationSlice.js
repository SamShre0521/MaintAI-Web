import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
  getNotification,
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
} from "./notificationService.js";

const getApiError = (error, fallback) =>
  error.response?.data?.error ||
  error.response?.data?.message ||
  error.message ||
  fallback;

export const loadNotifications = createAsyncThunk(
  "notifications/loadList",
  async (_, { rejectWithValue }) => {
    try {
      return await getNotifications();
    } catch (error) {
      return rejectWithValue(getApiError(error, "Failed to load notifications."));
    }
  },
  {
    condition: (_, { getState }) =>
      getState().notifications.listStatus !== "loading",
  },
);

export const refreshUnreadCount = createAsyncThunk(
  "notifications/refreshUnreadCount",
  async (_, { rejectWithValue }) => {
    try {
      return await getUnreadCount();
    } catch (error) {
      return rejectWithValue(getApiError(error, "Failed to load unread notifications."));
    }
  },
  {
    condition: (_, { getState }) =>
      getState().notifications.countStatus !== "loading",
  },
);

export const canLoadNotificationDetail = (state, notificationId) =>
  !state.markingIds.includes(notificationId);

export const loadNotificationDetail = createAsyncThunk(
  "notifications/loadDetail",
  async (notificationId, { getState, rejectWithValue }) => {
    try {
      const knownNotification = getState().notifications.items.find(
        (item) => item.id === notificationId,
      );
      const notification = await getNotification(notificationId);
      const wasUnread = !knownNotification?.isRead && !notification.isRead;
      let unreadCount = null;

      if (wasUnread) {
        await markNotificationAsRead(notificationId);
        try {
          unreadCount = await getUnreadCount();
        } catch {
          // The local count is safely decremented when count refresh fails.
        }
      }

      const readNotification = notification.isRead || knownNotification?.isRead || wasUnread
        ? { ...notification, isRead: true }
        : notification;

      return {
        notification: readNotification,
        unreadCount,
        wasUnread,
      };
    } catch (error) {
      return rejectWithValue(
        getApiError(error, "Failed to load notification details."),
      );
    }
  },
  {
    condition: (notificationId, { getState }) => {
      const state = getState().notifications;
      return canLoadNotificationDetail(state, notificationId);
    },
  },
);

export const initialNotificationState = {
  items: [],
  unreadCount: 0,
  listStatus: "idle",
  listError: null,
  activeListRequestId: null,
  countStatus: "idle",
  countError: null,
  activeCountRequestId: null,
  detail: null,
  detailStatus: "idle",
  detailError: null,
  activeDetailId: null,
  activeDetailRequestId: null,
  markingIds: [],
};

const notificationSlice = createSlice({
  name: "notifications",
  initialState: initialNotificationState,
  reducers: {
    clearNotificationDetail(state) {
      state.detail = null;
      state.detailStatus = "idle";
      state.detailError = null;
      state.activeDetailId = null;
      state.activeDetailRequestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadNotifications.pending, (state, action) => {
        state.listStatus = "loading";
        state.listError = null;
        state.activeListRequestId = action.meta.requestId;
      })
      .addCase(loadNotifications.fulfilled, (state, action) => {
        if (state.activeListRequestId !== action.meta.requestId) return;
        state.listStatus = "succeeded";
        state.items = action.payload;
      })
      .addCase(loadNotifications.rejected, (state, action) => {
        if (action.meta.condition) return;
        if (state.activeListRequestId !== action.meta.requestId) return;
        state.listStatus = "failed";
        state.listError = action.payload || action.error.message;
      })
      .addCase(refreshUnreadCount.pending, (state, action) => {
        state.countStatus = "loading";
        state.countError = null;
        state.activeCountRequestId = action.meta.requestId;
      })
      .addCase(refreshUnreadCount.fulfilled, (state, action) => {
        if (state.activeCountRequestId !== action.meta.requestId) return;
        state.countStatus = "succeeded";
        state.unreadCount = action.payload;
      })
      .addCase(refreshUnreadCount.rejected, (state, action) => {
        if (action.meta.condition) return;
        if (state.activeCountRequestId !== action.meta.requestId) return;
        state.countStatus = "failed";
        state.countError = action.payload || action.error.message;
      })
      .addCase(loadNotificationDetail.pending, (state, action) => {
        state.detailStatus = "loading";
        state.detailError = null;
        state.detail = null;
        state.activeDetailId = action.meta.arg;
        state.activeDetailRequestId = action.meta.requestId;
        state.markingIds.push(action.meta.arg);
      })
      .addCase(loadNotificationDetail.fulfilled, (state, action) => {
        state.markingIds = state.markingIds.filter(
          (id) => id !== action.meta.arg,
        );
        if (state.activeDetailRequestId !== action.meta.requestId) return;

        const index = state.items.findIndex(
          (item) => item.id === action.payload.notification.id,
        );
        if (index >= 0) state.items[index] = action.payload.notification;

        if (action.payload.unreadCount !== null) {
          state.unreadCount = action.payload.unreadCount;
          state.countStatus = "succeeded";
        } else if (action.payload.wasUnread) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
          state.countStatus = "idle";
        }

        if (action.payload.wasUnread) {
          state.activeCountRequestId = null;
          state.countError = null;
        }

        state.detailStatus = "succeeded";
        state.detail = action.payload.notification;
      })
      .addCase(loadNotificationDetail.rejected, (state, action) => {
        if (action.meta.condition) return;
        state.markingIds = state.markingIds.filter(
          (id) => id !== action.meta.arg,
        );
        if (state.activeDetailRequestId !== action.meta.requestId) return;
        state.detailStatus = "failed";
        state.detailError = action.payload || action.error.message;
      })
      .addCase("auth/logout", () => ({ ...initialNotificationState }));
  },
});

export const { clearNotificationDetail } = notificationSlice.actions;
export default notificationSlice.reducer;
