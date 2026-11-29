import test from "node:test";
import assert from "node:assert/strict";

import { chatReducer, initialChatState } from "../src/features/chat/chatState.js";

test("failed sends retain the draft, session, and attachments for retry", () => {
  const attachment = { id: "manual.pdf:10:1", file: { name: "manual.pdf" } };
  const before = { ...initialChatState, draft: "Pressure is low", sessionId: "session-1", attachments: [attachment] };
  const sending = chatReducer(before, {
    type: "sendStarted",
    userMessage: { id: "pending-1", role: "user", content: "Pressure is low" },
  });
  assert.equal(sending.messages[0].isPending, true);
  assert.equal(sending.draft, "");
  const failed = chatReducer(sending, { type: "sendFailed", error: "Unavailable" });

  assert.equal(failed.draft, "Pressure is low");
  assert.equal(failed.sessionId, "session-1");
  assert.deepEqual(failed.attachments, [attachment]);
  assert.equal(failed.isSending, false);
  assert.deepEqual(failed.messages, []);
});

test("successful first response stores session and clears recoverable inputs", () => {
  const state = chatReducer(
    { ...initialChatState, draft: "Motor hot", attachments: [{ id: "photo" }] },
    { type: "sendStarted", userMessage: { id: "u1", role: "user", content: "Motor hot" } },
  );
  const next = chatReducer(state, {
    type: "sendSucceeded",
    sessionId: "new-session",
    userAttachments: [{ id: "uploaded-photo", processingStatus: "processing" }],
    assistantMessage: { id: "a1", role: "assistant", content: "Check airflow" },
  });

  assert.equal(next.sessionId, "new-session");
  assert.equal(next.draft, "");
  assert.deepEqual(next.attachments, []);
  assert.equal(next.showResolutionPrompt, true);
  assert.equal(next.messages.length, 2);
  assert.equal(next.messages[0].isPending, false);
  assert.deepEqual(next.messages[0].attachments, [{ id: "uploaded-photo", processingStatus: "processing" }]);
});

test("starting a new chat clears session-specific state", () => {
  const state = {
    ...initialChatState,
    sessionId: "session-1",
    draft: "draft",
    messages: [{ id: "1" }],
    attachments: [{ id: "file" }],
    machines: [{ _id: "machine-1" }],
    sessions: [{ sessionId: "session-1" }],
  };
  const next = chatReducer(state, { type: "newChat" });

  assert.equal(next.sessionId, null);
  assert.equal(next.draft, "");
  assert.deepEqual(next.messages, []);
  assert.deepEqual(next.attachments, []);
  assert.equal(next.selectedMachineId, "machine-1");
  assert.equal(next.sessions.length, 1);
});

test("continue troubleshooting hides the prompt immediately", () => {
  const state = {
    ...initialChatState,
    showResolutionPrompt: true,
  };
  const next = chatReducer(state, { type: "continueStarted" });

  assert.equal(next.showResolutionPrompt, false);
  assert.equal(next.feedbackLoading, false);
  assert.equal(next.feedbackSubmitted, false);
});
