import {
  API_BASE_URL,
  ApiClientError,
  authFetch,
  parseApiError,
} from "./apiClient";

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== "") {
      qs.set(key, String(val));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

async function requestAdmin(path, { method = "GET", body, signal } = {}) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/admin${path}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Admin request failed.");
  }

  const json = await response.json();
  return json.data;
}

export const adminService = {
  getDashboard: (params) => requestAdmin(`/dashboard${buildQuery(params)}`),
  listUsers: (params) => requestAdmin(`/users${buildQuery(params)}`),
  getUserDetails: (id) => requestAdmin(`/users/${id}`),
  updateUserStatus: (id, isActive) =>
    requestAdmin(`/users/${id}/status`, { method: "PATCH", body: { isActive } }),
  updateUserRole: (id, role) =>
    requestAdmin(`/users/${id}/role`, { method: "PATCH", body: { role } }),
  listConversations: (params) =>
    requestAdmin(`/conversations${buildQuery(params)}`),
  getConversationDetails: (id) => requestAdmin(`/conversations/${id}`),
  deleteConversation: (id) =>
    requestAdmin(`/conversations/${id}`, { method: "DELETE" }),
  deleteConversationMessage: (conversationId, messageId) =>
    requestAdmin(`/conversations/${conversationId}/messages/${messageId}`, {
      method: "DELETE",
    }),
  listTickets: (params) => requestAdmin(`/tickets${buildQuery(params)}`),
  getTicketDetails: (id) => requestAdmin(`/tickets/${id}`),
  updateTicket: (id, payload) =>
    requestAdmin(`/tickets/${id}`, { method: "PATCH", body: payload }),
  deleteTicket: (id) =>
    requestAdmin(`/tickets/${id}`, { method: "DELETE" }),
  listOrders: (params) => requestAdmin(`/orders${buildQuery(params)}`),
  importOrders: async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    let response;
    try {
      response = await authFetch(`${API_BASE_URL}/admin/orders/import`, {
        method: "POST",
        body: formData,
      });
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      throw new ApiClientError(
        "Cannot reach the support server. Make sure the API is running.",
        { status: 0, code: "NETWORK_ERROR" }
      );
    }
    if (!response.ok) {
      throw await parseApiError(response, "Failed to import orders.");
    }
    const json = await response.json();
    return json.data;
  },
  deleteOrder: (id) => requestAdmin(`/orders/${id}`, { method: "DELETE" }),
  addTicketNote: (id, content) =>
    requestAdmin(`/tickets/${id}/notes`, { method: "POST", body: { content } }),
  listKnowledge: (params) => requestAdmin(`/knowledge${buildQuery(params)}`),
  retryKnowledge: (id) =>
    requestAdmin(`/knowledge/${id}/retry`, { method: "POST" }),
  deleteKnowledge: (id) =>
    requestAdmin(`/knowledge/${id}`, { method: "DELETE" }),
  getAnalytics: (params) => requestAdmin(`/analytics${buildQuery(params)}`),
  listActivityLogs: (params) =>
    requestAdmin(`/activity-logs${buildQuery(params)}`),
  getSettings: () => requestAdmin("/settings"),
  updateSettings: (payload) =>
    requestAdmin("/settings", { method: "PATCH", body: payload }),
};
