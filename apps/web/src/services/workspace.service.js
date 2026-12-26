import {
  API_BASE_URL,
  ApiClientError,
  authFetch,
  parseApiError,
} from "./apiClient";

async function requestWorkspace(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/workspace${path}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Workspace request failed.");
  }

  const json = await response.json();
  return json.data;
}

export const workspaceService = {
  getOverview: () => requestWorkspace(""),
  updateWidget: (payload) =>
    requestWorkspace("/widget", { method: "PATCH", body: payload }),
  regenerateWidgetKey: () =>
    requestWorkspace("/widget/regenerate-key", { method: "POST" }),
  createQrRequest: (planId) =>
    requestWorkspace("/billing/qr-request", {
      method: "POST",
      body: { planId },
    }),
  submitQrUtr: (referenceId, utrNumber) =>
    requestWorkspace("/billing/qr-submit", {
      method: "POST",
      body: { referenceId, utrNumber },
    }),
  cancelQrPayment: (referenceId) =>
    requestWorkspace("/billing/qr-cancel", {
      method: "POST",
      body: { referenceId },
    }),
  downgradeToFree: () =>
    requestWorkspace("/billing/downgrade", { method: "POST" }),
  cancelSubscription: () =>
    requestWorkspace("/billing/cancel", { method: "POST" }),
  resumeSubscription: () =>
    requestWorkspace("/billing/resume", { method: "POST" }),
  inviteMember: (email, role = "support_agent") =>
    requestWorkspace("/members/invite", {
      method: "POST",
      body: { email, role },
    }),
  removeMember: (memberId) =>
    requestWorkspace(`/members/${memberId}`, { method: "DELETE" }),
  listWidgetConversations: (status = "") =>
    requestWorkspace(
      `/widget/conversations${status ? `?status=${encodeURIComponent(status)}` : ""}`
    ),
  getWidgetConversationDetails: (id) =>
    requestWorkspace(`/widget/conversations/${id}`),
  updateWidgetConversationHandoff: (id, action) =>
    requestWorkspace(`/widget/conversations/${id}/handoff`, {
      method: "PATCH",
      body: { action },
    }),
  sendWidgetAgentReply: (id, content) =>
    requestWorkspace(`/widget/conversations/${id}/reply`, {
      method: "POST",
      body: { content },
    }),
};
