import { API_BASE_URL, ApiClientError, parseApiError } from "./apiClient";

let accessTokenMemory = null;
let refreshPromise = null;

export function getAccessToken() {
  return accessTokenMemory;
}

export function setAccessToken(token) {
  accessTokenMemory = token || null;
}

export async function registerUser({ name, email, password }) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name, email, password }),
    });
  } catch {
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Registration failed.");
  }

  const json = await response.json();
  setAccessToken(json.data.accessToken);
  return json.data.user;
}

export async function loginUser({ email, password }) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Invalid email or password.");
  }

  const json = await response.json();
  setAccessToken(json.data.accessToken);
  return json.data.user;
}

export async function refreshSession() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        setAccessToken(null);
        return null;
      }

      const json = await response.json();
      setAccessToken(json.data.accessToken);
      return json.data.user;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function logoutUser() {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // Ignore network error during logout
  } finally {
    setAccessToken(null);
  }
}

export async function requestPasswordReset({ email }) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
  } catch {
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Failed to request password reset.");
  }

  const json = await response.json();
  return json.data;
}

export async function resetPasswordWithOtp({ email, otp, newPassword }) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp, newPassword }),
    });
  } catch {
    throw new ApiClientError(
      "Cannot reach the support server. Make sure the API is running.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Failed to reset password.");
  }

  const json = await response.json();
  return json.data;
}
