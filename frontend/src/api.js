const BASE_URL = import.meta.env.VITE_API_URL || "https://todolisthome.vercel.app/api";

const ACCESS_TOKEN_KEY = "pq_access_token";
const REFRESH_TOKEN_KEY = "pq_refresh_token";

let unauthorizedHandler = null;
let refreshPromise = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getStoredTokens() {
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY) || "",
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY) || "",
  };
}

export function setStoredTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearStoredTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const { refreshToken } = getStoredTokens();
  if (!refreshToken) {
    throw new Error("Session expired");
  }

  refreshPromise = (async () => {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.accessToken) {
      clearStoredTokens();
      if (unauthorizedHandler) unauthorizedHandler();
      throw new Error(data.message || "Session expired");
    }
    setStoredTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });
    return data.accessToken;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

async function request(path, options = {}, retryOnAuth = true) {
  const { accessToken } = getStoredTokens();
  const isAuthPublicRoute =
    path === "/auth/login" ||
    path === "/auth/register" ||
    path === "/auth/refresh";

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (accessToken && !isAuthPublicRoute) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && retryOnAuth && !isAuthPublicRoute) {
    try {
      await refreshAccessToken();
      return request(path, options, false);
    } catch (err) {
      if (unauthorizedHandler) unauthorizedHandler();
      throw err;
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "API request failed");
  }
  return data;
}

export const authApi = {
  register: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request("/auth/me"),
  users: (q) =>
    request(q ? `/auth/users?q=${encodeURIComponent(q)}` : "/auth/users"),
  sessions: () => request("/auth/sessions"),
  revokeSession: (id) => request(`/auth/sessions/${id}`, { method: "DELETE" }),
  revokeOtherSessions: () => request("/auth/sessions", { method: "DELETE" }),
};

export const tasksApi = {
  list: (status, scope) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (scope) params.set("scope", scope);
    const qs = params.toString();
    return request(qs ? `/tasks?${qs}` : "/tasks");
  },
  create: (payload) =>
    request("/tasks", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  remove: (id) => request(`/tasks/${id}`, { method: "DELETE" }),
};

export const issuesApi = {
  list: () => request("/issues"),
  create: (payload) =>
    request("/issues", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/issues/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  promote: (id, durationMinutes = 45) =>
    request(`/issues/${id}/promote`, {
      method: "POST",
      body: JSON.stringify({ durationMinutes }),
    }),
  remove: (id) => request(`/issues/${id}`, { method: "DELETE" }),
};
