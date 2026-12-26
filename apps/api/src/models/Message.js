const mongoose = require("mongoose");

const toolExecutionRecordSchema = new mongoose.Schema(
  {
    callId: { type: String, required: true },
    name: { type: String, required: true },
    status: { type: String, enum: ["completed", "failed"], required: true },
    summary: { type: String, maxlength: 500 },
  },
  { _id: false }
);

const sourceReferenceSchema = new mongoose.Schema(
  {
    documentId: { type: String, required: true },
    documentName: { type: String, required: true },
    chunkIndex: { type: Number, required: true },
    pageNumber: { type: Number, default: null },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      default: null,
      index: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant", "agent"],
      required: true,
    },
    senderName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },
    status: {
      type: String,
      enum: ["completed", "failed"],
      default: "completed",
      index: true,
    },
    toolCalls: {
      type: [toolExecutionRecordSchema],
      default: undefined,
    },
    sources: {
      type: [sourceReferenceSchema],
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });
messageSchema.index({ conversationId: 1, status: 1, createdAt: -1 });

module.exports =
  mongoose.models.Message || mongoose.model("Message", messageSchema);
