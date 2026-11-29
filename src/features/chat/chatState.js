export const initialChatState = {
  draft: "",
  messages: [],
  machines: [],
  selectedMachineId: "",
  sessionId: null,
  attachments: [],
  sessions: [],
  isSending: false,
  machinesLoading: true,
  sessionsLoading: true,
  historyLoading: false,
  feedbackLoading: false,
  error: null,
  showResolutionPrompt: false,
  feedbackSubmitted: false,
  pendingMessageId: null,
  pendingDraft: "",
};

export function chatReducer(state, action) {
  switch (action.type) {
    case "initialLoaded":
      return {
        ...state,
        machines: action.machines,
        sessions: action.sessions,
        selectedMachineId: state.selectedMachineId || action.machines[0]?._id || "",
        machinesLoading: false,
        sessionsLoading: false,
      };
    case "draftChanged":
      return { ...state, draft: action.value, error: null };
    case "machineSelected":
      return { ...state, selectedMachineId: action.machineId, error: null };
    case "attachmentsAdded":
      return { ...state, attachments: [...state.attachments, ...action.attachments], error: null };
    case "attachmentRemoved":
      return { ...state, attachments: state.attachments.filter((item) => item.id !== action.id), error: null };
    case "validationFailed":
      return { ...state, error: action.error };
    case "sendStarted":
      return {
        ...state,
        isSending: true,
        error: null,
        showResolutionPrompt: false,
        pendingMessageId: action.userMessage.id,
        pendingDraft: state.draft,
        draft: "",
        messages: [...state.messages, { ...action.userMessage, isPending: true }],
      };
    case "sendSucceeded":
      return {
        ...state,
        isSending: false,
        draft: "",
        attachments: [],
        sessionId: state.sessionId || action.sessionId,
        messages: [
          ...state.messages.map((message) =>
            message.id === state.pendingMessageId
              ? { ...message, isPending: false, attachments: action.userAttachments ?? [] }
              : message,
          ),
          action.assistantMessage,
        ],
        sessions: action.sessions || state.sessions,
        showResolutionPrompt: true,
        feedbackSubmitted: false,
        pendingMessageId: null,
        pendingDraft: "",
      };
    case "sendFailed":
      return {
        ...state,
        isSending: false,
        error: action.error,
        draft: state.pendingDraft,
        pendingDraft: "",
        pendingMessageId: null,
        messages: state.messages.filter(
          (message) => message.id !== state.pendingMessageId,
        ),
      };
    case "sessionsLoaded":
      return { ...state, sessions: action.sessions, sessionsLoading: false };
    case "historyStarted":
      return { ...state, historyLoading: true, error: null, showResolutionPrompt: false };
    case "historySucceeded":
      return {
        ...state,
        historyLoading: false,
        sessionId: action.sessionId,
        selectedMachineId: action.machineId || state.selectedMachineId,
        messages: action.messages,
        draft: "",
        attachments: [],
        feedbackSubmitted: false,
      };
    case "historyFailed":
      return { ...state, historyLoading: false, error: action.error };
    case "feedbackStarted":
      return { ...state, feedbackLoading: true, error: null };
    case "continueStarted":
      return {
        ...state,
        error: null,
        showResolutionPrompt: false,
        feedbackSubmitted: false,
      };
    case "continueFeedbackFailed":
      return { ...state, error: action.error };
    case "feedbackSucceeded":
      return {
        ...state,
        feedbackLoading: false,
        showResolutionPrompt: false,
        feedbackSubmitted: action.resolved,
      };
    case "feedbackFailed":
      return { ...state, feedbackLoading: false, error: action.error };
    case "newChat":
      return {
        ...initialChatState,
        machines: state.machines,
        sessions: state.sessions,
        selectedMachineId: state.machines[0]?._id || "",
        machinesLoading: false,
        sessionsLoading: false,
      };
    case "reset":
      return initialChatState;
    default:
      return state;
  }
}
