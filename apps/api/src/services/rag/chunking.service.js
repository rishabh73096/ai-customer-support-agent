const env = require("../../config/env");

function splitPageIntoChunks(text, chunkSize, overlap) {
  const normalized = String(text || "").replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  if (normalized.length <= chunkSize) return [normalized];

  const safeOverlap = Math.min(overlap, Math.floor(chunkSize / 2));
  const chunks = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(start + chunkSize, normalized.length);

    // Prefer breaking at a natural space boundary if not at the end of text
    if (end < normalized.length) {
      const lastSpace = normalized.lastIndexOf(" ", end);
      if (lastSpace > start + Math.floor(chunkSize * 0.5)) {
        end = lastSpace;
      }
    }

    const slice = normalized.slice(start, end).trim();
    if (slice.length > 0) {
      chunks.push(slice);
    }

    if (end >= normalized.length) break;

    const nextStart = end - safeOverlap;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}

function chunkDocument({
  documentId,
  documentName,
  pages,
  chunkSize = env.ragChunkSize,
  overlap = env.ragChunkOverlap,
}) {
  const allChunks = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const pageChunks = splitPageIntoChunks(page.text, chunkSize, overlap);
    for (const content of pageChunks) {
      allChunks.push({
        documentId,
        documentName,
        chunkIndex: chunkIndex++,
        pageNumber: page.pageNumber ?? null,
        content,
      });
    }
  }

  return allChunks;
}

module.exports = {
  chunkDocument,
  splitPageIntoChunks,
};
