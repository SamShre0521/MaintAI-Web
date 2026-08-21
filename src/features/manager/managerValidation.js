import { MACHINE_DOCUMENT_EXTENSIONS } from "./managerService.js";

export const getFileExtension = (fileName = "") => {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() : "";
};

export const validateMachineUpload = ({ machineName, specifications, file }) => {
  if (!machineName.trim() || !specifications.trim() || !file) {
    return "Please enter machine name, specifications and file";
  }

  if (!MACHINE_DOCUMENT_EXTENSIONS.includes(getFileExtension(file.name))) {
    return `Choose a supported file: ${MACHINE_DOCUMENT_EXTENSIONS.join(", ")}`;
  }

  return null;
};

export const isFeedbackReadOnly = (managerStatus = "") =>
  ["approved", "rejected"].includes(managerStatus.toLowerCase());
