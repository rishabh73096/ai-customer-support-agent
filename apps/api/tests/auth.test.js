const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const env = require("../src/config/env");
const dbConfig = require("../src/config/db");
const User = require("../src/models/User");
const RefreshToken = require("../src/models/RefreshToken");
const Conversation = require("../src/models/Conversation");
const Message = require("../src/models/Message");
const KnowledgeDocument = require("../src/models/KnowledgeDocument");
const KnowledgeChunk = require("../src/models/KnowledgeChunk");
const SupportTicket = require("../src/models/SupportTicket");
const { authenticate } = require("../src/middleware/auth.middleware");
const { createSupportTicket } = require("../src/modules/tools/handlers/ticket.handler");
const vectorSearchService = require("../src/services/rag/vectorSearch.service");

const USER_A = "6765000000000000000000aa";
const USER_B = "6765000000000000000000bb";

function loadFreshAuthService() {
  delete require.cache[require.resolve("../src/services/auth.service")];
  return require("../src/services/auth.service");
}

function loadFreshConversationService() {
  delete require.cache[require.resolve("../src/services/conversation.service")];
  return require("../src/services/conversation.service");
}

function loadFreshKnowledgeService() {
  delete require.cache[require.resolve("../src/services/rag/knowledge.service")];
  return require("../src/services/rag/knowledge.service");
}

