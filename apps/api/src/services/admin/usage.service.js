const mongoose = require("mongoose");
const env = require("../../config/env");
const AiUsageLog = require("../../models/AiUsageLog");
const AdminSettings = require("../../models/AdminSettings");
const ApiError = require("../../utils/ApiError");
const logger = require("../../utils/logger");

async function assertUserWithinBudget(userId) {
  if (!userId) return;
  const reqLimit = env.aiDailyUserRequestLimit;
  const tokenLimit = env.aiDailyUserTokenLimit;
  if (reqLimit === 0 && tokenLimit === 0) return;

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  let agg;
  try {
    agg = await AiUsageLog.aggregate([
      {
        $match: {
          userId:
            typeof userId === "string" && mongoose.Types.ObjectId.isValid(userId)
              ? new mongoose.Types.ObjectId(userId)
              : userId,
          createdAt: { $gte: startOfDay },
        },
      },
      {
        $group: {
          _id: null,
          requests: { $sum: 1 },
          tokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
        },
      },
    ]);
  } catch (err) {
    logger.error("AI usage budget verification failed", {
      userId: String(userId),
      error: err?.message || "Aggregation error",
    });
    throw new ApiError(
      503,
      "Unable to verify AI usage budget. Please try again.",
      "BUDGET_CHECK_UNAVAILABLE"
    );
  }

  const used = agg[0] || { requests: 0, tokens: 0 };

  if (reqLimit > 0 && used.requests >= reqLimit) {
    throw new ApiError(
      429,
      "Daily AI request limit reached. Please try again tomorrow.",
      "AI_BUDGET_EXCEEDED"
    );
  }
  if (tokenLimit > 0 && used.tokens >= tokenLimit) {
    throw new ApiError(
      429,
      "Daily AI token budget reached. Please try again tomorrow.",
      "AI_BUDGET_EXCEEDED"
    );
  }
}

async function computeEstimatedCost(model, inputTokens, outputTokens) {
  if (
    typeof inputTokens !== "number" ||
    typeof outputTokens !== "number"
  ) {
    return null;
  }

  const settings = await AdminSettings.findOne({ key: "default" })
    .select("modelPricing")
    .lean()
    .catch(() => null);

  const pricing = settings?.modelPricing?.find((p) => p.model === model);
  if (!pricing) return null;

  const cost =
    (inputTokens / 1_000_000) * pricing.inputPer1M +
    (outputTokens / 1_000_000) * pricing.outputPer1M;
  return Number(cost.toFixed(6));
}

async function recordAiUsage({
  userId,
  conversationId = null,
  model,
  requestType,
  usage = null,
  status,
  toolRecords = [],
  ragUsed = false,
  ragChunksCount = 0,
}) {
  if (!userId || !model) return;

  try {
    const inputTokens =
      typeof usage?.inputTokens === "number" ? usage.inputTokens : null;
    const outputTokens =
      typeof usage?.outputTokens === "number" ? usage.outputTokens : null;
    const totalTokens =
      typeof usage?.totalTokens === "number"
        ? usage.totalTokens
        : inputTokens !== null && outputTokens !== null
          ? inputTokens + outputTokens
          : null;

    const estimatedCostUsd = await computeEstimatedCost(
      model,
      inputTokens,
      outputTokens
    );

    const toolNames = Array.from(
      new Set((toolRecords || []).map((t) => t.name).filter(Boolean))
    );
    const toolFailuresCount = (toolRecords || []).filter(
      (t) => t.status === "failed"
    ).length;

    await AiUsageLog.create({
      userId,
      conversationId,
      model,
      requestType,
      inputTokens,
      outputTokens,
      totalTokens,
      estimatedCostUsd,
      status,
      toolNames,
      toolFailuresCount,
      ragUsed,
      ragChunksCount,
    });
  } catch (err) {
    console.error("Failed to record AI usage:", err?.message || err);
  }
}

module.exports = {
  assertUserWithinBudget,
  recordAiUsage,
  computeEstimatedCost,
};
