import test from "node:test";
import assert from "node:assert/strict";

import managerReducer, {
  managerListFailure,
  managerListStart,
  managerListSuccess,
  managerReviewStart,
  managerReviewSuccess,
} from "../src/features/manager/managerSlice.js";

test("manager list state is independent for each status", () => {
  let state = managerReducer(undefined, managerListStart("rejected"));
  assert.equal(state.listLoading.rejected, true);
  assert.equal(state.listLoading.pending, false);

  state = managerReducer(state, managerListSuccess({ status: "rejected", feedbacks: [{ _id: "1" }] }));
  assert.deepEqual(state.rejectedFeedbacks, [{ _id: "1" }]);
  assert.equal(state.listLoading.rejected, false);

  state = managerReducer(state, managerListFailure({ status: "approved", error: "Unavailable" }));
  assert.equal(state.listErrors.approved, "Unavailable");
  assert.deepEqual(state.rejectedFeedbacks, [{ _id: "1" }]);
});

test("review state handles direct-loaded feedback", () => {
  let state = managerReducer(undefined, managerReviewStart());
  assert.equal(state.reviewLoading, true);

  state = managerReducer(state, managerReviewSuccess({ _id: "feedback-1" }));
  assert.equal(state.reviewLoading, false);
  assert.deepEqual(state.currentFeedback, { _id: "feedback-1" });
});

test("logout clears manager records from the previous user", () => {
  let state = managerReducer(
    undefined,
    managerListSuccess({ status: "pending", feedbacks: [{ _id: "old-record" }] }),
  );
  state = managerReducer(state, { type: "auth/logout" });

  assert.deepEqual(state.pendingFeedbacks, []);
  assert.deepEqual(state.approvedFeedbacks, []);
  assert.deepEqual(state.rejectedFeedbacks, []);
  assert.equal(state.currentFeedback, null);
});
