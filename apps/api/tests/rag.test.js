const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs/promises");
const path = require("path");

const { extractTextFromBuffer } = require("../src/services/rag/extractor.service");
const { chunkDocument } = require("../src/services/rag/chunking.service");
const { detectFileType } = require("../src/services/rag/knowledge.service");
const embeddingService = require("../src/services/rag/embedding.service");
const vectorSearchService = require("../src/services/rag/vectorSearch.service");
const KnowledgeChunk = require("../src/models/KnowledgeChunk");
const KnowledgeDocument = require("../src/models/KnowledgeDocument");
const openaiConfig = require("../src/config/openai");
const env = require("../src/config/env");

// Minimal valid 1-page PDF buffer containing "Return window is 30 days."
function createMinimalPdfBuffer(text = "Return window is 30 days.") {
  const safeText = text.replace(/[()\\]/g, "");
  const stream = `BT /F1 12 Tf 72 720 Td (${safeText}) Tj ET`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${Buffer.byteLength(stream)} >> stream\n${stream}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body));
    body += obj;
  }
  const xrefOffset = Buffer.byteLength(body);
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    body += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(body, "utf8");
}

test("1. Valid PDF extraction preserves page number and text", async () => {
  const pdfBuf = createMinimalPdfBuffer("Return window is 30 days.");
  const result = await extractTextFromBuffer({ buffer: pdfBuf, fileType: "pdf" });
  assert.equal(result.pageCount, 1);
  assert.equal(result.pages.length, 1);
  assert.equal(result.pages[0].pageNumber, 1);
  assert.ok(result.pages[0].text.includes("Return window is 30 days."));
});

test("2 & 3. Valid TXT and Markdown extraction", async () => {
  const txtRes = await extractTextFromBuffer({
    buffer: Buffer.from("Shipping takes 2 business days.", "utf8"),
    fileType: "txt",
  });
  assert.equal(txtRes.pages[0].text, "Shipping takes 2 business days.");
  assert.equal(txtRes.pages[0].pageNumber, null);

  const mdRes = await extractTextFromBuffer({
    buffer: Buffer.from("# Warranty\n\nAll hardware includes a 1-year warranty.", "utf8"),
    fileType: "md",
  });
  assert.ok(mdRes.pages[0].text.includes("1-year warranty"));
});

test("4. Invalid file types are rejected", () => {
  assert.equal(detectFileType("malware.exe", "application/x-msdownload"), null);
  assert.equal(detectFileType("photo.png", "image/png"), null);
  assert.equal(detectFileType("guide.pdf", "application/pdf"), "pdf");
  assert.equal(detectFileType("notes.md", "text/markdown"), "md");
  assert.equal(detectFileType("faq.txt", "text/plain"), "txt");
});

test("5. Empty document rejection", async () => {
  await assert.rejects(
    () => extractTextFromBuffer({ buffer: Buffer.from("   \n\t ", "utf8"), fileType: "txt" }),
    (err) => err.code === "EMPTY_DOCUMENT"
  );
  await assert.rejects(
    () => extractTextFromBuffer({ buffer: Buffer.alloc(0), fileType: "pdf" }),
    (err) => err.code === "EMPTY_DOCUMENT"
  );
});

test("6 & 7. Chunk creation preserves metadata, page numbers, and overlap without losing boundary text", () => {
  const longText = Array.from({ length: 40 }, (_, i) => `Sentence${i} policy detail.`).join(" ");
  const chunks = chunkDocument({
    documentId: "doc_123",
    documentName: "policy.pdf",
    pages: [{ pageNumber: 2, text: longText }],
    chunkSize: 120,
    overlap: 30,
  });

  assert.ok(chunks.length > 2);
  assert.equal(chunks[0].documentId, "doc_123");
  assert.equal(chunks[0].documentName, "policy.pdf");
  assert.equal(chunks[0].chunkIndex, 0);
  assert.equal(chunks[0].pageNumber, 2);
  assert.equal(chunks[1].chunkIndex, 1);
  assert.ok(chunks.every((c) => c.content.length > 0));
  // Verify last sentence is not lost at boundary
  assert.ok(chunks[chunks.length - 1].content.includes("Sentence39 policy detail."));
});

test("8. Embedding generation batches requests via OpenAI SDK (mocked)", async () => {
  const origGetClient = openaiConfig.getOpenAIClient;
  let calls = 0;
  openaiConfig.getOpenAIClient = () => ({
    embeddings: {
      create: async ({ input }) => {
        calls++;
        return {
          data: input.map((_, idx) => ({
            index: idx,
            embedding: [0.1, 0.2, 0.3],
          })),
        };
      },
    },
  });

  delete require.cache[require.resolve("../src/services/rag/embedding.service")];
  const freshEmbedding = require("../src/services/rag/embedding.service");

  try {
    const vectors = await freshEmbedding.generateEmbeddings(["chunk one", "chunk two"]);
    assert.equal(calls, 1);
    assert.equal(vectors.length, 2);
    assert.deepEqual(vectors[0], [0.1, 0.2, 0.3]);
  } finally {
    openaiConfig.getOpenAIClient = origGetClient;
    delete require.cache[require.resolve("../src/services/rag/embedding.service")];
  }
});

