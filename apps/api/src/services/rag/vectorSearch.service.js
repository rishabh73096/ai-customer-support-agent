const mongoose = require("mongoose");
const env = require("../../config/env");
const KnowledgeChunk = require("../../models/KnowledgeChunk");

/**
 * MongoDB Atlas Vector Search index definition for the `knowledgechunks` collection.
 * Includes `userId` filter for strict multi-tenant isolation.
 */
const VECTOR_INDEX_DEFINITION = {
  name: env.vectorIndexName,
  type: "vectorSearch",
  definition: {
    fields: [
      {
        type: "vector",
        path: "embedding",
        numDimensions: env.embeddingDimensions,
        similarity: "cosine",
      },
      {
        type: "filter",
        path: "userId",
      },
      {
        type: "filter",
        path: "documentId",
      },
    ],
  },
};

async function searchRelevantChunks({
  queryVector,
  userId,
  topK = env.ragTopK,
  threshold = env.ragSimilarityThreshold,
  documentId,
}) {
  if (!userId || !Array.isArray(queryVector) || queryVector.length === 0) {
    return [];
  }

  try {
    const ownerObjectId =
      typeof userId === "string" && mongoose.Types.ObjectId.isValid(userId)
        ? new mongoose.Types.ObjectId(userId)
        : userId;

    const filter = documentId
      ? { $and: [{ userId: ownerObjectId }, { documentId }] }
      : { userId: ownerObjectId };

    const vectorStage = {
      index: env.vectorIndexName,
      path: "embedding",
      queryVector,
      numCandidates: Math.max(topK * 10, 40),
      limit: topK,
      filter,
    };

    const results = await KnowledgeChunk.aggregate([
      { $vectorSearch: vectorStage },
      {
        $project: {
          userId: 1,
          documentId: 1,
          documentName: 1,
          chunkIndex: 1,
          pageNumber: 1,
          content: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ]);

    // Defense-in-depth: also verify tenant ownership in application layer
    return results.filter(
      (item) =>
        String(item.userId) === String(userId) &&
        typeof item.score === "number" &&
        item.score >= threshold
    );
  } catch (error) {
    console.warn(
      `Vector search skipped (${error?.codeName || error?.message || "unavailable"}).`
    );
    return [];
  }
}

module.exports = {
  VECTOR_INDEX_DEFINITION,
  searchRelevantChunks,
};
