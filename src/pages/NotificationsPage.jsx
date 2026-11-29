import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle,
  ChevronRight,
  ClipboardList,
  RefreshCw,
  XCircle,
} from "lucide-react";

import AppLayout from "../components/layout/AppLayout.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncState.jsx";
import {
  loadNotifications,
  refreshUnreadCount,
} from "../features/notifications/notificationSlice.js";
import { isSafeNotificationIdentifier } from "../features/notifications/notificationNavigation.js";
import { browserPushEnabled, hasBrowserPush, registerBrowserPush } from "../features/notifications/browserPush.js";
import "./notifications.css";

const notificationPresentation = {
  feedback_rejected: { Icon: XCircle, color: "#dc2626" },
  feedback_approved: { Icon: CheckCircle, color: "#16a34a" },
  feedback_submitted: { Icon: ClipboardList, color: "#f59e0b" },
  feedback_resubmitted: { Icon: ClipboardList, color: "#f59e0b" },
};

export default function NotificationsPage() {
  const [pushEnabled, setPushEnabled] = useState(browserPushEnabled);
  const [enablingPush, setEnablingPush] = useState(false);
  const [pushError, setPushError] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, listStatus, listError } = useSelector(
    (state) => state.notifications,
  );

  const refresh = useCallback(() => {
    dispatch(loadNotifications());
    dispatch(refreshUnreadCount());
  }, [dispatch]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function enablePush() {
    setEnablingPush(true);
    setPushError("");
    try {
      if (await Notification.requestPermission() !== "granted") {
        throw new Error("Allow notifications in your browser settings and try again.");
      }
      await registerBrowserPush();
      setPushEnabled(true);
    } catch (error) {
      setPushError(error.response?.data?.message || error.message || "Could not enable browser notifications.");
    } finally {
      setEnablingPush(false);
    }
  }

  const openNotification = (notification) => {
    if (!isSafeNotificationIdentifier(notification.id)) {
      navigate("/notifications/unavailable", { state: { notification } });
      return;
    }

    navigate(`/notifications/${notification.id}`);
  };

  return (
    <AppLayout pageClassName="page--scrollable">
      <div className="notifications-page">
        <div className="notifications-header">
          <div>
            <h1>Notifications</h1>
            <p>Review MaintAI updates and feedback activity.</p>
          </div>
          <button type="button" onClick={refresh} disabled={listStatus === "loading"}>
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>

        {hasBrowserPush() && (
          <div className="notification-state-stack">
            <button type="button" onClick={enablePush} disabled={enablingPush}>
              <Bell size={17} /> {enablingPush ? "Enabling…" : pushEnabled ? "Refresh browser notifications" : "Enable browser notifications"}
            </button>
            {pushEnabled && <p role="status">Browser notifications are enabled.</p>}
            {pushError && <ErrorState>{pushError}</ErrorState>}
          </div>
        )}

        {(listStatus === "idle" || listStatus === "loading") && items.length === 0 && (
          <LoadingState>Loading notifications...</LoadingState>
        )}

        {listStatus === "failed" && (
          <div className="notification-state-stack">
            <ErrorState>{listError}</ErrorState>
            <button type="button" onClick={refresh}>
              <RefreshCw size={17} /> Retry
            </button>
          </div>
        )}

        {listStatus === "succeeded" && items.length === 0 && (
          <EmptyState>No notifications yet.</EmptyState>
        )}

        {items.length > 0 && (
          <div className="notification-list" aria-label="Notifications">
            {items.map((notification, index) => {
              const presentation = notificationPresentation[notification.type] || {
                Icon: Bell,
                color: "#6b7280",
              };
              const Icon = presentation.Icon;

              return (
                <button
                  type="button"
                  className={`notification-list-item ${notification.isRead ? "read" : "unread"}`}
                  key={notification.id || `notification-${index}`}
                  onClick={() => openNotification(notification)}
                >
                  <span
                    className="notification-list-icon"
                    style={{
                      color: presentation.color,
                      background: `${presentation.color}1f`,
                    }}
                  >
                    <Icon size={23} />
                  </span>
                  <span className="notification-list-content">
                    <span className="notification-list-title">
                      <strong>{notification.title || "MaintAI notification"}</strong>
                      {!notification.isRead && <i aria-label="Unread" />}
                    </span>
                    <span className="notification-list-message">
                      {notification.message || "Notification details are unavailable."}
                    </span>
                    {notification.createdAt && (
                      <time dateTime={notification.createdAt}>{notification.createdAt}</time>
                    )}
                  </span>
                  <ChevronRight size={21} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
