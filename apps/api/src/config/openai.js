const OpenAI = require("openai");
const env = require("./env");
const ApiError = require("../utils/ApiError");

let client = null;

/**
 * Returns the singleton OpenAI client initialized from environment config.
 */
function getOpenAIClient() {
  if (!env.openaiApiKey) {
    throw new ApiError(
      500,
      "AI service is not configured (missing OPENAI_API_KEY).",
      "AI_CONFIGURATION_ERROR"
    );
  }

  if (!client) {
    client = new OpenAI({
      apiKey: env.openaiApiKey,
      timeout: env.openaiTimeoutMs,
      maxRetries: 1,
    });
  }

  return client;
}

module.exports = {
  getOpenAIClient,
};
