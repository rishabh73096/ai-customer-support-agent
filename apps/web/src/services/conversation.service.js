import {
  API_BASE_URL,
  ApiClientError,
  authFetch,
  parseApiError,
} from "./apiClient";
import { formatMessageTimestamp } from "@/utils/storage";

export function normalizeMessage(msg) {
  return {
    id: msg._id || msg.id,
    conversationId: msg.conversationId,
    role: msg.role,
    senderName: msg.senderName || null,
    content: msg.content,
    status: msg.status || "completed",
    sources: Array.isArray(msg.sources) ? msg.sources : undefined,
    createdAt: msg.createdAt,
    timestamp: msg.createdAt
      ? formatMessageTimestamp(new Date(msg.createdAt))
      : msg.timestamp || formatMessageTimestamp(),
  };
}

export function normalizeConversation(conv) {
  return {
    id: conv._id || conv.id,
    title: conv.title || "New conversation",
    status: conv.status || "active",
    lastMessageAt: conv.lastMessageAt,
    createdAt: conv.createdAt,
    messages: Array.isArray(conv.messages)
      ? conv.messages.map(normalizeMessage)
      : undefined,
  };
}

export async function fetchConversations({ signal } = {}) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/conversations`, {
      method: "GET",
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running and try again.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Failed to load conversations.");
  }

  const json = await response.json();
  const list = Array.isArray(json?.data) ? json.data : [];
  return list.map(normalizeConversation);
}

export async function fetchConversationById(id, { signal } = {}) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/conversations/${id}`, {
      method: "GET",
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running and try again.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Failed to load conversation.");
  }

  const json = await response.json();
  return normalizeConversation(json.data);
}

export async function deleteConversationById(id, { signal } = {}) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/conversations/${id}`, {
      method: "DELETE",
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running and try again.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Failed to delete conversation.");
  }

  const json = await response.json();
  return json.data;
}

export async function requestConversationHandoff(id, reason = "") {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/conversations/${id}/handoff`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running and try again.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Failed to request human support.");
  }

  const json = await response.json();
  const data = json.data || {};
  return {
    ...data,
    conversation: data.conversation
      ? normalizeConversation(data.conversation)
      : null,
    noticeMessage: data.noticeMessage
      ? normalizeMessage(data.noticeMessage)
      : null,
  };
}
