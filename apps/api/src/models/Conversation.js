const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      default: null,
      index: true,
    },
    widgetOwnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      default: null,
      index: true,
    },
    source: {
      type: String,
      enum: ["web", "widget"],
      default: "web",
      index: true,
    },
    visitorId: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: "New conversation",
      maxlength: 200,
    },
    status: {
      type: String,
      enum: ["active", "escalated", "agent_assigned", "closed"],
      default: "active",
      index: true,
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    handoffRequestedAt: {
      type: Date,
      default: null,
    },
    handoffReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ status: 1, lastMessageAt: -1 });
conversationSchema.index({ userId: 1, lastMessageAt: -1 });
conversationSchema.index({ visitorId: 1, lastMessageAt: -1 });

module.exports =
  mongoose.models.Conversation ||
  mongoose.model("Conversation", conversationSchema);
