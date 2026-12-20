import {
  API_BASE_URL,
  ApiClientError,
  authFetch,
  parseApiError,
} from "./apiClient";

export async function fetchKnowledgeDocuments({ signal } = {}) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/knowledge/documents`, {
      method: "GET",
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
    throw await parseApiError(response, "Failed to load knowledge documents.");
  }

  const json = await response.json();
  return Array.isArray(json?.data) ? json.data : [];
}

export async function uploadKnowledgeDocument(file, { signal } = {}) {
  const formData = new FormData();
  formData.append("file", file);

  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/knowledge/documents`, {
      method: "POST",
      body: formData,
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiClientError(
      "Cannot reach the support server. Please try again.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Failed to upload document.");
  }

  const json = await response.json();
  return json.data;
}

export async function deleteKnowledgeDocument(id, { signal } = {}) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/knowledge/documents/${id}`, {
      method: "DELETE",
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiClientError(
      "Cannot reach the support server. Please try again.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Failed to delete document.");
  }

  const json = await response.json();
  return json.data;
}
