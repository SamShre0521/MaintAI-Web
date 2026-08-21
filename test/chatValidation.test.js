import test from "node:test";
import assert from "node:assert/strict";

import { buildFeedbackPayload, validateChatFiles } from "../src/features/chat/chatValidation.js";

test("chat attachments match Flutter image and PDF extensions", () => {
  assert.equal(validateChatFiles([{ name: "error.JPG" }, { name: "manual.pdf" }]), null);
  assert.match(validateChatFiles([{ name: "manual.docx" }]), /Unsupported attachment/);
});

test("feedback payloads use consistent correct and incorrect outcomes", () => {
  const base = {
    sessionId: "session-1",
    messages: [
      { role: "user", content: "Machine stopped" },
      { role: "assistant", content: "Check the breaker" },
    ],
  };

  assert.deepEqual(buildFeedbackPayload({ ...base, resolved: true }), {
    sessionId: "session-1",
    question: "Machine stopped",
    answer: "Check the breaker",
    engineerFeedback: "correct",
    conversation: base.messages,
  });
  assert.equal(buildFeedbackPayload({ ...base, resolved: false }).engineerFeedback, "incorrect");
});
