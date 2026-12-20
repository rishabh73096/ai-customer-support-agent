const test = require("node:test");
const assert = require("node:assert/strict");

const env = require("../src/config/env");
const dbConfig = require("../src/config/db");
const openaiConfig = require("../src/config/openai");
const AiUsageLog = require("../src/models/AiUsageLog");
const KnowledgeChunk = require("../src/models/KnowledgeChunk");
const Order = require("../src/models/Order");
const ActivityLog = require("../src/models/ActivityLog");
const { validateTrustedOrigin } = require("../src/middleware/validateOrigin");
const storageService = require("../src/services/storage/storage.service");

test("Phase 1: Streaming Chat Completions captures token usage & handles providers without stream_options", async () => {
  const origGetClient = openaiConfig.getOpenAIClient;
  const prevBaseUrl = env.openaiBaseUrl;
  const prevModel = env.openaiModel;

  env.openaiBaseUrl = "https://example-compat.local/v1";
  env.openaiModel = "compat-model";

  let callCount = 0;
  openaiConfig.getOpenAIClient = () => ({
    chat: {
      completions: {
        create: async (payload) => {
          callCount += 1;
          if (callCount === 1 && payload.stream_options) {
            // Simulate provider rejecting stream_options
            const err = new Error("Unknown parameter: stream_options");
            err.status = 400;
            throw err;
          }

          async function* mockStream() {
            yield { choices: [{ delta: { content: "Hello " } }] };
            yield { choices: [{ delta: { content: "world" } }] };
            yield {
              choices: [],
              usage: { prompt_tokens: 12, completion_tokens: 4, total_tokens: 16 },
            };
          }
          return mockStream();
        },
      },
    },
  });

  delete require.cache[require.resolve("../src/services/ai/openai.service")];
  const openaiService = require("../src/services/ai/openai.service");

  try {
    const stream = await openaiService.createResponseStream({
      instructions: "Be helpful",
      input: [{ role: "user", content: "Hi" }],
    });

    let text = "";
    let completedEvent = null;
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
      if (ev.type === "response.completed") completedEvent = ev;
    }

    assert.equal(callCount, 2);
    assert.equal(text, "Hello world");
    assert.deepEqual(completedEvent.usage, {
      inputTokens: 12,
      outputTokens: 4,
      totalTokens: 16,
    });
  } finally {
    openaiConfig.getOpenAIClient = origGetClient;
    env.openaiBaseUrl = prevBaseUrl;
    env.openaiModel = prevModel;
    delete require.cache[require.resolve("../src/services/ai/openai.service")];
  }
});

test("Phase 2: Usage budget enforcement handles missing data, over-budget, and DB aggregation failure safely", async () => {
  const origAggregate = AiUsageLog.aggregate;
  const prevReqLimit = env.aiDailyUserRequestLimit;
  const prevTokenLimit = env.aiDailyUserTokenLimit;

  env.aiDailyUserRequestLimit = 10;
  env.aiDailyUserTokenLimit = 500;

  delete require.cache[require.resolve("../src/services/admin/usage.service")];
  const usageService = require("../src/services/admin/usage.service");

  try {
    // Missing usage data (no records today) -> passes
    AiUsageLog.aggregate = async () => [];
    await usageService.assertUserWithinBudget("6765000000000000000000aa");

    // Within budget -> passes
    AiUsageLog.aggregate = async () => [{ requests: 5, tokens: 200 }];
    await usageService.assertUserWithinBudget("6765000000000000000000aa");

    // Exceeds token budget -> 429
    AiUsageLog.aggregate = async () => [{ requests: 2, tokens: 500 }];
    await assert.rejects(
      () => usageService.assertUserWithinBudget("6765000000000000000000aa"),
      (err) => err.statusCode === 429 && err.code === "AI_BUDGET_EXCEEDED"
    );

    // DB aggregation failure -> fails safely with 503 instead of bypassing budget
    AiUsageLog.aggregate = async () => {
      throw new Error("Mongo network error");
    };
    await assert.rejects(
      () => usageService.assertUserWithinBudget("6765000000000000000000aa"),
      (err) => err.statusCode === 503 && err.code === "BUDGET_CHECK_UNAVAILABLE"
    );
  } finally {
    AiUsageLog.aggregate = origAggregate;
    env.aiDailyUserRequestLimit = prevReqLimit;
    env.aiDailyUserTokenLimit = prevTokenLimit;
    delete require.cache[require.resolve("../src/services/admin/usage.service")];
  }
});

