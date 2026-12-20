const mongoose = require("mongoose");

const aiUsageLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
      index: true,
    },
    model: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    requestType: {
      type: String,
      enum: ["chat", "stream", "embedding"],
      required: true,
      index: true,
    },
    inputTokens: {
      type: Number,
      default: null,
      min: 0,
    },
    outputTokens: {
      type: Number,
      default: null,
      min: 0,
    },
    totalTokens: {
      type: Number,
      default: null,
      min: 0,
    },
    estimatedCostUsd: {
      type: Number,
      default: null,
      min: 0,
    },
    status: {
      type: String,
      enum: ["completed", "failed"],
      required: true,
      index: true,
    },
    toolNames: {
      type: [String],
      default: [],
    },
    toolFailuresCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    ragUsed: {
      type: Boolean,
      default: false,
    },
    ragChunksCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

aiUsageLogSchema.index({ createdAt: -1 });
aiUsageLogSchema.index({ status: 1, createdAt: -1 });
aiUsageLogSchema.index({ userId: 1, createdAt: -1 });

module.exports =
  mongoose.models.AiUsageLog || mongoose.model("AiUsageLog", aiUsageLogSchema);
