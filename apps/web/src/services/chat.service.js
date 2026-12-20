import {
  API_BASE_URL,
  ApiClientError,
  authFetch,
  parseApiError,
} from "./apiClient";
import { normalizeMessage } from "./conversation.service";

function parseSseBlock(rawBlock) {
  const lines = rawBlock.split("\n");
  let eventName = "message";
  const dataLines = [];

  for (const line of lines) {
    if (!line || line.startsWith(":")) continue;
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) return null;

  const rawData = dataLines.join("\n");
  try {
    return { event: eventName, data: JSON.parse(rawData) };
  } catch {
    return { event: eventName, data: rawData };
  }
}

export async function sendChatMessage({ conversationId, message, documentId, signal }) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/chat/message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...(conversationId ? { conversationId } : {}),
        ...(documentId ? { documentId } : {}),
        message,
      }),
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiClientError(
      "Unable to reach the support server. Please try again.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, "Failed to send message.");
  }

  const json = await response.json();
  return {
    conversationId: json.data.conversationId,
    userMessage: normalizeMessage(json.data.userMessage),
    assistantMessage: normalizeMessage(json.data.assistantMessage),
  };
}

export async function streamChatMessage({
  conversationId,
  message,
  documentId,
  signal,
  onStart,
  onDelta,
  onDone,
}) {
  let response;
  try {
    response = await authFetch(`${API_BASE_URL}/chat/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        ...(conversationId ? { conversationId } : {}),
        ...(documentId ? { documentId } : {}),
        message,
      }),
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
    throw await parseApiError(response, "Failed to start AI response stream.");
  }

  if (!response.body) {
    throw new ApiClientError("Streaming is not supported by this browser.", {
      status: 500,
      code: "STREAM_UNSUPPORTED",
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let receivedDone = false;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      buffer = buffer.replace(/\r\n/g, "\n");

      let boundaryIndex = buffer.indexOf("\n\n");
      while (boundaryIndex !== -1) {
        const rawBlock = buffer.slice(0, boundaryIndex);
        buffer = buffer.slice(boundaryIndex + 2);

        const parsed = parseSseBlock(rawBlock);
        if (parsed) {
          if (parsed.event === "start") {
            onStart?.({
              conversationId: parsed.data.conversationId,
              userMessage: normalizeMessage(parsed.data.userMessage),
            });
          } else if (parsed.event === "delta") {
            if (typeof parsed.data?.text === "string") {
              onDelta?.(parsed.data.text);
            }
          } else if (parsed.event === "done") {
            receivedDone = true;
            onDone?.({
              conversationId: parsed.data.conversationId,
              userMessage: normalizeMessage(parsed.data.userMessage),
              assistantMessage: normalizeMessage(parsed.data.assistantMessage),
            });
          } else if (parsed.event === "error") {
            throw new ApiClientError(
              parsed.data?.message || "Failed to generate AI response.",
              {
                status: 502,
                code: parsed.data?.code || "STREAM_ERROR",
              }
            );
          }
        }

        boundaryIndex = buffer.indexOf("\n\n");
      }
    }

    // Flush any remaining decoder bytes and trailing block
    const remaining = decoder.decode();
    if (remaining) {
      buffer = (buffer + remaining).replace(/\r\n/g, "\n");
    }
    if (buffer.trim()) {
      const parsed = parseSseBlock(buffer.trim());
      if (parsed?.event === "done") {
        receivedDone = true;
        onDone?.({
          conversationId: parsed.data.conversationId,
          userMessage: normalizeMessage(parsed.data.userMessage),
          assistantMessage: normalizeMessage(parsed.data.assistantMessage),
        });
      } else if (parsed?.event === "error") {
        throw new ApiClientError(
          parsed.data?.message || "Failed to generate AI response.",
          { status: 502, code: parsed.data?.code || "STREAM_ERROR" }
        );
      }
    }

    if (!receivedDone && !signal?.aborted) {
      throw new ApiClientError(
        "The response stream was interrupted before completion.",
        { status: 502, code: "STREAM_INTERRUPTED" }
      );
    }
  } finally {
    reader.releaseLock();
  }
}