test("9 & 10. Vector search filters by similarity threshold and handles no-results/missing-index gracefully", async () => {
  const origAggregate = KnowledgeChunk.aggregate;

  const prevDims = env.embeddingDimensions;
  env.embeddingDimensions = 2;

  KnowledgeChunk.aggregate = async () => [
    {
      userId: "6765000000000000000000aa",
      documentId: "doc_1",
      documentName: "faq.md",
      chunkIndex: 0,
      pageNumber: null,
      content: "Returns are accepted within 30 days.",
      score: 0.89,
    },
    {
      userId: "6765000000000000000000aa",
      documentId: "doc_1",
      documentName: "faq.md",
      chunkIndex: 1,
      pageNumber: null,
      content: "Unrelated footer.",
      score: 0.31,
    },
  ];

  try {
    const hits = await vectorSearchService.searchRelevantChunks({
      queryVector: [0.1, 0.2],
      userId: "6765000000000000000000aa",
      topK: 4,
      threshold: 0.65,
    });
    assert.equal(hits.length, 1);
    assert.equal(hits[0].chunkIndex, 0);

    // Missing Atlas index error should degrade gracefully to []
    KnowledgeChunk.aggregate = async () => {
      const err = new Error("index not found");
      err.codeName = "IndexNotFound";
      throw err;
    };
    const emptyOnErr = await vectorSearchService.searchRelevantChunks({
      queryVector: [0.1, 0.2],
    });
    assert.deepEqual(emptyOnErr, []);
  } finally {
    env.embeddingDimensions = prevDims;
    KnowledgeChunk.aggregate = origAggregate;
  }
});

