const mongoose = require("mongoose");
const env = require("../../config/env");
const KnowledgeChunk = require("../../models/KnowledgeChunk");
const logger = require("../../utils/logger");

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

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

async function fallbackCosineSearch({
  queryVector,
  ownerObjectId,
  userId,
  documentId,
  topK,
  threshold,
  reason = "atlas_no_results",
}) {
  logger.warn("Using tenant-scoped cosine fallback search", {
    userId: String(userId),
    documentId: documentId || null,
    reason,
  });

  const query = { userId: ownerObjectId };
  if (documentId) {
    query.documentId = documentId;
  }

  const dbQuery = KnowledgeChunk.find(query)
    .select("userId documentId documentName chunkIndex pageNumber content embedding")
    .limit(200)
    .lean();

  const topResults = [];
  const considerItem = (item) => {
    if (!item || String(item.userId) !== String(userId)) return;
    if (!Array.isArray(item.embedding) || item.embedding.length !== queryVector.length) {
      return;
    }
    const score = cosineSimilarity(queryVector, item.embedding);
    if (score < threshold) return;

    topResults.push({
      userId: item.userId,
      documentId: item.documentId,
      documentName: item.documentName,
      chunkIndex: item.chunkIndex,
      pageNumber: item.pageNumber,
      content: item.content,
      score,
    });
    topResults.sort((a, b) => b.score - a.score);
    if (topResults.length > topK) {
      topResults.length = topK;
    }
  };

  if (typeof dbQuery.cursor === "function") {
    const cursor = dbQuery.cursor({ batchSize: 50 });
    for await (const item of cursor) {
      considerItem(item);
    }
  } else {
    const candidates = await dbQuery;
    for (const item of candidates) {
      considerItem(item);
    }
  }

  return topResults;
}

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

  if (env.embeddingDimensions && queryVector.length !== env.embeddingDimensions) {
    logger.warn("Query embedding dimensions mismatch configured VECTOR dimensions", {
      expected: env.embeddingDimensions,
      received: queryVector.length,
      indexName: env.vectorIndexName,
    });
    return [];
  }

  const ownerObjectId =
    typeof userId === "string" && mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;

  try {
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

    const filtered = results.filter(
      (item) =>
        String(item.userId) === String(userId) &&
        typeof item.score === "number" &&
        item.score >= threshold
    );

    if (filtered.length > 0) {
      return filtered;
    }

    return await fallbackCosineSearch({
      queryVector,
      ownerObjectId,
      userId,
      documentId,
      topK,
      threshold,
      reason: "atlas_empty_results",
    });
  } catch (error) {
    logger.warn("Atlas vector search failed; falling back to tenant-scoped cosine search", {
      indexName: env.vectorIndexName,
      codeName: error?.codeName || null,
      errorMessage: error?.message || "unavailable",
    });
    return await fallbackCosineSearch({
      queryVector,
      ownerObjectId,
      userId,
      documentId,
      topK,
      threshold,
      reason: error?.codeName || "atlas_query_error",
    });
  }
}

module.exports = {
  VECTOR_INDEX_DEFINITION,
  searchRelevantChunks,
};
