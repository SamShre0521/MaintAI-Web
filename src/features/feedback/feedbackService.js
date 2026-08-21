import apiClient from "../../api/apiClient.js";

export const createFeedbackService = (client = apiClient) => ({
  async getFeedbackBySession(sessionId) {
    try {
      const response = await client.get(`/feedback/session/${sessionId}`);
      const feedback = response.data.feedback;
      return feedback && typeof feedback === "object" ? feedback : null;
    } catch (error) {
      if (error.response?.status === 404) return null;
      throw error;
    }
  },

  async resubmitFeedback({ feedbackId, question, answer }) {
    const response = await client.patch(`/feedbacks/${feedbackId}/resubmit`, {
      question: question.trim(),
      answer: answer.trim(),
    });
    return response.data;
  },
});

const feedbackService = createFeedbackService();

export const getFeedbackBySession = (sessionId) =>
  feedbackService.getFeedbackBySession(sessionId);

export const resubmitFeedback = (payload) =>
  feedbackService.resubmitFeedback(payload);
