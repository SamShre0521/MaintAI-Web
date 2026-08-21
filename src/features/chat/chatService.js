import apiClient from "../../api/apiClient";

export const getMachines = async () => {
  const response = await apiClient.get("/machines");

  console.log("Machines response:", response.data);

  return response.data.machines || [];
};

export const sendChatMessage = async ({ message, machineId, sessionId }) => {
  const payload = {
    message,
    machineId,
  };

  if (sessionId) {
    payload.sessionId = sessionId;
  }

  const response = await apiClient.post("/chat", payload);
  return response.data;
};

export const getChatSessions = async () => {
  const response = await apiClient.get("/sessions");

  console.log("Sessions response:", response.data);

  return response.data.sessions || [];
};

export const getSessionMessages = async (sessionId) => {
  const response = await apiClient.get(`/sessions/${sessionId}/messages`);

  console.log("Session messages response:", response.data);

  return response.data.messages || [];
};

export const submitChatFeedback = async ({
  sessionId,
  companyId,
  question,
  answer,
  engineerFeedback,
  conversation,
}) => {
  const response = await apiClient.post("/feedback", {
    sessionId,
    companyId,
    question,
    answer,
    engineerFeedback,
    conversation,
  });

  return response.data;
};