const env = require("../../config/env");
const { getOpenAIClient } = require("../../config/openai");
const ApiError = require("../../utils/ApiError");

function ensureModelConfigured() {
  if (!env.openaiModel) {
    throw new ApiError(
      500,
      "AI model is not configured (missing OPENAI_MODEL).",
      "AI_CONFIGURATION_ERROR"
    );
  }
  return env.openaiModel;
}

function normalizeOpenAIError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (error?.name === "AbortError") {
    return new ApiError(504, "AI request timed out or was cancelled.", "AI_TIMEOUT");
  }

  const status = error?.status;
  if (status === 401 || status === 403) {
    return new ApiError(502, "AI provider authentication failed.", "AI_AUTH_ERROR");
  }
  if (status === 429) {
    return new ApiError(
      503,
      "AI service is temporarily rate-limited. Please try again shortly.",
      "AI_RATE_LIMITED"
    );
  }
  if (status >= 400 && status < 500) {
    return new ApiError(502, "AI provider rejected the request.", "AI_BAD_REQUEST");
  }

  return new ApiError(
    502,
    "Failed to generate a response from the AI service.",
    "AI_UPSTREAM_ERROR"
  );
}

async function generateResponse({ instructions, input, signal }) {
  const client = getOpenAIClient();
  const model = ensureModelConfigured();

  try {
    const response = await client.responses.create(
      {
        model,
        instructions,
        input,
        max_output_tokens: env.openaiMaxOutputTokens,
      },
      signal ? { signal } : undefined
    );

    const text = response?.output_text?.trim();
    if (!text) {
      throw new ApiError(502, "AI service returned an empty response.", "AI_EMPTY_RESPONSE");
    }

    return text;
  } catch (error) {
    throw normalizeOpenAIError(error);
  }
}

async function createResponseStream({ instructions, input, signal }) {
  const client = getOpenAIClient();
  const model = ensureModelConfigured();

  try {
    return await client.responses.create(
      {
        model,
        instructions,
        input,
        max_output_tokens: env.openaiMaxOutputTokens,
        stream: true,
      },
      signal ? { signal } : undefined
    );
  } catch (error) {
    throw normalizeOpenAIError(error);
  }
}

module.exports = {
  generateResponse,
  createResponseStream,
  normalizeOpenAIError,
};