test("1, 2, 3, 4, 15. Register, duplicate email rejection, login, invalid password, refresh rotation & logout", async () => {
  const prevAccess = env.jwtAccessSecret;
  const prevRefresh = env.jwtRefreshSecret;
  const origIsDb = dbConfig.isDatabaseConnected;
  const origUserFindOne = User.findOne;
  const origUserCreate = User.create;
  const origUserFindById = User.findById;
  const origRtCreate = RefreshToken.create;
  const origRtFindUpdate = RefreshToken.findOneAndUpdate;
  const origRtFindOne = RefreshToken.findOne;
  const origRtDeleteOne = RefreshToken.deleteOne;
  const origRtDeleteMany = RefreshToken.deleteMany;

  env.jwtAccessSecret = "test-access-secret-key";
  env.jwtRefreshSecret = "test-refresh-secret-key";
  dbConfig.isDatabaseConnected = () => true;

  const users = [];
  const refreshTokens = [];

  User.findOne = (query) => {
    const found = users.find((u) => u.email === query.email) || null;
    return {
      lean: async () => found,
      select: async () => found,
    };
  };
  User.create = async (doc) => {
    const created = {
      _id: users.length === 0 ? USER_A : USER_B,
      ...doc,
      createdAt: new Date(),
    };
    users.push(created);
    return created;
  };
  User.findById = async (id) => users.find((u) => u._id === id) || null;

  RefreshToken.create = async (doc) => {
    refreshTokens.push(doc);
    return doc;
  };
  RefreshToken.findOneAndUpdate = (query, update) => ({
    lean: async () => {
      const found = refreshTokens.find(
        (t) => t.tokenHash === query.tokenHash && t.usedAt === null
      );
      if (!found) return null;
      const snapshot = { ...found };
      if (update?.$set?.usedAt) found.usedAt = update.$set.usedAt;
      return snapshot;
    },
  });
  RefreshToken.findOne = (query) => {
    const found = refreshTokens.find((t) => t.tokenHash === query.tokenHash) || null;
    return {
      select: () => ({ lean: async () => found }),
      lean: async () => found,
    };
  };
  RefreshToken.deleteOne = async (query) => {
    const idx = refreshTokens.findIndex((t) => t.tokenHash === query.tokenHash);
    if (idx !== -1) refreshTokens.splice(idx, 1);
    return { deletedCount: idx !== -1 ? 1 : 0 };
  };
  RefreshToken.deleteMany = async (query) => {
    let deletedCount = 0;
    for (let i = refreshTokens.length - 1; i >= 0; i--) {
      if (refreshTokens[i].familyId === query.familyId) {
        refreshTokens.splice(i, 1);
        deletedCount++;
      }
    }
    return { deletedCount };
  };

  const authService = loadFreshAuthService();

  try {
    // 1. Register
    const reg = await authService.register({
      name: "Alice",
      email: "alice@example.com",
      password: "Password123!",
    });
    assert.equal(reg.user.email, "alice@example.com");
    assert.ok(reg.accessToken);
    assert.ok(reg.refreshToken);
    assert.equal(refreshTokens.length, 1);

    // 2. Duplicate email
    await assert.rejects(
      () =>
        authService.register({
          name: "Alice 2",
          email: "alice@example.com",
          password: "Password123!",
        }),
      (err) => err.statusCode === 409 && err.code === "EMAIL_ALREADY_EXISTS"
    );

    // 3. Login with correct credentials
    const loggedIn = await authService.login({
      email: "alice@example.com",
      password: "Password123!",
    });
    assert.equal(loggedIn.user.id, USER_A);
    assert.ok(loggedIn.accessToken);

    // 4. Login with incorrect credentials
    await assert.rejects(
      () =>
        authService.login({
          email: "alice@example.com",
          password: "WrongPassword",
        }),
      (err) => err.statusCode === 401 && err.code === "INVALID_CREDENTIALS"
    );

    // 15. Refresh rotation & logout invalidation
    const rotated = await authService.refreshSession(loggedIn.refreshToken);
    assert.ok(rotated.accessToken);
    assert.notEqual(rotated.refreshToken, loggedIn.refreshToken);

    // Reusing old rotated refresh token fails AND revokes the entire token family
    await assert.rejects(
      () => authService.refreshSession(loggedIn.refreshToken),
      (err) => err.statusCode === 401 && err.code === "REFRESH_TOKEN_REVOKED"
    );

    await assert.rejects(
      () => authService.refreshSession(rotated.refreshToken),
      (err) => err.statusCode === 401 && err.code === "REFRESH_TOKEN_REVOKED"
    );

    // Fresh login & logout invalidation
    const freshSession = await authService.login({
      email: "alice@example.com",
      password: "Password123!",
    });
    await authService.logout(freshSession.refreshToken);
    await assert.rejects(
      () => authService.refreshSession(freshSession.refreshToken),
      (err) => err.statusCode === 401 && err.code === "REFRESH_TOKEN_REVOKED"
    );
    await assert.rejects(
      () => authService.refreshSession(rotated.refreshToken),
      (err) => err.statusCode === 401
    );
  } finally {
    env.jwtAccessSecret = prevAccess;
    env.jwtRefreshSecret = prevRefresh;
    dbConfig.isDatabaseConnected = origIsDb;
    User.findOne = origUserFindOne;
    User.create = origUserCreate;
    User.findById = origUserFindById;
    RefreshToken.create = origRtCreate;
    RefreshToken.findOneAndUpdate = origRtFindUpdate;
    RefreshToken.findOne = origRtFindOne;
    RefreshToken.deleteOne = origRtDeleteOne;
    RefreshToken.deleteMany = origRtDeleteMany;
    delete require.cache[require.resolve("../src/services/auth.service")];
  }
});

