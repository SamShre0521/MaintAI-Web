import { useCallback, useEffect, useReducer, useRef } from "react";

import {
  getChatSessions,
  getMachines,
  getSessionMessages,
  sendChatMessage,
  submitChatFeedback,
} from "./chatService.js";
import { normalizeAttachments } from "../attachments/attachmentService.js";
import { getAnswerSources } from "./answerSources.js";
import { chatReducer, initialChatState } from "./chatState.js";
import {
  buildFeedbackPayload,
  getAttachmentKey,
  validateChatFiles,
} from "./chatValidation.js";

const getApiError = (error, fallback) =>
  error.response?.data?.error || error.response?.data?.message || error.message || fallback;

export function useAssistantChat() {
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const previewUrls = useRef(new Set());
  const initialLoadRequest = useRef(null);
  const sendRequestInFlight = useRef(false);
  const feedbackRequestInFlight = useRef(false);

  const revokePreview = useCallback((url) => {
    if (!url) return;
    URL.revokeObjectURL(url);
    previewUrls.current.delete(url);
  }, []);

  const clearPreviews = useCallback(() => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, []);

  useEffect(() => {
    let active = true;
    if (!initialLoadRequest.current) {
      initialLoadRequest.current = Promise.allSettled([
        getMachines(),
        getChatSessions(),
      ]);
    }

    initialLoadRequest.current.then(([machinesResult, sessionsResult]) => {
      if (!active) return;
      const machines = machinesResult.status === "fulfilled" ? machinesResult.value : [];
      const sessions = sessionsResult.status === "fulfilled" ? sessionsResult.value : [];
      dispatch({ type: "initialLoaded", machines, sessions });
      if (machinesResult.status === "rejected") {
        dispatch({ type: "validationFailed", error: getApiError(machinesResult.reason, "Failed to load machines") });
      } else if (sessionsResult.status === "rejected") {
        dispatch({ type: "validationFailed", error: getApiError(sessionsResult.reason, "Failed to load chat history") });
      }
    });

    return () => {
      active = false;
      clearPreviews();
    };
  }, [clearPreviews]);

  const setDraft = (value) => dispatch({ type: "draftChanged", value });
  const selectMachine = (machineId) => dispatch({ type: "machineSelected", machineId });

  const addAttachments = (fileList) => {
    const files = Array.from(fileList || []);
    const error = validateChatFiles(files);
    if (error) {
      dispatch({ type: "validationFailed", error });
      return;
    }

    const existingKeys = new Set(state.attachments.map((item) => item.id));
    const attachments = files
      .filter((file) => !existingKeys.has(getAttachmentKey(file)))
      .map((file) => {
        const previewUrl = URL.createObjectURL(file);
        previewUrls.current.add(previewUrl);
        return { id: getAttachmentKey(file), file, previewUrl };
      });
    if (attachments.length) dispatch({ type: "attachmentsAdded", attachments });
  };

  const removeAttachment = (id) => {
    const attachment = state.attachments.find((item) => item.id === id);
    revokePreview(attachment?.previewUrl);
    dispatch({ type: "attachmentRemoved", id });
  };

  const refreshSessions = useCallback(async () => {
    try {
      const sessions = await getChatSessions();
      dispatch({ type: "sessionsLoaded", sessions });
      return sessions;
    } catch {
      return null;
    }
  }, []);

  const sendMessage = async () => {
    if (state.isSending || sendRequestInFlight.current) return;
    const message = state.draft.trim();
    if (!message) {
      dispatch({ type: "validationFailed", error: "Please describe the issue before sending." });
      return;
    }
    if (!state.sessionId && !state.selectedMachineId) {
      dispatch({ type: "validationFailed", error: "Please select a machine before sending message." });
      return;
    }

    const userMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: message,
    };
    sendRequestInFlight.current = true;
    dispatch({ type: "sendStarted", userMessage });
    try {
      const response = await sendChatMessage({
        message,
        sessionId: state.sessionId,
        machineId: state.sessionId ? undefined : state.selectedMachineId,
        attachments: state.attachments,
      });
      if (response.error) throw new Error(response.error);

      const sources = getAnswerSources(response);
      const assistantMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.reply || "No reply received.",
        sourceType: response.sourceType || "unverified",
        sourceMessage: response.sourceMessage || "",
        sources,
        usedKnowledge: Boolean(response.usedKnowledge || sources.length),
      };
      clearPreviews();
      dispatch({
        type: "sendSucceeded",
        sessionId: response.sessionId,
        userAttachments: normalizeAttachments(response.attachments),
        assistantMessage,
      });
      void refreshSessions();
    } catch (error) {
      dispatch({ type: "sendFailed", error: getApiError(error, "Something went wrong while sending message.") });
    } finally {
      sendRequestInFlight.current = false;
    }
  };

  const openSession = async (session) => {
    if (state.isSending || state.historyLoading) return;
    dispatch({ type: "historyStarted" });
    try {
      const messages = await getSessionMessages(session.sessionId);
      clearPreviews();
      dispatch({
        type: "historySucceeded",
        sessionId: session.sessionId,
        machineId: typeof session.machineId === "object" ? session.machineId?._id : session.machineId,
        messages: messages.map((item) => ({
          id: item._id || `${item.role}-${item.createdAt || Math.random()}`,
          role: item.role,
          content: item.content || "",
          createdAt: item.createdAt,
          sourceType: item.sourceType,
          sourceMessage: item.sourceMessage,
          sources: getAnswerSources(item),
          attachments: normalizeAttachments(item.attachments),
        })),
      });
    } catch (error) {
      dispatch({ type: "historyFailed", error: getApiError(error, "Failed to open chat history") });
    }
  };

  const submitResolution = async (resolved) => {
    if (state.feedbackLoading || feedbackRequestInFlight.current) return;
    const payload = buildFeedbackPayload({ sessionId: state.sessionId, messages: state.messages, resolved });
    if (!payload) {
      dispatch({ type: "feedbackFailed", error: "Could not prepare feedback for this answer." });
      return;
    }
    feedbackRequestInFlight.current = true;
    dispatch({ type: "feedbackStarted" });
    try {
      await submitChatFeedback(payload);
      dispatch({ type: "feedbackSucceeded", resolved });
    } catch (error) {
      dispatch({ type: "feedbackFailed", error: getApiError(error, "Failed to submit feedback") });
    } finally {
      feedbackRequestInFlight.current = false;
    }
  };

  const continueTroubleshooting = async () => {
    if (state.feedbackLoading || feedbackRequestInFlight.current) return;
    const payload = buildFeedbackPayload({
      sessionId: state.sessionId,
      messages: state.messages,
      resolved: false,
    });
    if (!payload) {
      dispatch({
        type: "feedbackFailed",
        error: "Could not prepare feedback for this answer.",
      });
      return;
    }

    feedbackRequestInFlight.current = true;
    dispatch({ type: "continueStarted" });
    try {
      await submitChatFeedback(payload);
    } catch (error) {
      dispatch({
        type: "continueFeedbackFailed",
        error: getApiError(error, "Failed to submit feedback"),
      });
    } finally {
      feedbackRequestInFlight.current = false;
    }
  };

  const startNewChat = () => {
    if (state.isSending || state.feedbackLoading) return;
    clearPreviews();
    dispatch({ type: "newChat" });
  };

  const resetChat = () => {
    clearPreviews();
    dispatch({ type: "reset" });
  };

  return {
    state,
    setDraft,
    selectMachine,
    addAttachments,
    removeAttachment,
    sendMessage,
    openSession,
    submitResolution,
    continueTroubleshooting,
    startNewChat,
    resetChat,
  };
}
