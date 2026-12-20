const OpenAI = require("openai");
const env = require("./env");
const ApiError = require("../utils/ApiError");

let client = null;

/**
 * Returns the singleton OpenAI client initialized from environment config.
 * Supports optional OPENAI_BASE_URL for OpenAI-compatible providers (Groq, Gemini, OpenRouter, Ollama).
 */
function getOpenAIClient() {
  if (!env.openaiApiKey && !env.openaiBaseUrl) {
    throw new ApiError(
      500,
      "AI service is not configured (missing OPENAI_API_KEY).",
      "AI_CONFIGURATION_ERROR"
    );
  }

  if (!client) {
    client = new OpenAI({
      apiKey: env.openaiApiKey || "local-placeholder",
      ...(env.openaiBaseUrl ? { baseURL: env.openaiBaseUrl } : {}),
      timeout: env.openaiTimeoutMs,
      maxRetries: 1,
    });
  }

  return client;
}

module.exports = {
  getOpenAIClient,
};
