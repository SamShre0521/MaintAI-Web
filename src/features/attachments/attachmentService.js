import apiClient from "../../api/apiClient.js";

export function normalizeAttachments(records) {
  if (!Array.isArray(records)) return [];

  return records.filter((record) => record && typeof record === "object").map((record) => ({
    id: String(record.id ?? record._id ?? ""),
    originalName: String(record.originalName ?? ""),
    processingStatus: String(record.processingStatus ?? ""),
    processingError: String(record.processingError ?? ""),
    knowledgeStatus: String(record.knowledgeStatus ?? ""),
  }));
}

export async function getAttachmentDownloadUrl(id, signal) {
  const response = await apiClient.get(`/attachments/${encodeURIComponent(id)}/download-url`, { signal });
  let url;
  try {
    url = new URL(response.data.url);
  } catch {
    throw new Error("This download link is unavailable.");
  }
  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error("This download link is unavailable.");
  }
  return url.href;
}

export async function updateAttachmentProcessing(id, retry, signal) {
  const path = `/attachments/${encodeURIComponent(id)}`;
  const response = retry
    ? await apiClient.post(`${path}/process-ocr`, undefined, { signal })
    : await apiClient.get(`${path}/multi-page-ocr/status`, { signal });

  return response.data.attachment ?? response.data;
}

export async function getDocumentSubmissions(signal) {
  const response = await apiClient.get("/attachments", { signal });
  return response.data.attachments.filter((document) => document && (document.id ?? document._id));
}

export async function submitDocument(id, title) {
  const documentTitle = title.trim();
  await apiClient.post(`/attachments/${encodeURIComponent(id)}/submit`, documentTitle ? { documentTitle } : {});
}

export async function reviewDocument(id, decision, comment) {
  await apiClient.post(`/attachments/${encodeURIComponent(id)}/review`, {
    decision,
    comment: comment.trim(),
  });
}
