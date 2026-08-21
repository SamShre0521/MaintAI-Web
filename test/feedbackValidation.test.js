import test from "node:test";
import assert from "node:assert/strict";

import { canEditFeedback, getHistoryDestination, normalizeFeedbackStatus, validateRejectedFeedback } from "../src/features/feedback/feedbackValidation.js";

test("only rejected feedback is editable", () => {
  assert.equal(canEditFeedback("rejected"), true);
  assert.equal(canEditFeedback("pending"), false);
  assert.equal(canEditFeedback("approved"), false);
  assert.equal(normalizeFeedbackStatus(""), "pending");
});

test("rejected editing requires both prefilled values to remain non-empty", () => {
  assert.equal(validateRejectedFeedback({ question: "Issue", answer: "Solution" }), null);
  assert.equal(validateRejectedFeedback({ question: " ", answer: "Solution" }), "Issue and solution cannot be empty.");
});

test("history navigation selects details only when feedback exists", () => {
  assert.equal(getHistoryDestination({ feedback: { _id: "f1" }, sessionId: "s1" }), "/feedback/session/s1");
  assert.equal(getHistoryDestination({ feedback: null, sessionId: "s1" }), null);
});
