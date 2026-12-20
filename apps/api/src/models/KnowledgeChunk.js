const mongoose = require("mongoose");

const knowledgeChunkSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    documentRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "KnowledgeDocument",
      required: true,
      index: true,
    },
    documentId: {
      type: String,
      required: true,
      index: true,
    },
    documentName: {
      type: String,
      required: true,
      trim: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    pageNumber: {
      type: Number,
      default: null,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
    embeddingDimensions: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

knowledgeChunkSchema.index({ documentId: 1, chunkIndex: 1 }, { unique: true });

module.exports =
  mongoose.models.KnowledgeChunk ||
  mongoose.model("KnowledgeChunk", knowledgeChunkSchema);
