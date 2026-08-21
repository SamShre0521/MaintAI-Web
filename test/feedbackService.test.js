import test from "node:test";
import assert from "node:assert/strict";

import { createFeedbackService } from "../src/features/feedback/feedbackService.js";

test("feedback lookup uses the session endpoint and response envelope", async () => {
  let requestedUrl;
  const service = createFeedbackService({
    async get(url) {
      requestedUrl = url;
      return { data: { feedback: { _id: "feedback-1", sessionId: "session-1" } } };
    },
  });

  assert.deepEqual(await service.getFeedbackBySession("session-1"), {
    _id: "feedback-1",
    sessionId: "session-1",
  });
  assert.equal(requestedUrl, "/feedback/session/session-1");
});

test("feedback lookup treats only 404 as no feedback", async () => {
  const notFoundService = createFeedbackService({
    async get() { throw { response: { status: 404 } }; },
  });
  assert.equal(await notFoundService.getFeedbackBySession("missing"), null);

  const failure = { response: { status: 500 } };
  const failingService = createFeedbackService({
    async get() { throw failure; },
  });
  await assert.rejects(() => failingService.getFeedbackBySession("broken"), failure);
});

test("rejected feedback resubmission trims and sends exact Flutter fields", async () => {
  let request;
  const service = createFeedbackService({
    async patch(url, data) {
      request = { url, data };
      return { data: { feedback: { managerStatus: "pending" } } };
    },
  });

  await service.resubmitFeedback({ feedbackId: "feedback-1", question: "  Issue  ", answer: "  Solution  " });
  assert.deepEqual(request, {
    url: "/feedbacks/feedback-1/resubmit",
    data: { question: "Issue", answer: "Solution" },
  });
});
