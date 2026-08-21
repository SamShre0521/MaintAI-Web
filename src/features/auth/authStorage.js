const TOKEN_KEY = "token";
const USER_KEY = "user";

const getBrowserStorage = () => {
  if (typeof window === "undefined") return null;

  return window.localStorage;
};

export const isTokenExpired = (token, now = Date.now()) => {
  const parts = token.split(".");

  // Preserve compatibility if the backend ever returns an opaque token.
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));

    return typeof payload.exp === "number" && payload.exp * 1000 <= now;
  } catch {
    return true;
  }
};

export const readStoredAuth = (storage = getBrowserStorage()) => {
  if (!storage) return { token: null, user: null };

  const token = storage.getItem(TOKEN_KEY);
  const storedUser = storage.getItem(USER_KEY);

  if (!token || !storedUser || isTokenExpired(token)) {
    return { token: null, user: null };
  }

  try {
    const user = JSON.parse(storedUser);

    if (!user || typeof user !== "object" || Array.isArray(user)) {
      return { token: null, user: null };
    }

    return { token, user };
  } catch {
    return { token: null, user: null };
  }
};

export const writeStoredAuth = (
  { token, user },
  storage = getBrowserStorage(),
) => {
  if (!storage) return;

  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearStoredAuth = (storage = getBrowserStorage()) => {
  if (!storage) return;

  storage.removeItem(TOKEN_KEY);
  storage.removeItem(USER_KEY);
};
