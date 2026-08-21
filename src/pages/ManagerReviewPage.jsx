import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bot, Building2, CheckCircle, Flag, Mail, ShieldCheck, User, XCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import AppLayout from "../components/layout/AppLayout";
import { EmptyState, ErrorState, LoadingState } from "../components/common/AsyncState";
import { approveFeedback, getFeedbackById, getFeedbackByStatus, rejectFeedback } from "../features/manager/managerService";
import { managerReviewFailure, managerReviewStart, managerReviewSuccess, managerSuccess } from "../features/manager/managerSlice";
import { isFeedbackReadOnly } from "../features/manager/managerValidation";
import "./manager-review.css";

const getRequestError = (error, fallback) =>
  error.response?.data?.message || error.response?.data?.error || fallback;

const getApproverName = (approvedBy) => {
  if (!approvedBy) return "-";
  if (typeof approvedBy === "string") return approvedBy;
  return approvedBy.name || approvedBy._id || "-";
};

export default function ManagerReviewPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { feedbackId } = useParams();
  const [comment, setComment] = useState("Valid solution");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);
  const detailRequests = useRef(new Map());
  const decisionRequestInFlight = useRef(false);
  const manager = useSelector((state) => state.manager);

  const cachedFeedback = useMemo(
    () => [...manager.pendingFeedbacks, ...manager.approvedFeedbacks, ...manager.rejectedFeedbacks]
      .find((item) => item._id === feedbackId),
    [feedbackId, manager.approvedFeedbacks, manager.pendingFeedbacks, manager.rejectedFeedbacks],
  );
  const feedback = cachedFeedback || (manager.currentFeedback?._id === feedbackId ? manager.currentFeedback : null);

  useEffect(() => {
    if (feedback) return;
    let isActive = true;

    if (!detailRequests.current.has(feedbackId)) {
      dispatch(managerReviewStart());
      detailRequests.current.set(feedbackId, getFeedbackById(feedbackId));
    }

    detailRequests.current.get(feedbackId)
      .then((record) => {
        if (isActive) dispatch(managerReviewSuccess(record));
      })
      .catch((error) => {
        if (isActive) dispatch(managerReviewFailure(getRequestError(error, "Failed to load issue details")));
      });

    return () => { isActive = false; };
  }, [dispatch, feedback, feedbackId]);

  const refreshManagerFeedback = async () => {
    const [pending, approved, rejected] = await Promise.all([
      getFeedbackByStatus("pending"),
      getFeedbackByStatus("approved"),
      getFeedbackByStatus("rejected"),
    ]);
    dispatch(managerSuccess({ pendingFeedbacks: pending, approvedFeedbacks: approved, rejectedFeedbacks: rejected }));
  };

  const submitDecision = async (status) => {
    const currentStatus = feedback?.managerStatus?.toLowerCase() || "pending";
    if (!feedback || currentStatus !== "pending" || decisionRequestInFlight.current) return;
    decisionRequestInFlight.current = true;
    try {
      setIsSubmitting(true);
      setActionError(null);
      if (status === "approved") await approveFeedback(feedback._id, comment);
      else await rejectFeedback(feedback._id, comment);
      await refreshManagerFeedback();
      navigate("/manager");
    } catch (error) {
      setActionError(getRequestError(error, `Failed to mark issue as ${status}`));
    } finally {
      decisionRequestInFlight.current = false;
      setIsSubmitting(false);
    }
  };

  if (manager.reviewLoading && !feedback) return <AppLayout><LoadingState>Loading issue details...</LoadingState></AppLayout>;
  if (manager.reviewError && !feedback) return <AppLayout><ErrorState>{manager.reviewError}</ErrorState></AppLayout>;
  if (!feedback) return <AppLayout><EmptyState>Issue not found.</EmptyState></AppLayout>;

  const status = feedback.managerStatus?.toLowerCase() || "pending";
  const isReadOnly = isFeedbackReadOnly(status);
  const isCorrect = feedback.engineerFeedback?.toLowerCase() === "correct";
  const conversation = feedback.conversation?.length ? feedback.conversation : [
    { role: "user", content: feedback.question, createdAt: feedback.createdAt },
    { role: "assistant", content: feedback.answer, createdAt: feedback.createdAt },
  ];

  return (
    <AppLayout>
      <div className="review-page">
        <div className="review-top">
          <button className="back-btn" onClick={() => navigate(-1)}><ArrowLeft size={18} />Back</button>
          <span className={`review-status ${status}`}>{status}</span>
        </div>
        <h1 className="review-title">Review Issue</h1>

        <div className="issue-summary-card">
          <h2>{feedback.question}</h2>
          <div className="info-grid">
            <InfoCard icon={<User />} label="Engineer" value={feedback.userId?.name || "Unknown"} />
            <InfoCard icon={<Mail />} label="Email" value={feedback.userId?.email || "-"} />
            <InfoCard icon={<Building2 />} label="Department" value={feedback.department || "-"} />
            <InfoCard icon={<Flag />} label="Status" value={status} />
            {feedback.approvedBy && <InfoCard icon={<ShieldCheck />} label="Approved By" value={getApproverName(feedback.approvedBy)} />}
          </div>
        </div>

        <section className="conversation-card">
          <h2>Conversation</h2>
          <div className="conversation-timeline">
            {conversation.map((message, index) => {
              const isUser = message.role === "user";
              return (
                <div className={`conversation-row ${isUser ? "conversation-row--user" : "conversation-row--assistant"}`} key={`${message.createdAt || "message"}-${index}`}>
                  {!isUser && <div className="message-avatar"><Bot size={18} /></div>}
                  <div className="conversation-bubble">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content || ""}</ReactMarkdown>
                    {message.createdAt && <time>{new Date(message.createdAt).toLocaleString()}</time>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className={`engineer-feedback-marker ${isCorrect ? "correct" : "incorrect"}`}>
          {isCorrect ? <CheckCircle size={21} /> : <Flag size={21} />}
          <span>Engineer marked this answer as: {feedback.engineerFeedback || "-"}</span>
        </div>

        <div className="answer-card">
          <div className="answer-header"><div className="answer-icon"><Bot size={22} /></div><h2>AI Solution</h2></div>
          <div className="answer-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{feedback.answer || ""}</ReactMarkdown></div>
        </div>

        {!isReadOnly && (
          <div className="comment-card"><h2>Manager Comment</h2><textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Add comment before approving or rejecting..." disabled={isSubmitting} /></div>
        )}
        {isReadOnly && feedback.managerComment && <div className="comment-card"><h2>Manager Comment</h2><p>{feedback.managerComment}</p></div>}
        {actionError && <ErrorState>{actionError}</ErrorState>}

        {!isReadOnly && (
          <div className="review-action-bar">
            <button className="reject-btn" onClick={() => submitDecision("rejected")} disabled={isSubmitting}><XCircle size={20} />Reject</button>
            <button className="approve-btn" onClick={() => submitDecision("approved")} disabled={isSubmitting}><CheckCircle size={20} />{isSubmitting ? "Saving..." : "Approve & Store"}</button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function InfoCard({ icon, label, value }) {
  return <div className="info-card"><div className="info-icon">{icon}</div><div><p>{label}</p><h4>{value}</h4></div></div>;
}