test("5 & 6. Auth middleware rejects missing, invalid, and expired JWTs and attaches req.user on valid token", () => {
  const prevAccess = env.jwtAccessSecret;
  env.jwtAccessSecret = "test-access-secret-key";

  try {
    // Missing header
    let capturedErr = null;
    authenticate({ headers: {} }, {}, (err) => {
      capturedErr = err;
    });
    assert.equal(capturedErr.statusCode, 401);

    // Invalid token
    authenticate(
      { headers: { authorization: "Bearer invalid.jwt.token" } },
      {},
      (err) => {
        capturedErr = err;
      }
    );
    assert.equal(capturedErr.statusCode, 401);
    assert.equal(capturedErr.code, "INVALID_TOKEN");

    // Expired token
    const expired = jwt.sign(
      { sub: USER_A, email: "a@example.com", type: "access" },
      env.jwtAccessSecret,
      { expiresIn: -10 }
    );
    authenticate(
      { headers: { authorization: `Bearer ${expired}` } },
      {},
      (err) => {
        capturedErr = err;
      }
    );
    assert.equal(capturedErr.statusCode, 401);
    assert.equal(capturedErr.code, "TOKEN_EXPIRED");

    // Valid token
    const valid = jwt.sign(
      { sub: USER_A, email: "a@example.com", role: "user", type: "access" },
      env.jwtAccessSecret,
      { expiresIn: "15m" }
    );
    const req = { headers: { authorization: `Bearer ${valid}` } };
    let nextErr;
    authenticate(req, {}, (err) => {
      nextErr = err;
    });
    assert.equal(nextErr, undefined);
    assert.equal(req.user.id, USER_A);
  } finally {
    env.jwtAccessSecret = prevAccess;
  }
});

test("7 & 8. Conversation ownership and cross-user access rejection", async () => {
  const origIsDb = dbConfig.isDatabaseConnected;
  const origFind = Conversation.find;
  const origFindOne = Conversation.findOne;
  const origFindOneDelete = Conversation.findOneAndDelete;
  const origMsgFind = Message.find;

  dbConfig.isDatabaseConnected = () => true;

  const convs = [
    { _id: "6765000000000000000000c1", userId: USER_A, title: "User A Chat" },
    { _id: "6765000000000000000000c2", userId: USER_B, title: "User B Chat" },
  ];

  Conversation.find = (q) => ({
    sort: () => ({
      limit: () => ({
        lean: async () => convs.filter((c) => c.userId === q.userId),
      }),
    }),
  });
  Conversation.findOne = (q) => ({
    lean: async () =>
      convs.find((c) => c._id === q._id && c.userId === q.userId) || null,
  });
  Conversation.findOneAndDelete = (q) => ({
    lean: async () =>
      convs.find((c) => c._id === q._id && c.userId === q.userId) || null,
  });
  Message.find = () => ({
    sort: () => ({ lean: async () => [] }),
  });

  const conversationService = loadFreshConversationService();

  try {
    const listA = await conversationService.listConversations({ userId: USER_A });
    assert.equal(listA.length, 1);
    assert.equal(listA[0].title, "User A Chat");

    // User B cannot read User A's conversation
    await assert.rejects(
      () => conversationService.getConversationById("6765000000000000000000c1", USER_B),
      (err) => err.statusCode === 404
    );

    // User B cannot delete User A's conversation
    await assert.rejects(
      () => conversationService.deleteConversation("6765000000000000000000c1", USER_B),
      (err) => err.statusCode === 404
    );
  } finally {
    dbConfig.isDatabaseConnected = origIsDb;
    Conversation.find = origFind;
    Conversation.findOne = origFindOne;
    Conversation.findOneAndDelete = origFindOneDelete;
    Message.find = origMsgFind;
    delete require.cache[require.resolve("../src/services/conversation.service")];
  }
});

