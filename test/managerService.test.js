import test from "node:test";
import assert from "node:assert/strict";

import { createManagerService } from "../src/features/manager/managerService.js";

test("loads feedback using the status query contract", async () => {
  const calls = [];
  const service = createManagerService({
    async get(url, config) {
      calls.push({ url, config });
      return { data: { feedbacks: [{ _id: "pending-1" }] } };
    },
  });

  assert.deepEqual(await service.getFeedbackByStatus("pending"), [{ _id: "pending-1" }]);
  assert.deepEqual(calls, [{ url: "/manager/feedback", config: { params: { status: "pending" } } }]);
});

test("direct feedback lookup searches the three known status lists", async () => {
  const requestedStatuses = [];
  const service = createManagerService({
    async get(_url, config) {
      requestedStatuses.push(config.params.status);
      const feedbacks = config.params.status === "rejected" ? [{ _id: "target" }] : [];
      return { data: { feedbacks } };
    },
  });

  assert.deepEqual(await service.getFeedbackById("target"), { _id: "target" });
  assert.deepEqual(requestedStatuses, ["pending", "approved", "rejected"]);
});

test("manager decisions use the Flutter PATCH fields", async () => {
  const calls = [];
  const service = createManagerService({
    async patch(url, data) {
      calls.push({ url, data });
      return { data: { ok: true } };
    },
  });

  await service.updateFeedback("feedback-1", "approved", "Valid solution");
  assert.deepEqual(calls, [{
    url: "/manager/feedback/feedback-1",
    data: { managerStatus: "approved", managerComment: "Valid solution" },
  }]);
});

test("machine upload uses the exact multipart field names", async () => {
  const originalFormData = globalThis.FormData;
  const entries = [];
  class TestFormData {
    append(...values) { entries.push(values); }
  }
  globalThis.FormData = TestFormData;

  try {
    let request;
    const service = createManagerService({
      async post(url, data, config) {
        request = { url, data, config };
        return { data: { machine: { _id: "machine-1" } } };
      },
    });
    const file = { name: "manual.pdf" };

    await service.uploadMachine({ machineName: "Press", specifications: "200 Ton", file });

    assert.equal(request.url, "/machines");
    assert.deepEqual(request.config, { headers: { "Content-Type": "multipart/form-data" } });
    assert.ok(request.data instanceof TestFormData);
    assert.deepEqual(entries, [
      ["machineName", "Press"],
      ["specifications", "200 Ton"],
      ["files", file, "manual.pdf"],
    ]);
  } finally {
    globalThis.FormData = originalFormData;
  }
});
