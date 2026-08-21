import apiClient from "../../api/apiClient.js";

export const createChatService = (client = apiClient) => ({
  async getMachines() {
    const response = await client.get("/machines");
    return response.data.machines || [];
  },

  async sendChatMessage({ message, machineId, sessionId, attachments = [] }) {
    if (attachments.length === 0) {
      const response = await client.post("/chat", {
        message,
        ...(sessionId ? { sessionId } : {}),
        ...(!sessionId && machineId ? { machineId } : {}),
      });
      return response.data;
    }

    const formData = new FormData();
    formData.append("message", message);
    if (sessionId) formData.append("sessionId", sessionId);
    if (!sessionId && machineId) formData.append("machineId", machineId);
    attachments.forEach(({ file }) => formData.append("files", file, file.name));

    const response = await client.post("/chat", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  async getChatSessions() {
    const response = await client.get("/sessions");
    return response.data.sessions || [];
  },

  async getSessionMessages(sessionId) {
    const response = await client.get(`/sessions/${sessionId}/messages`);
    return response.data.messages || [];
  },

  async submitChatFeedback(payload) {
    const response = await client.post("/feedback", payload);
    return response.data;
  },
});

const chatService = createChatService();

export const getMachines = () => chatService.getMachines();
export const sendChatMessage = (payload) => chatService.sendChatMessage(payload);
export const getChatSessions = () => chatService.getChatSessions();
export const getSessionMessages = (sessionId) => chatService.getSessionMessages(sessionId);
export const submitChatFeedback = (payload) => chatService.submitChatFeedback(payload);
