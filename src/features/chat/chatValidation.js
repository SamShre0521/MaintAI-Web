export const CHAT_ATTACHMENT_EXTENSIONS = ["jpg", "jpeg", "png", "pdf"];
export const CHAT_ATTACHMENT_ACCEPT = ".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf";

const getExtension = (name = "") => name.toLowerCase().split(".").pop();

export const validateChatFiles = (files) => {
  const invalidFile = files.find((file) => !CHAT_ATTACHMENT_EXTENSIONS.includes(getExtension(file.name)));
  return invalidFile ? `Unsupported attachment: ${invalidFile.name}. Choose JPG, PNG, or PDF files.` : null;
};

export const getAttachmentKey = (file) => `${file.name}:${file.size}:${file.lastModified}`;

export const buildFeedbackPayload = ({ sessionId, messages, resolved }) => {
  const userMessages = messages.filter((message) => message.role === "user");
  const assistantMessages = messages.filter((message) => message.role === "assistant" && !message.isError);
  const question = userMessages.at(-1)?.content;
  const answer = assistantMessages.at(-1)?.content;

  if (!sessionId || !question || !answer) return null;

  return {
    sessionId,
    question,
    answer,
    engineerFeedback: resolved ? "correct" : "incorrect",
    conversation: messages
      .filter((message) => !message.isError)
      .map((message) => ({ role: message.role, content: message.content })),
  };
};
