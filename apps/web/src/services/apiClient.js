import { getAccessToken, refreshSession } from "./auth.service";

const rawBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://ai-customer-support-agent-08qk.onrender.com/api";

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export class ApiClientError extends Error {
  constructor(message, { status = 500, code = "API_ERROR" } = {}) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

export async function parseApiError(response, fallbackMessage) {
  try {
    const data = await response.json();
    const message =
      data?.error?.message || data?.message || fallbackMessage || "Request failed.";
    const code = data?.error?.code || "API_ERROR";
    return new ApiClientError(message, { status: response.status, code });
  } catch {
    return new ApiClientError(
      fallbackMessage || "Unable to reach the support server.",
      { status: response.status, code: "NETWORK_ERROR" }
    );
  }
}

export async function authFetch(url, options = {}) {
  const token = getAccessToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  if (response.status === 401) {
    const user = await refreshSession();
    if (user) {
      const nextToken = getAccessToken();
      if (nextToken) {
        headers.set("Authorization", `Bearer ${nextToken}`);
      }
      response = await fetch(url, {
        ...options,
        headers,
        credentials: "include",
      });
    }
  }

  return response;
}
