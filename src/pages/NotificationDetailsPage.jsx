import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  CheckCircle,
  ChevronRight,
  Clock,
  RefreshCw,
  XCircle,
} from "lucide-react";

import AppLayout from "../components/layout/AppLayout.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncState.jsx";
import { loadNotificationDetail } from "../features/notifications/notificationSlice.js";
import {
  getNotificationDestination,
  isSafeNotificationIdentifier,
} from "../features/notifications/notificationNavigation.js";
import "./notifications.css";

const detailPresentation = {
  feedback_rejected: {
    Icon: XCircle,
    heading: "Revision Required",
    tone: "rejected",
  },
  feedback_approved: {
    Icon: CheckCircle,
    heading: "Approved Solution",
    tone: "approved",
  },
  feedback_submitted: {
    Icon: Clock,
    heading: "Feedback Submitted",
    tone: "pending",
  },
  feedback_resubmitted: {
    Icon: Clock,
    heading: "Feedback Resubmitted",
    tone: "pending",
  },
};

export default function NotificationDetailsPage({ unavailable = false }) {
  const { notificationId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const role = useSelector((state) => state.auth.user?.role || "");
  const {
    detail,
    detailStatus,
    detailError,
    activeDetailId,
  } = useSelector((state) => state.notifications);

  const suppliedNotification = unavailable
    ? location.state?.notification || null
    : null;
  const identifierIsSafe = isSafeNotificationIdentifier(notificationId);

  useEffect(() => {
    if (unavailable || !identifierIsSafe) return;
    dispatch(loadNotificationDetail(notificationId));
  }, [dispatch, identifierIsSafe, notificationId, unavailable]);

  if (unavailable) {
    return (
      <AppLayout pageClassName="page--scrollable">
        <NotificationDetailsContent
          notification={suppliedNotification}
          navigate={navigate}
          fallback="This notification has no valid identifier, so its linked record cannot be opened."
        />
      </AppLayout>
    );
  }

  if (!identifierIsSafe) {
    return (
      <AppLayout pageClassName="page--scrollable">
        <div className="notification-state-stack">
          <ErrorState>Notification details are unavailable.</ErrorState>
          <button type="button" onClick={() => navigate("/notifications")}>
            Back to notifications
          </button>
        </div>
      </AppLayout>
    );
  }

  const matchesRequestedDetail =
    activeDetailId === notificationId && detail?.id === notificationId;

  const requestedDetailFailed =
    activeDetailId === notificationId && detailStatus === "failed";

  if (detailStatus === "loading" || (!matchesRequestedDetail && !requestedDetailFailed)) {
    return <AppLayout pageClassName="page--scrollable"><LoadingState>Loading notification details...</LoadingState></AppLayout>;
  }

  if (requestedDetailFailed) {
    return (
      <AppLayout pageClassName="page--scrollable">
        <div className="notification-state-stack">
          <ErrorState>{detailError}</ErrorState>
          <button type="button" onClick={() => dispatch(loadNotificationDetail(notificationId))}>
            <RefreshCw size={17} /> Retry
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout pageClassName="page--scrollable">
      <NotificationDetailsContent
        notification={matchesRequestedDetail ? detail : null}
        navigate={navigate}
        role={role}
      />
    </AppLayout>
  );
}

function NotificationDetailsContent({ notification, navigate, role, fallback }) {
  if (!notification) {
    return <EmptyState>Notification details are unavailable.</EmptyState>;
  }

  const presentation = detailPresentation[notification.type] || {
    Icon: Bell,
    heading: notification.title || "Notification",
    tone: "neutral",
  };
  const Icon = presentation.Icon;
  const destination = getNotificationDestination(notification, role);
  const fallbackMessage = fallback || destination.fallback;

  return (
    <div className="notification-details-page">
      <div className="notification-details-header">
        <button type="button" className="back-btn" onClick={() => navigate("/notifications")}>
          <ArrowLeft size={18} /> Back
        </button>
        <div>
          <h1>{presentation.heading}</h1>
          <p>{notification.isRead ? "Read notification" : "Notification"}</p>
        </div>
      </div>

      <section className={`notification-detail-banner ${presentation.tone}`}>
        <Icon size={28} />
        <div>
          <strong>{notification.title || presentation.heading}</strong>
          <p>{notification.message || "Notification details are unavailable."}</p>
        </div>
      </section>

      {notification.createdAt && (
        <p className="notification-created-at">
          Received: <time dateTime={notification.createdAt}>{notification.createdAt}</time>
        </p>
      )}

      {notification.question && (
        <DetailCard title="Issue">{notification.question}</DetailCard>
      )}
      {notification.answer && (
        <DetailCard title="Submitted Solution">{notification.answer}</DetailCard>
      )}
      {notification.managerComment && (
        <DetailCard title={notification.type === "feedback_rejected" ? "Rejection Reason" : "Manager Comment"}>
          {notification.managerComment}
        </DetailCard>
      )}
      {notification.managerStatus && (
        <DetailCard title="Current Status">{notification.managerStatus}</DetailCard>
      )}

      {destination.path ? (
        <button
          type="button"
          className="notification-target-button"
          onClick={() => navigate(destination.path)}
        >
          {destination.label} <ChevronRight size={19} />
        </button>
      ) : (
        <div className="notification-target-fallback" role="status">
          {fallbackMessage}
        </div>
      )}
    </div>
  );
}

function DetailCard({ title, children }) {
  return (
    <section className="notification-detail-card">
      <h2>{title}</h2>
      <p>{children}</p>
    </section>
  );
}
