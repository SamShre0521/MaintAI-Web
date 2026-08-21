import test from "node:test";
import assert from "node:assert/strict";

import {
  getDefaultAuthenticatedPath,
  isRoleAllowed,
  normalizeRole,
} from "../src/routes/routeAccess.js";

test("authenticated landing routes remain role aware", () => {
  assert.equal(getDefaultAuthenticatedPath({ role: "Manager" }), "/manager");
  assert.equal(getDefaultAuthenticatedPath({ role: "engineer" }), "/assistant");
  assert.equal(getDefaultAuthenticatedPath(null), "/assistant");
});

test("manager-only access is case insensitive and denies other roles", () => {
  assert.equal(isRoleAllowed("MANAGER", ["manager"]), true);
  assert.equal(isRoleAllowed("engineer", ["manager"]), false);
  assert.equal(isRoleAllowed("engineer"), true);
  assert.equal(normalizeRole(null), "");
});
