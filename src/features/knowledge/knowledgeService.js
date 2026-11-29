import apiClient from "../../api/apiClient.js";
import { getFileExtension } from "../manager/managerValidation.js";

const documentTypes = {
  pdf: "application/pdf",
  txt: "text/plain",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export const KNOWLEDGE_DOCUMENT_ACCEPT = Object.keys(documentTypes).map((extension) => `.${extension}`).join(",");

export function validateKnowledgeFiles(files) {
  if (!files.length) return "Select at least one file.";
  if (files.length > 5) return "Select at most five files.";
  if (files.some((file) => file.size > 25 * 1024 * 1024)) return "Each file must be 25 MB or smaller.";
  const unsupported = files.find((file) => !Object.hasOwn(documentTypes, getFileExtension(file.name)));
  return unsupported ? `Unsupported file: ${unsupported.name}.` : "";
}

export function createKnowledgeService(client = apiClient) {
  return {
    async load(signal) {
      const response = await client.get("/knowledge-base", { signal });
      const { knowledge, documents } = response.data;
      if (!Array.isArray(knowledge) || !Array.isArray(documents)) {
        throw new Error("The server returned an invalid knowledge base response.");
      }
      return { knowledge, documents };
    },
    async updateSolution(id, changes) {
      await client.patch(`/knowledge-base/${encodeURIComponent(id)}`, changes);
    },
    async removeDocument(id) {
      await client.delete(`/knowledge-base/documents/${encodeURIComponent(id)}`);
    },
    async restoreDocument(id) {
      await client.post(`/attachments/${encodeURIComponent(id)}/manual-ingestion`);
    },
    async uploadDocuments(machineId, files) {
      const formData = new FormData();
      for (const file of files) {
        const type = documentTypes[getFileExtension(file.name)];
        formData.append("files", file.slice(0, file.size, type), file.name);
      }
      await client.post(`/machines/${encodeURIComponent(machineId)}/documents`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    },
  };
}

export const knowledgeService = createKnowledgeService();
