import test from "node:test";
import assert from "node:assert/strict";

import { isFeedbackReadOnly, validateMachineUpload } from "../src/features/manager/managerValidation.js";

test("machine upload requires Flutter fields and accepted extensions", () => {
  assert.equal(validateMachineUpload({ machineName: "", specifications: "", file: null }), "Please enter machine name, specifications and file");
  assert.match(validateMachineUpload({ machineName: "Press", specifications: "200 Ton", file: { name: "manual.exe" } }), /supported file/);
  assert.equal(validateMachineUpload({ machineName: "Press", specifications: "200 Ton", file: { name: "MANUAL.PDF" } }), null);
});

test("approved and rejected feedback are read-only", () => {
  assert.equal(isFeedbackReadOnly("approved"), true);
  assert.equal(isFeedbackReadOnly("rejected"), true);
  assert.equal(isFeedbackReadOnly("pending"), false);
});