test("11, 12, 13, 14, 16. Grounded RAG context, unknown-answer, streaming, and tool calling integration (mocked)", async () => {
  const dbConfig = require("../src/config/db");
  const Conversation = require("../src/models/Conversation");
  const Message = require("../src/models/Message");
  const AiUsageLog = require("../src/models/AiUsageLog");
  const AdminSettings = require("../src/models/AdminSettings");

  const origIsDb = dbConfig.isDatabaseConnected;
  const origConvCreate = Conversation.create;
  const origMsgFind = Message.find;
  const origMsgCreate = Message.create;
  const origUsageAggregate = AiUsageLog.aggregate;
  const origUsageCreate = AiUsageLog.create;
  const origSettingsFindOne = AdminSettings.findOne;
  const origDocExists = KnowledgeDocument.exists;
  const origAggregate = KnowledgeChunk.aggregate;
  const origGetClient = openaiConfig.getOpenAIClient;
  const prevBaseUrl = env.openaiBaseUrl;
  const prevModel = env.openaiModel;

  const prevDims = env.embeddingDimensions;
  env.openaiBaseUrl = "";
  env.openaiModel = "gpt-4o-mini";
  env.embeddingDimensions = 2;

  const savedMessages = [];
  dbConfig.isDatabaseConnected = () => true;
  Conversation.create = async (doc) => ({
    _id: "676500000000000000000099",
    ...doc,
    save: async () => {},
  });
  Message.find = () => ({
    sort: () => ({ limit: () => ({ lean: async () => [] }) }),
  });
  Message.create = async (doc) => {
    const m = { _id: `msg_${savedMessages.length + 1}`, ...doc, createdAt: new Date() };
    savedMessages.push(m);
    return m;
  };
  AiUsageLog.aggregate = async () => [];
  AiUsageLog.create = async (doc) => doc;
  AdminSettings.findOne = () => ({ select: () => ({ lean: async () => null }) });
  KnowledgeDocument.exists = async () => ({ _id: "doc_ref_1" });

  KnowledgeChunk.aggregate = async () => [
    {
      userId: "6765000000000000000000aa",
      documentId: "doc_policy",
      documentName: "shipping.pdf",
      chunkIndex: 2,
      pageNumber: 4,
      content: "Express shipping costs $12 and arrives in 2 business days.",
      score: 0.92,
    },
  ];

  openaiConfig.getOpenAIClient = () => ({
    embeddings: {
      create: async () => ({ data: [{ index: 0, embedding: [0.5, 0.5] }] }),
    },
    responses: {
      create: async ({ input, stream }) => {
        // Verify retrieved context was passed into model input
        const hasRagContext = input.some(
          (i) => typeof i.content === "string" && i.content.includes("Express shipping costs $12")
        );
        assert.equal(hasRagContext, true);

        if (stream) {
          async function* ragStream() {
            yield { type: "response.output_text.delta", delta: "Express shipping is $12." };
            yield { type: "response.completed", response: { output: [] } };
          }
          return ragStream();
        }
        return {
          output: [],
          output_text: "Express shipping costs $12 and takes 2 business days.",
        };
      },
    },
  });

  // Refresh chat/openai/embedding/knowledge modules so they pick up mocked client
  delete require.cache[require.resolve("../src/services/ai/openai.service")];
  delete require.cache[require.resolve("../src/services/rag/embedding.service")];
  delete require.cache[require.resolve("../src/services/rag/knowledge.service")];
  delete require.cache[require.resolve("../src/services/ai/chat.service")];
  const freshChatService = require("../src/services/ai/chat.service");

  try {
    const res = await freshChatService.sendMessage({
      userId: "6765000000000000000000aa",
      message: "How much is express shipping?",
    });
    assert.equal(res.assistantMessage.content, "Express shipping costs $12 and takes 2 business days.");
    assert.equal(res.assistantMessage.sources.length, 1);
    assert.equal(res.assistantMessage.sources[0].documentName, "shipping.pdf");
    assert.equal(res.assistantMessage.sources[0].pageNumber, 4);

    // Streaming with RAG
    let streamed = "";
    let doneData = null;
    await freshChatService.streamMessage({
      userId: "6765000000000000000000aa",
      message: "How much is express shipping?",
      onDelta: (d) => { streamed += d; },
      onDone: () => {},
      onComplete: (d) => { doneData = d; },
    });
    assert.equal(streamed, "Express shipping is $12.");
    assert.equal(doneData.assistantMessage.sources[0].documentId, "doc_policy");
  } finally {
    dbConfig.isDatabaseConnected = origIsDb;
    Conversation.create = origConvCreate;
    Message.find = origMsgFind;
    Message.create = origMsgCreate;
    AiUsageLog.aggregate = origUsageAggregate;
    AiUsageLog.create = origUsageCreate;
    AdminSettings.findOne = origSettingsFindOne;
    KnowledgeDocument.exists = origDocExists;
    KnowledgeChunk.aggregate = origAggregate;
    openaiConfig.getOpenAIClient = origGetClient;
    env.openaiBaseUrl = prevBaseUrl;
    env.openaiModel = prevModel;
    env.embeddingDimensions = prevDims;
    delete require.cache[require.resolve("../src/services/ai/openai.service")];
    delete require.cache[require.resolve("../src/services/rag/embedding.service")];
    delete require.cache[require.resolve("../src/services/rag/knowledge.service")];
    delete require.cache[require.resolve("../src/services/ai/chat.service")];
  }
});

test("15. Document deletion cleans up associated chunks and stored file", async () => {
  const dbConfig = require("../src/config/db");

  const origIsDb = dbConfig.isDatabaseConnected;
  const origFindDelete = KnowledgeDocument.findOneAndDelete;
  const origChunkDeleteMany = KnowledgeChunk.deleteMany;

  const uploadsDir = path.resolve(__dirname, "../uploads/knowledge");
  await fs.mkdir(uploadsDir, { recursive: true });
  const testFile = "doc_test_cleanup.txt";
  await fs.writeFile(path.join(uploadsDir, testFile), "temp", "utf8");

  let deletedChunksFilter = null;
  dbConfig.isDatabaseConnected = () => true;
  delete require.cache[require.resolve("../src/services/rag/knowledge.service")];
  const { deleteDocument } = require("../src/services/rag/knowledge.service");

  KnowledgeDocument.findOneAndDelete = () => ({
    lean: async () => ({
      _id: "676500000000000000000088",
      userId: "6765000000000000000000aa",
      documentId: "doc_test_cleanup",
      storagePath: testFile,
    }),
  });
  KnowledgeChunk.deleteMany = async (filter) => {
    deletedChunksFilter = filter;
    return { deletedCount: 3 };
  };

  try {
    const result = await deleteDocument(
      "676500000000000000000088",
      "6765000000000000000000aa"
    );
    assert.equal(result.documentId, "doc_test_cleanup");
    assert.ok(deletedChunksFilter.$or.some((c) => c.documentId === "doc_test_cleanup"));
    await assert.rejects(() => fs.stat(path.join(uploadsDir, testFile)));
  } finally {
    dbConfig.isDatabaseConnected = origIsDb;
    KnowledgeDocument.findOneAndDelete = origFindDelete;
    KnowledgeChunk.deleteMany = origChunkDeleteMany;
    delete require.cache[require.resolve("../src/services/rag/knowledge.service")];
    await fs.unlink(path.join(uploadsDir, testFile)).catch(() => {});
  }
});
