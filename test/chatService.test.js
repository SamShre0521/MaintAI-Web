import test from "node:test";
import assert from "node:assert/strict";

import { createChatService } from "../src/features/chat/chatService.js";

test("new and follow-up JSON messages obey the machine/session rule", async () => {
  const calls = [];
  const service = createChatService({
    async post(url, data) { calls.push({ url, data }); return { data: { reply: "ok" } }; },
  });

  await service.sendChatMessage({ message: "First", machineId: "machine-1" });
  await service.sendChatMessage({ message: "Next", machineId: "machine-2", sessionId: "session-1" });

  assert.deepEqual(calls, [
    { url: "/chat", data: { message: "First", machineId: "machine-1" } },
    { url: "/chat", data: { message: "Next", sessionId: "session-1" } },
  ]);
});

test("attachment chat uses repeated files multipart fields", async () => {
  const originalFormData = globalThis.FormData;
  const entries = [];
  class TestFormData { append(...values) { entries.push(values); } }
  globalThis.FormData = TestFormData;

  try {
    let request;
    const service = createChatService({
      async post(url, data, config) { request = { url, data, config }; return { data: { reply: "ok" } }; },
    });
    const first = { name: "error.jpg" };
    const second = { name: "manual.pdf" };
    await service.sendChatMessage({
      message: "Inspect these",
      machineId: "machine-1",
      attachments: [{ file: first }, { file: second }],
    });

    assert.equal(request.url, "/chat");
    assert.ok(request.data instanceof TestFormData);
    assert.deepEqual(request.config, { headers: { "Content-Type": "multipart/form-data" } });
    assert.deepEqual(entries, [
      ["message", "Inspect these"],
      ["machineId", "machine-1"],
      ["files", first, "error.jpg"],
      ["files", second, "manual.pdf"],
    ]);
  } finally {
    globalThis.FormData = originalFormData;
  }
});

test("feedback is posted without invented fields", async () => {
  let request;
  const service = createChatService({
    async post(url, data) { request = { url, data }; return { data: { ok: true } }; },
  });
  const payload = { sessionId: "s1", question: "Q", answer: "A", engineerFeedback: "correct", conversation: [] };

  await service.submitChatFeedback(payload);
  assert.deepEqual(request, { url: "/feedback", data: payload });
});
