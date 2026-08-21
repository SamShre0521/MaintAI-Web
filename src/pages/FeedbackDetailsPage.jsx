import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle, Clock, RotateCcw, Send, XCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import AppLayout from "../components/layout/AppLayout";
import { EmptyState, ErrorState, LoadingState } from "../components/common/AsyncState";
import { getFeedbackBySession, resubmitFeedback } from "../features/feedback/feedbackService";
import { canEditFeedback, normalizeFeedbackStatus, validateRejectedFeedback } from "../features/feedback/feedbackValidation";
import "./feedback-details.css";

const getApiError = (error, fallback) =>
  error.response?.data?.error || error.response?.data?.message || fallback;

const getReviewerName = (approvedBy) => {
  if (!approvedBy) return null;
  if (typeof approvedBy === "string") return approvedBy;
  return approvedBy.name || approvedBy._id || null;
};

export default function FeedbackDetailsPage() {
  const { sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState(location.state?.feedback || null);
  const [isLoading, setIsLoading] = useState(!location.state?.feedback);
  const [loadError, setLoadError] = useState(null);
  const [question, setQuestion] = useState(location.state?.feedback?.question || "");
  const [answer, setAnswer] = useState(location.state?.feedback?.answer || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [wasResubmitted, setWasResubmitted] = useState(false);
  const initialLoadRequest = useRef(null);
  const submissionRequestInFlight = useRef(false);

  const applyFeedback = useCallback((record) => {
    setFeedback(record);
    setQuestion(record?.question || "");
    setAnswer(record?.answer || "");
  }, []);

  const loadFeedback = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      applyFeedback(await getFeedbackBySession(sessionId));
    } catch (error) {
      setLoadError(getApiError(error, "Failed to load feedback details."));
    } finally {
      setIsLoading(false);
    }
  }, [applyFeedback, sessionId]);

  useEffect(() => {
    if (location.state?.feedback) return;
    let active = true;

    if (initialLoadRequest.current?.sessionId !== sessionId) {
      initialLoadRequest.current = {
        sessionId,
        promise: getFeedbackBySession(sessionId),
      };
    }

    initialLoadRequest.current.promise
      .then((record) => {
        if (active) applyFeedback(record);
      })
      .catch((error) => {
        if (active) {
          setLoadError(getApiError(error, "Failed to load feedback details."));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyFeedback, location.state, sessionId]);

  const handleResubmit = async (event) => {
    event.preventDefault();
    if (!feedback || !canEditFeedback(feedback.managerStatus) || isSubmitting || submissionRequestInFlight.current) return;

    const validationError = validateRejectedFeedback({ question, answer });
    if (validationError) {
      setSubmissionError(validationError);
      return;
    }

    submissionRequestInFlight.current = true;
    setIsSubmitting(true);
    setSubmissionError(null);
    setSuccess(null);
    try {
      await resubmitFeedback({ feedbackId: feedback._id, question, answer });
      setWasResubmitted(true);
      setSuccess("Solution resubmitted for manager review");
      try {
        const refreshedFeedback = await getFeedbackBySession(sessionId);
        applyFeedback(refreshedFeedback);
      } catch (refreshError) {
        setSubmissionError(
          getApiError(
            refreshError,
            "Solution was resubmitted, but the updated status could not be refreshed. Reload this page to try again.",
          ),
        );
      }
    } catch (error) {
      setSubmissionError(getApiError(error, "Failed to resubmit solution."));
    } finally {
      submissionRequestInFlight.current = false;
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <AppLayout><LoadingState>Loading feedback details...</LoadingState></AppLayout>;
  if (loadError) return <AppLayout><div className="feedback-state"><ErrorState>{loadError}</ErrorState><button onClick={loadFeedback}><RotateCcw size={17} />Retry</button></div></AppLayout>;
  if (!feedback) return <AppLayout><EmptyState>No feedback exists for this chat session.</EmptyState></AppLayout>;

  const status = normalizeFeedbackStatus(feedback.managerStatus);
  const editable = canEditFeedback(status) && !wasResubmitted;
  const reviewer = getReviewerName(feedback.approvedBy);
  const StatusIcon = status === "approved" ? CheckCircle : status === "rejected" ? XCircle : Clock;

  return (
    <AppLayout>
      <div className="feedback-details-page">
        <div className="feedback-details-header">
          <button className="back-btn" onClick={() => navigate(-1)}><ArrowLeft size={18} />Back</button>
          <h1>{status === "approved" ? "Approved Solution" : status === "rejected" ? "Revision Required" : "Pending Review"}</h1>
        </div>

        <div className={`feedback-status-banner ${status}`}>
          <StatusIcon size={26} />
          <div><strong>{status}</strong><span>{status === "approved" ? "This solution was approved and stored in the MaintAI knowledge base." : status === "rejected" ? "This solution requires revision before another review." : "This solution is waiting for manager review."}</span></div>
        </div>

        {success && <div className="feedback-success" role="status">{success}</div>}

        <form onSubmit={handleResubmit}>
          {feedback.managerComment && <DetailCard title={status === "rejected" ? "Rejection Reason" : "Manager Comment"}><p>{feedback.managerComment}</p></DetailCard>}
          {reviewer && <DetailCard title="Reviewer / Approver"><p>{reviewer}</p></DetailCard>}

          <DetailCard title="Issue">
            {editable ? <textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={4} disabled={isSubmitting} /> : <p>{feedback.question || "-"}</p>}
          </DetailCard>

          <DetailCard title="Submitted Solution">
            {editable ? <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} rows={12} disabled={isSubmitting} /> : <ReactMarkdown remarkPlugins={[remarkGfm]}>{feedback.answer || "-"}</ReactMarkdown>}
          </DetailCard>

          {feedback.conversation?.length > 0 && (
            <section className="feedback-conversation">
              <h2>Complete Conversation</h2>
              {feedback.conversation.map((message, index) => (
                <div className={`feedback-conversation-bubble ${message.role === "user" ? "user" : "assistant"}`} key={`${message.createdAt || "message"}-${index}`}>
                  <strong>{message.role === "user" ? "Engineer" : "MaintAI"}</strong>
                  {message.role === "user" ? <p>{message.content}</p> : <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content || ""}</ReactMarkdown>}
                </div>
              ))}
            </section>
          )}

          {feedback.revisionNumber > 1 && <p className="revision-number">Revision {feedback.revisionNumber}</p>}
          {submissionError && <ErrorState>{submissionError}</ErrorState>}
          {editable && <button className="resubmit-button" type="submit" disabled={isSubmitting}><Send size={18} />{isSubmitting ? "Resubmitting..." : "Resubmit for Review"}</button>}
        </form>
      </div>
    </AppLayout>
  );
}

function DetailCard({ title, children }) {
  return <section className="feedback-detail-card"><h2>{title}</h2>{children}</section>;
}
