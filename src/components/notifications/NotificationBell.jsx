import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";

import { refreshUnreadCount } from "../../features/notifications/notificationSlice.js";
import "./notification-bell.css";

export default function NotificationBell() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const unreadCount = useSelector((state) => state.notifications.unreadCount);

  useEffect(() => {
    dispatch(refreshUnreadCount());
  }, [dispatch]);

  return (
    <button
      type="button"
      className="notification notification-bell-button"
      onClick={() => navigate("/notifications")}
      aria-label={
        unreadCount > 0
          ? `Notifications, ${unreadCount} unread`
          : "Notifications"
      }
    >
      <Bell aria-hidden="true" />
      {unreadCount > 0 && (
        <span className="notification-badge">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}
