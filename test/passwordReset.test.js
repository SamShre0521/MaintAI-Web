import assert from "node:assert/strict";
import { test } from "node:test";
import apiClient from "../src/api/apiClient.js";
import { requestPasswordReset, resetPassword } from "../src/features/auth/authService.js";

test("password reset uses the Flutter API payloads without attaching a saved session", async (context) => {
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => "stale-session" },
  });
  const requests = [];
  const originalAdapter = apiClient.defaults.adapter;
  context.after(() => {
    apiClient.defaults.adapter = originalAdapter;
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else delete globalThis.localStorage;
  });
  apiClient.defaults.adapter = async (config) => {
    requests.push({
      method: config.method,
      url: config.url,
      data: JSON.parse(config.data),
      authorization: config.headers.get("Authorization"),
    });
    return { status: 200, data: {}, config };
  };

  const token = "a".repeat(64);
  const newPassword = " password with spaces ";
  await requestPasswordReset(" Employee@Example.com ");
  await resetPassword(token, newPassword);

  assert.deepEqual(requests, [
    {
      method: "post",
      url: "/auth/forgot-password",
      data: { email: "employee@example.com" },
      authorization: undefined,
    },
    {
      method: "post",
      url: "/auth/reset-password",
      data: { token, newPassword },
      authorization: undefined,
    },
  ]);
});
