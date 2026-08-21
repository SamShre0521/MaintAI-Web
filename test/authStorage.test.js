import test from "node:test";
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";

import {
  clearStoredAuth,
  isTokenExpired,
  readStoredAuth,
  writeStoredAuth,
} from "../src/features/auth/authStorage.js";

const createStorage = (initialEntries = {}) => {
  const values = new Map(Object.entries(initialEntries));

  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
};

const createJwt = (payload) => {
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");

  return `${encode({ alg: "none" })}.${encode(payload)}.signature`;
};

test("reads a complete stored authentication session", () => {
  const storage = createStorage({
    token: "jwt-token",
    user: JSON.stringify({ name: "Manager", role: "manager" }),
  });

  assert.deepEqual(readStoredAuth(storage), {
    token: "jwt-token",
    user: { name: "Manager", role: "manager" },
  });
});

test("rejects incomplete or malformed stored authentication", () => {
  assert.deepEqual(readStoredAuth(createStorage({ token: "jwt-token" })), {
    token: null,
    user: null,
  });
  assert.deepEqual(
    readStoredAuth(createStorage({ token: "jwt-token", user: "invalid" })),
    { token: null, user: null },
  );
});

test("rejects an expired stored JWT", () => {
  const token = createJwt({ exp: 1_700_000_000 });
  const storage = createStorage({
    token,
    user: JSON.stringify({ name: "Engineer", role: "assistant" }),
  });

  assert.equal(isTokenExpired(token, 1_700_000_001_000), true);
  assert.deepEqual(readStoredAuth(storage), { token: null, user: null });
});

test("accepts an unexpired stored JWT", () => {
  const token = createJwt({ exp: 1_900_000_000 });

  assert.equal(isTokenExpired(token, 1_700_000_000_000), false);
});

test("writes and clears an authentication session", () => {
  const storage = createStorage();
  const auth = {
    token: "jwt-token",
    user: { name: "Engineer", role: "assistant" },
  };

  writeStoredAuth(auth, storage);
  assert.deepEqual(readStoredAuth(storage), auth);

  clearStoredAuth(storage);
  assert.deepEqual(readStoredAuth(storage), { token: null, user: null });
});
