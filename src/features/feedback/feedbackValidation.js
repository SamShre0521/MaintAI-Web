export const normalizeFeedbackStatus = (status = "") => {
  const normalized = status.toLowerCase();
  return ["approved", "rejected"].includes(normalized) ? normalized : "pending";
};

export const canEditFeedback = (status) =>
  normalizeFeedbackStatus(status) === "rejected";

export const validateRejectedFeedback = ({ question, answer }) => {
  if (!question.trim() || !answer.trim()) {
    return "Issue and solution cannot be empty.";
  }
  return null;
};

export const getHistoryDestination = ({ feedback, sessionId }) =>
  feedback ? `/feedback/session/${sessionId}` : null;
