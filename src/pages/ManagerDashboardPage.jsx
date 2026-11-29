import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  MessageSquare,
  Clock,
  CheckCircle,
  Library,
  RefreshCw,
  UserPlus,
  FileText,
} from "lucide-react";

import AppLayout from "../components/layout/AppLayout";
import {
  managerStart,
  managerSuccess,
  managerFailure,
} from "../features/manager/managerSlice";
import { getFeedbackByStatus } from "../features/manager/managerService";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncState";

import "./manager-dashboard.css";
import { Link, useNavigate } from "react-router-dom";

export default function ManagerDashboard() {
  const dispatch = useDispatch();
  const activeRequest = useRef(null);
  const isMounted = useRef(true);

  const { pendingFeedbacks, approvedFeedbacks, isLoading, error } =
    useSelector((state) => state.manager);

  const navigate = useNavigate();
  const loadDashboard = useCallback(async () => {
    if (activeRequest.current) return activeRequest.current;

    dispatch(managerStart());
    const request = Promise.all([
      getFeedbackByStatus("pending"),
      getFeedbackByStatus("approved"),
    ])
      .then(([pending, approved]) => {
        if (!isMounted.current) return;
        dispatch(managerSuccess({
          pendingFeedbacks: pending,
          approvedFeedbacks: approved,
        }));
      })
      .catch((error) => {
        if (isMounted.current) dispatch(managerFailure(error.message));
      })
      .finally(() => {
        if (activeRequest.current === request) activeRequest.current = null;
      });

    activeRequest.current = request;
    return request;
  }, [dispatch]);

  useEffect(() => {
    isMounted.current = true;
    loadDashboard();
    return () => {
      isMounted.current = false;
    };
  }, [loadDashboard]);

  const totalFeedbacks = pendingFeedbacks.length + approvedFeedbacks.length;

  return (
    <AppLayout>
      <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1>Manager Dashboard</h1>
          <p>
            Review engineer feedback before storing approved solutions in the
            knowledge base.
          </p>
        </div>

        <div className="dashboard-actions">
          <Link className="refresh-btn" to="/manager/knowledge-base">
            <Library size={18} />
            Manage documents and stored solutions
          </Link>
          <Link className="refresh-btn" to="/manager/invite">
            <UserPlus size={18} />
            Invite a user
          </Link>
          <Link className="refresh-btn" to="/documents">
            <FileText size={18} />
            Review document submissions
          </Link>
          <button className="refresh-btn" onClick={loadDashboard} disabled={isLoading}>
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>
      </div>

      {isLoading && <LoadingState>Loading dashboard...</LoadingState>}

      {error && <ErrorState>{error}</ErrorState>}

      {!isLoading && (
        <>
          <div className="metric-grid">
            <MetricCard
              icon={<MessageSquare />}
              title="Total Feedbacks"
              to="/manager/feedback"
              value={totalFeedbacks}
              subtitle="In your department"
              color="#F1C84B"
            />

            <MetricCard
              icon={<Clock />}
              title="Pending"
              to="/manager/pending"
              value={pendingFeedbacks.length}
              subtitle="Needs review"
              color="#F97316"
            />

            <MetricCard
              icon={<CheckCircle />}
              title="Approved"
              to="/manager/approved"
              value={approvedFeedbacks.length}
              subtitle="Approved issues"
              color="#22C55E"
            />

            <MetricCard
              icon={<Library />}
              title="Knowledge Base"
              to="/manager/knowledge-base"
              value={approvedFeedbacks.length}
              subtitle="Stored solutions"
              color="#7C3AED"
            />
          </div>

          <div className="section-card">
            <div className="section-header">
              <h2>Pending Approvals</h2>
              <span>{pendingFeedbacks.length}</span>
            </div>

            {pendingFeedbacks.length === 0 ? (
              <EmptyState>No pending approvals.</EmptyState>
            ) : (
              <div className="pending-list">
                {pendingFeedbacks.map((item) => (
                  <div className="pending-item" key={item._id}>
                    <div className="pending-icon">
                      <Clock size={20} />
                    </div>

                    <div className="pending-content">
                      <h3>{item.question}</h3>
                      <p>
                        {item.userId?.name || "Unknown Engineer"} •{" "}
                        {item.department || "-"}
                      </p>
                    </div>

                    <span className="status-pill">pending</span>

                    <button className="review-btn" onClick={() => navigate(`/manager/review/${item._id}`)}> Review</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
      </div>
    </AppLayout>
  );
}

function MetricCard({ icon, title, value, subtitle, color, to }) {
  return (
    <Link className="metric-card" to={to}>
      <div
        className="metric-icon"
        style={{
          background: `${color}22`,
          color,
        }}
      >
        {icon}
      </div>

      <div className="metric-title">{title}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-subtitle" style={{ color }}>
        {subtitle}
      </div>
    </Link>
  );
}
