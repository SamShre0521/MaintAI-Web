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

const totalStatuses = ["pending", "approved"];

const listConfiguration = {
  all: {
    title: "All Feedbacks",
    description: "View pending and approved feedback.",
    emptyText: "No feedback yet.",
  },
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
  const manager = useSelector((state) => state.manager);
  const statuses = status === "all" ? totalStatuses : [status];
  const feedbacks = statuses.flatMap((group) =>
    manager[`${group}Feedbacks`].map((feedback) => ({ feedback, group })),
  );
  const isLoading = statuses.some((group) => manager.listLoading[group]);
  const error = statuses.map((group) => manager.listErrors[group]).find(Boolean);

  const loadFeedbacks = useCallback(async () => {
    if (activeRequest.current) return activeRequest.current;

    const groups = status === "all" ? totalStatuses : [status];
    const request = Promise.all(groups.map(async (group) => {
      dispatch(managerListStart(group));
      try {
        const records = await getFeedbackByStatus(group);
        if (isMounted.current) {
          dispatch(managerListSuccess({ status: group, feedbacks: records }));
        }
      } catch (requestError) {
        if (isMounted.current) dispatch(managerListFailure({
          status: group,
          error:
            requestError.response?.data?.message ||
            requestError.response?.data?.error ||
            `Failed to load ${group} cases`,
        }));
      }
    })).finally(() => {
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

  return (
    <AppLayout>
      <div className="manager-list-page">
        <div className="dashboard-header">
          <div>
            <h1>{configuration.title}{!isLoading && !error && ` (${feedbacks.length})`}</h1>
            <p>{configuration.description}</p>
          </div>

          <button className="refresh-btn" onClick={loadFeedbacks} disabled={isLoading}>
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>

        {isLoading && <LoadingState>Loading feedback...</LoadingState>}
        {!isLoading && error && <ErrorState>{error}</ErrorState>}
        {!isLoading && !error && feedbacks.length === 0 && (
          <EmptyState>{configuration.emptyText}</EmptyState>
        )}

        {!isLoading && !error && feedbacks.length > 0 && (
          <div className="manager-case-grid">
            {feedbacks.map(({ feedback, group }) => {
              const StatusIcon = listConfiguration[group].icon;
              return (
                <button
                  type="button"
                  className={`manager-case-card manager-case-card--${group}`}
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
                  <span className={`review-status ${group}`}>{group}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