test("Phase 3: Vector search rejects dimension mismatch and scopes cosine fallback to owner", async () => {
  const origAggregate = KnowledgeChunk.aggregate;
  const origFind = KnowledgeChunk.find;
  const prevDims = env.embeddingDimensions;

  env.embeddingDimensions = 3;
  delete require.cache[require.resolve("../src/services/rag/vectorSearch.service")];
  const vectorSearchService = require("../src/services/rag/vectorSearch.service");

  try {
    // Dimension mismatch -> []
    const mismatch = await vectorSearchService.searchRelevantChunks({
      queryVector: [1, 0],
      userId: "6765000000000000000000aa",
    });
    assert.deepEqual(mismatch, []);

    // Atlas error -> tenant-scoped cosine fallback
    KnowledgeChunk.aggregate = async () => {
      const err = new Error("index missing");
      err.codeName = "IndexNotFound";
      throw err;
    };
    KnowledgeChunk.find = () => ({
      select: () => ({
        limit: () => ({
          lean: () => [
            {
              userId: "6765000000000000000000aa",
              documentId: "doc_a",
              documentName: "a.txt",
              chunkIndex: 0,
              pageNumber: null,
              content: "User A fact",
              embedding: [1, 0, 0],
            },
            {
              userId: "6765000000000000000000bb",
              documentId: "doc_b",
              documentName: "b.txt",
              chunkIndex: 0,
              pageNumber: null,
              content: "User B secret",
              embedding: [1, 0, 0],
            },
          ],
        }),
      }),
    });

    const hits = await vectorSearchService.searchRelevantChunks({
      queryVector: [1, 0, 0],
      userId: "6765000000000000000000aa",
      threshold: 0.5,
      topK: 3,
    });
    assert.equal(hits.length, 1);
    assert.equal(hits[0].documentId, "doc_a");
  } finally {
    KnowledgeChunk.aggregate = origAggregate;
    KnowledgeChunk.find = origFind;
    env.embeddingDimensions = prevDims;
    delete require.cache[require.resolve("../src/services/rag/vectorSearch.service")];
  }
});

test("Phase 5: CSRF validateTrustedOrigin allows trusted origins/non-browser clients and rejects untrusted origins", () => {
  const prevOrigins = env.corsOrigins;
  env.corsOrigins = ["http://localhost:3000"];

  try {
    // Trusted Origin
    let err1 = null;
    validateTrustedOrigin(
      { headers: { origin: "http://localhost:3000" } },
      {},
      (e) => { err1 = e; }
    );
    assert.equal(err1, undefined);

    // Untrusted Origin
    let err2 = null;
    validateTrustedOrigin(
      { headers: { origin: "https://evil.example.com" } },
      {},
      (e) => { err2 = e; }
    );
    assert.equal(err2?.statusCode, 403);
    assert.equal(err2?.code, "CSRF_ORIGIN_DENIED");

    // Untrusted Referer
    let err3 = null;
    validateTrustedOrigin(
      { headers: { referer: "https://evil.example.com/attack" } },
      {},
      (e) => { err3 = e; }
    );
    assert.equal(err3?.statusCode, 403);

    // Missing Origin and Referer (non-browser client)
    let err4 = null;
    validateTrustedOrigin({ headers: {} }, {}, (e) => { err4 = e; });
    assert.equal(err4, undefined);
  } finally {
    env.corsOrigins = prevOrigins;
  }
});

test("Phase 7: Storage adapter validates S3 config and sanitizes object keys", async () => {
  const prevProvider = env.storageProvider;
  const prevBucket = env.s3Bucket;
  const prevPrefix = env.s3Prefix;

  try {
    env.s3Prefix = "knowledge/";
    assert.equal(
      storageService.resolveSafeObjectKey("../../etc/passwd.txt"),
      "knowledge/passwd.txt"
    );

    env.storageProvider = "s3";
    env.s3Bucket = "";
    storageService.resetStorageClient();

    await assert.rejects(
      () => storageService.saveFile("doc.txt", Buffer.from("hi")),
      (err) => err.statusCode === 500 && err.code === "STORAGE_NOT_CONFIGURED"
    );
  } finally {
    env.storageProvider = prevProvider;
    env.s3Bucket = prevBucket;
    env.s3Prefix = prevPrefix;
    storageService.resetStorageClient();
  }
});