test("9 & 10. Knowledge document ownership and tenant-safe vector retrieval", async () => {
  const origIsDb = dbConfig.isDatabaseConnected;
  const origDocFind = KnowledgeDocument.find;
  const origDocFindOne = KnowledgeDocument.findOne;
  const origAggregate = KnowledgeChunk.aggregate;

  dbConfig.isDatabaseConnected = () => true;

  const docs = [
    { _id: "6765000000000000000000d1", userId: USER_A, name: "user-a-secret.pdf" },
    { _id: "6765000000000000000000d2", userId: USER_B, name: "user-b-secret.pdf" },
  ];

  KnowledgeDocument.find = (q) => ({
    select: () => ({
      sort: () => ({
        limit: () => ({
          lean: async () => docs.filter((d) => d.userId === q.userId),
        }),
      }),
    }),
  });
  KnowledgeDocument.findOne = (q) => ({
    select: () => ({
      lean: async () =>
        docs.find((d) => d._id === q._id && d.userId === q.userId) || null,
    }),
  });

  // Even if an aggregate mock returned another user's chunk, defense-in-depth rejects it
  let capturedFilter = null;
  KnowledgeChunk.aggregate = async (pipeline) => {
    capturedFilter = pipeline[0].$vectorSearch.filter;
    return [
      {
        userId: USER_A,
        documentId: "doc_a",
        documentName: "user-a-secret.pdf",
        chunkIndex: 0,
        content: "User A data",
        score: 0.91,
      },
      {
        userId: USER_B,
        documentId: "doc_b",
        documentName: "user-b-secret.pdf",
        chunkIndex: 0,
        content: "User B leaked data",
        score: 0.95,
      },
    ];
  };

  const prevDims = env.embeddingDimensions;
  env.embeddingDimensions = 2;
  const knowledgeService = loadFreshKnowledgeService();

  try {
    const docsA = await knowledgeService.listDocuments(USER_A);
    assert.equal(docsA.length, 1);
    assert.equal(docsA[0].name, "user-a-secret.pdf");

    await assert.rejects(
      () => knowledgeService.getDocumentById("6765000000000000000000d1", USER_B),
      (err) => err.statusCode === 404
    );

    const hitsA = await vectorSearchService.searchRelevantChunks({
      queryVector: [0.1, 0.2],
      userId: USER_A,
      threshold: 0.65,
    });
    assert.equal(String(capturedFilter.userId), USER_A);
    assert.equal(hitsA.length, 1);
    assert.equal(hitsA[0].documentName, "user-a-secret.pdf");
  } finally {
    env.embeddingDimensions = prevDims;
    dbConfig.isDatabaseConnected = origIsDb;
    KnowledgeDocument.find = origDocFind;
    KnowledgeDocument.findOne = origDocFindOne;
    KnowledgeChunk.aggregate = origAggregate;
    delete require.cache[require.resolve("../src/services/rag/knowledge.service")];
  }
});

test("11. SupportTicket enforces conversation ownership and userId", async () => {
  const origConvFindOne = Conversation.findOne;
  const origTicketFindOne = SupportTicket.findOne;
  const origTicketCreate = SupportTicket.create;

  Conversation.findOne = (q) => ({
    select: () => ({
      lean: async () =>
        q._id === "6765000000000000000000c1" && q.userId === USER_A
          ? { _id: q._id }
          : null,
    }),
  });
  SupportTicket.findOne = () => ({ lean: async () => null });
  SupportTicket.create = async (doc) => ({ ...doc, createdAt: new Date() });

  try {
    // User B cannot create a ticket against User A's conversation
    await assert.rejects(
      () =>
        createSupportTicket(
          {
            subject: "Cross-tenant attempt",
            description: "Trying to attach ticket to another user conversation.",
            priority: "high",
          },
          {
            userId: USER_B,
            conversationId: "6765000000000000000000c1",
            callId: "call_cross_1",
          }
        ),
      (err) => err.statusCode === 404
    );

    // User A succeeds on their own conversation
    const ticket = await createSupportTicket(
      {
        subject: "Valid ticket",
        description: "Legitimate support issue for User A.",
        priority: "medium",
      },
      {
        userId: USER_A,
        conversationId: "6765000000000000000000c1",
        callId: "call_valid_1",
      }
    );
    assert.ok(ticket.ticketId.startsWith("TKT-"));
  } finally {
    Conversation.findOne = origConvFindOne;
    SupportTicket.findOne = origTicketFindOne;
    SupportTicket.create = origTicketCreate;
  }
});
