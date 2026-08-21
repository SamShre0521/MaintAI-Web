import apiClient from "../../api/apiClient.js";

export const MANAGER_FEEDBACK_STATUSES = ["pending", "approved", "rejected"];
export const MACHINE_DOCUMENT_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "txt",
  "csv",
  "xls",
  "xlsx",
];

export const createManagerService = (client = apiClient) => ({
  async getFeedbackByStatus(status) {
    if (!MANAGER_FEEDBACK_STATUSES.includes(status)) {
      throw new Error(`Unsupported feedback status: ${status}`);
    }

    const response = await client.get("/manager/feedback", {
      params: { status },
    });

    return response.data.feedbacks || [];
  },

  async getFeedbackById(feedbackId) {
    const feedbackGroups = await Promise.all(
      MANAGER_FEEDBACK_STATUSES.map((status) =>
        this.getFeedbackByStatus(status),
      ),
    );

    return feedbackGroups.flat().find((item) => item._id === feedbackId) || null;
  },

  async updateFeedback(feedbackId, managerStatus, managerComment) {
    const response = await client.patch(`/manager/feedback/${feedbackId}`, {
      managerStatus,
      managerComment,
    });

    return response.data;
  },

  async uploadMachine({ machineName, specifications, file }) {
    const formData = new FormData();
    formData.append("machineName", machineName);
    formData.append("specifications", specifications);
    formData.append("files", file, file.name);

    const response = await client.post("/machines", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    return response.data;
  },
});

const managerService = createManagerService();

export const getFeedbackByStatus = (status) =>
  managerService.getFeedbackByStatus(status);

export const getFeedbackById = (feedbackId) =>
  managerService.getFeedbackById(feedbackId);

export const approveFeedback = (feedbackId, managerComment) =>
  managerService.updateFeedback(feedbackId, "approved", managerComment);

export const rejectFeedback = (feedbackId, managerComment) =>
  managerService.updateFeedback(feedbackId, "rejected", managerComment);

export const uploadMachine = (payload) => managerService.uploadMachine(payload);
