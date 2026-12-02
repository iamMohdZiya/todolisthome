const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "API request failed");
  }
  return data;
}

export const tasksApi = {
  list: () => request("/tasks"),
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