const mongoose = require("mongoose");

const knowledgeDocumentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    documentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ["pdf", "txt", "md"],
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    storagePath: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["processing", "ready", "failed"],
      default: "processing",
      index: true,
    },
    chunkCount: {
      type: Number,
      default: 0,
    },
    pageCount: {
      type: Number,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

knowledgeDocumentSchema.index({ createdAt: -1 });
knowledgeDocumentSchema.index({ userId: 1, createdAt: -1 });

module.exports =
  mongoose.models.KnowledgeDocument ||
  mongoose.model("KnowledgeDocument", knowledgeDocumentSchema);