test("Phase 9: Order CSV import deduplicates both in-file and existing DB orderIds", async () => {
  const origIsDb = dbConfig.isDatabaseConnected;
  const origCount = Order.estimatedDocumentCount;
  const origFind = Order.find;
  const origInsertMany = Order.insertMany;
  const origLogCreate = ActivityLog.create;

  dbConfig.isDatabaseConnected = () => true;
  Order.estimatedDocumentCount = async () => 20;
  Order.find = () => ({
    select: () => ({
      lean: async () => [{ orderId: "ORD-4821" }],
    }),
  });
  let insertedDocs = [];
  Order.insertMany = async (docs) => {
    insertedDocs = docs;
    return docs;
  };
  ActivityLog.create = async (doc) => doc;

  const orderAdminService = require("../src/services/admin/orderAdmin.service");

  try {
    const csv = [
      "orderId,status,trackingNumber,estimatedDelivery,message",
      "ORD-4821,Delivered,TRK-1,2026-12-20,Duplicate of DB",
      "ORD-3001,In Transit,TRK-3001,2026-12-24,New order 1",
      "ord-3001,In Transit,TRK-3001,2026-12-24,Duplicate in file",
      "ORD-3002,Processing,,2026-12-26,New order 2",
    ].join("\n");

    const result = await orderAdminService.importOrdersFromSpreadsheet({
      actorId: "6765000000000000000000aa",
      buffer: Buffer.from(csv, "utf8"),
      originalName: "orders.csv",
    });

    assert.equal(result.totalRows, 4);
    assert.equal(result.insertedCount, 2);
    assert.equal(result.skippedDuplicatesCount, 2);
    assert.deepEqual(
      insertedDocs.map((d) => d.orderId),
      ["ORD-3001", "ORD-3002"]
    );
  } finally {
    dbConfig.isDatabaseConnected = origIsDb;
    Order.estimatedDocumentCount = origCount;
    Order.find = origFind;
    Order.insertMany = origInsertMany;
    ActivityLog.create = origLogCreate;
  }
});

test("Password reset with OTP 000 updates passwordHash and revokes refresh sessions", async () => {
  const User = require("../src/models/User");
  const RefreshToken = require("../src/models/RefreshToken");
  const prevAccess = env.jwtAccessSecret;
  const prevRefresh = env.jwtRefreshSecret;
  const prevOtp = env.passwordResetOtp;
  const origIsDb = dbConfig.isDatabaseConnected;
  const origUserFindOne = User.findOne;
  const origRtDeleteMany = RefreshToken.deleteMany;

  env.jwtAccessSecret = "test-access-secret";
  env.jwtRefreshSecret = "test-refresh-secret";
  env.passwordResetOtp = "000";
  dbConfig.isDatabaseConnected = () => true;

  let revokedUserId = null;
  const mockUser = {
    _id: "6765000000000000000000aa",
    email: "admin@risho.ai",
    isActive: true,
    passwordHash: "old_hash",
    resetOtpHash: null,
    resetOtpExpiresAt: null,
    save: async () => {},
  };

  User.findOne = () => {
    const queryObj = Object.assign(Promise.resolve(mockUser), {
      select: async () => mockUser,
    });
    return queryObj;
  };
  RefreshToken.deleteMany = async ({ userId }) => {
    revokedUserId = userId;
    return { deletedCount: 1 };
  };

  delete require.cache[require.resolve("../src/services/auth.service")];
  const authService = require("../src/services/auth.service");

  try {
    await authService.requestPasswordReset({ email: "admin@risho.ai" });
    assert.ok(mockUser.resetOtpHash);

    await assert.rejects(
      () =>
        authService.resetPassword({
          email: "admin@risho.ai",
          otp: "999",
          newPassword: "NewPassword123!",
        }),
      (err) => err.statusCode === 400 && err.code === "INVALID_RESET_OTP"
    );

    const res = await authService.resetPassword({
      email: "admin@risho.ai",
      otp: "000",
      newPassword: "NewPassword123!",
    });
    assert.match(res.message, /reset successfully/i);
    assert.notEqual(mockUser.passwordHash, "old_hash");
    assert.equal(mockUser.resetOtpHash, null);
    assert.equal(revokedUserId, mockUser._id);
  } finally {
    env.jwtAccessSecret = prevAccess;
    env.jwtRefreshSecret = prevRefresh;
    env.passwordResetOtp = prevOtp;
    dbConfig.isDatabaseConnected = origIsDb;
    User.findOne = origUserFindOne;
    RefreshToken.deleteMany = origRtDeleteMany;
    delete require.cache[require.resolve("../src/services/auth.service")];
  }
});
