const env = require("../../config/env");
const { getOpenAIClient } = require("../../config/openai");
const { normalizeOpenAIError } = require("../ai/openai.service");
const usageService = require("../admin/usage.service");
const ApiError = require("../../utils/ApiError");

const MAX_BATCH_SIZE = 50;

async function generateEmbeddings(texts, { signal, userId } = {}) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const client = getOpenAIClient();
  const model = env.openaiEmbeddingModel;
  const allEmbeddings = [];
  let totalPromptTokens = 0;
  let hasUsage = false;

  try {
    for (let i = 0; i < texts.length; i += MAX_BATCH_SIZE) {
      const batch = texts.slice(i, i + MAX_BATCH_SIZE);
      const response = await client.embeddings.create(
        {
          model,
          input: batch,
          ...(env.embeddingDimensions && !env.openaiBaseUrl
            ? { dimensions: env.embeddingDimensions }
            : {}),
        },
        signal ? { signal } : undefined
      );

      if (typeof response?.usage?.prompt_tokens === "number") {
        totalPromptTokens += response.usage.prompt_tokens;
        hasUsage = true;
      }

      const vectors = (response?.data || [])
        .sort((a, b) => a.index - b.index)
        .map((item) => item.embedding);

      if (vectors.length !== batch.length) {
        throw new ApiError(
          502,
          "Embedding provider returned an incomplete batch.",
          "EMBEDDING_INCOMPLETE"
        );
      }

      allEmbeddings.push(...vectors);
    }

    if (userId) {
      await usageService.recordAiUsage({
        userId,
        model,
        requestType: "embedding",
        usage: hasUsage
          ? { inputTokens: totalPromptTokens, outputTokens: 0, totalTokens: totalPromptTokens }
          : null,
        status: "completed",
      });
    }

    return allEmbeddings;
  } catch (error) {
    if (userId) {
      await usageService.recordAiUsage({
        userId,
        model,
        requestType: "embedding",
        status: "failed",
      });
    }
    if (error?.status === 404 || error?.status === 400) {
      throw new ApiError(
        502,
        "Embedding model is not supported or misconfigured on the AI provider.",
        "EMBEDDING_PROVIDER_ERROR"
      );
    }
    throw normalizeOpenAIError(error);
  }
}

async function generateQueryEmbedding(text, { signal, userId } = {}) {
  const vectors = await generateEmbeddings([text], { signal, userId });
  return vectors[0];
}

module.exports = {
  generateEmbeddings,
  generateQueryEmbedding,
};
