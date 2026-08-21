import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { CheckCircle, Clock, RefreshCw } from "lucide-react";

import AppLayout from "../components/layout/AppLayout";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncState";
import { getFeedbackByStatus } from "../features/manager/managerService";
import {
  managerListFailure,
  managerListStart,
  managerListSuccess,
} from "../features/manager/managerSlice";
import "./manager-feedback-list.css";

const listConfiguration = {
  pending: {
    title: "Pending Cases",
    description: "Review engineer feedback awaiting a manager decision.",
    emptyText: "No pending cases.",
    icon: Clock,
  },
  approved: {
    title: "Approved Cases",
    description: "View solutions already approved for the knowledge base.",
    emptyText: "No approved cases yet.",
    icon: CheckCircle,
  },
};

export default function ManagerFeedbackListPage({ status }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const activeRequest = useRef(null);
  const isMounted = useRef(true);
  const configuration = listConfiguration[status];
  const feedbacks = useSelector(
    (state) => state.manager[`${status}Feedbacks`],
  );
  const isLoading = useSelector(
    (state) => state.manager.listLoading[status],
  );
  const error = useSelector((state) => state.manager.listErrors[status]);

  const loadFeedbacks = useCallback(async () => {
    if (activeRequest.current) return activeRequest.current;
    dispatch(managerListStart(status));

    const request = getFeedbackByStatus(status)
      .then((records) => {
        if (isMounted.current) {
          dispatch(managerListSuccess({ status, feedbacks: records }));
        }
      })
      .catch((requestError) => {
        if (isMounted.current) dispatch(managerListFailure({
          status,
          error:
            requestError.response?.data?.message ||
            requestError.response?.data?.error ||
            `Failed to load ${status} cases`,
        }));
      })
      .finally(() => {
        if (activeRequest.current === request) activeRequest.current = null;
      });

    activeRequest.current = request;
    return request;
  }, [dispatch, status]);

  useEffect(() => {
    isMounted.current = true;
    loadFeedbacks();
    return () => {
      isMounted.current = false;
    };
  }, [loadFeedbacks]);

  const StatusIcon = configuration.icon;

  return (
    <AppLayout>
      <div className="manager-list-page">
        <div className="dashboard-header">
          <div>
            <h1>{configuration.title}</h1>
            <p>{configuration.description}</p>
          </div>

          <button className="refresh-btn" onClick={loadFeedbacks} disabled={isLoading}>
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>

        {isLoading && <LoadingState>Loading {status} cases...</LoadingState>}
        {!isLoading && error && <ErrorState>{error}</ErrorState>}
        {!isLoading && !error && feedbacks.length === 0 && (
          <EmptyState>{configuration.emptyText}</EmptyState>
        )}

        {!isLoading && !error && feedbacks.length > 0 && (
          <div className="manager-case-grid">
            {feedbacks.map((feedback) => (
              <button
                type="button"
                className={`manager-case-card manager-case-card--${status}`}
                key={feedback._id}
                onClick={() => navigate(`/manager/review/${feedback._id}`)}
              >
                <span className="manager-case-icon">
                  <StatusIcon size={22} />
                </span>
                <span className="manager-case-content">
                  <strong>{feedback.question}</strong>
                  <small>
                    {feedback.userId?.name || "Unknown Engineer"} •{" "}
                    {feedback.department || "-"}
                  </small>
                </span>
                <span className={`review-status ${status}`}>{status}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
