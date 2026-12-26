const mongoose = require("mongoose");
const env = require("../../config/env");
const { getPlanConfig } = require("../../config/plans");
const AiUsageLog = require("../../models/AiUsageLog");
const AdminSettings = require("../../models/AdminSettings");
const Workspace = require("../../models/Workspace");
const ApiError = require("../../utils/ApiError");
const logger = require("../../utils/logger");

async function assertUserWithinBudget(userId) {
  if (!userId) return;

  const objectUserId =
    typeof userId === "string" && mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;

  const workspace = await Workspace.findOne({
    $or: [
      { ownerId: objectUserId },
      { members: { $elemMatch: { userId: objectUserId, status: "active" } } },
    ],
  })
    .select("ownerId plan subscriptionStatus currentPeriodStart")
    .lean()
    .catch(() => null);

  const billingOwnerId = workspace?.ownerId || objectUserId;
  const planConfig = getPlanConfig(workspace?.plan || "free");
  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);
  const periodStart =
    workspace?.currentPeriodStart && workspace.currentPeriodStart > startOfMonth
      ? workspace.currentPeriodStart
      : startOfMonth;

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  let monthlyAgg;
  let dailyAgg;
  try {
    [monthlyAgg, dailyAgg] = await Promise.all([
      AiUsageLog.aggregate([
        {
          $match: {
            userId: billingOwnerId,
            createdAt: { $gte: periodStart },
          },
        },
        {
          $group: {
            _id: null,
            requests: { $sum: 1 },
            tokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
          },
        },
      ]),
      env.aiDailyUserRequestLimit > 0 || env.aiDailyUserTokenLimit > 0
        ? AiUsageLog.aggregate([
            {
              $match: {
                userId: objectUserId,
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
          ])
        : Promise.resolve([{ requests: 0, tokens: 0 }]),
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

  const usedMonth = monthlyAgg[0] || { requests: 0, tokens: 0 };
  if (usedMonth.requests >= planConfig.limits.maxMonthlyMessages) {
    throw new ApiError(
      429,
      `Monthly AI message limit (${planConfig.limits.maxMonthlyMessages}) reached on the ${planConfig.name} plan. Upgrade your plan in Settings to continue.`,
      "PLAN_LIMIT_EXCEEDED"
    );
  }
  if (usedMonth.tokens >= planConfig.limits.maxMonthlyTokens) {
    throw new ApiError(
      429,
      `Monthly AI token limit (${planConfig.limits.maxMonthlyTokens.toLocaleString()}) reached on the ${planConfig.name} plan. Upgrade your plan in Settings to continue.`,
      "PLAN_LIMIT_EXCEEDED"
    );
  }

  const reqLimit = env.aiDailyUserRequestLimit;
  const tokenLimit = env.aiDailyUserTokenLimit;
  const usedDay = dailyAgg[0] || { requests: 0, tokens: 0 };

  if (reqLimit > 0 && usedDay.requests >= reqLimit) {
    throw new ApiError(
      429,
      "Daily AI request limit reached. Please try again tomorrow.",
      "AI_BUDGET_EXCEEDED"
    );
  }
  if (tokenLimit > 0 && usedDay.tokens >= tokenLimit) {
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
