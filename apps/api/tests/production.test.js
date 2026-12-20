const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const env = require("../src/config/env");
const logger = require("../src/utils/logger");
const { sanitizeRequest } = require("../src/middleware/sanitize");
const AiUsageLog = require("../src/models/AiUsageLog");
const usageService = require("../src/services/admin/usage.service");
const storageService = require("../src/services/storage/storage.service");

test("1. Strict production environment validation fails when required vars are missing", () => {
  const prevMongo = env.mongodbUri;
  // validateStartupEnv reads closure `env` object from env.js; test with fresh require in child env
  const { execFileSync } = require("child_process");
  let threw = false;
  try {
    execFileSync(
      process.execPath,
      [
        "-e",
        'const e = require("./apps/api/src/config/env"); e.validateStartupEnv({ strict: true });',
      ],
      {
        env: { PATH: process.env.PATH, NODE_ENV: "production" },
        stdio: "pipe",
      }
    );
  } catch (err) {
    threw = true;
    assert.ok(err.status !== 0);
  }
  assert.equal(threw, true);
  assert.equal(env.mongodbUri, prevMongo);
});

test("2. CORS multi-origin allow-list parser deduplicates origins", () => {
  const origins = env.parseCorsOrigins(
    "https://app.example.com",
    "https://app.example.com, https://admin.example.com "
  );
  assert.deepEqual(origins, [
    "https://app.example.com",
    "https://admin.example.com",
  ]);
});

test("3. NoSQL injection sanitizer strips $-operators and prototype keys", () => {
  const req = {
    body: {
      email: "user@example.com",
      $gt: "",
      nested: { $ne: null, safe: "ok" },
    },
    query: {
      $where: "1==1",
      page: "1",
    },
  };

  let nextCalled = false;
  sanitizeRequest(req, {}, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.body.$gt, undefined);
  assert.equal(req.body.nested.$ne, undefined);
  assert.equal(req.body.nested.safe, "ok");
  assert.equal(req.query.$where, undefined);
  assert.equal(req.query.page, "1");
});

test("4. Structured logger redacts sensitive fields", () => {
  const redacted = logger.redact({
    requestId: "req-1",
    password: "secret-password",
    authorization: "Bearer abc.def.ghi",
    nested: { apiKey: "sk-12345", user: "alice" },
  });

  assert.equal(redacted.requestId, "req-1");
  assert.equal(redacted.password, "[REDACTED]");
  assert.equal(redacted.authorization, "[REDACTED]");
  assert.equal(redacted.nested.apiKey, "[REDACTED]");
  assert.equal(redacted.nested.user, "alice");
});

test("5. Per-user daily AI budget enforcement blocks requests over limit", async () => {
  const origAgg = AiUsageLog.aggregate;
  const prevLimit = env.aiDailyUserRequestLimit;

  AiUsageLog.aggregate = async () => [{ requests: 100, tokens: 5000 }];

  try {
    await assert.rejects(
      () => usageService.assertUserWithinBudget("6765000000000000000000aa"),
      (err) => err.statusCode === 429 && err.code === "AI_BUDGET_EXCEEDED"
    );
  } finally {
    AiUsageLog.aggregate = origAgg;
    env.aiDailyUserRequestLimit = prevLimit;
  }
});

test("6. Storage service prevents path traversal and cleans up safely", async () => {
  const storedKey = await storageService.saveFile(
    "../../etc/passwd.txt",
    Buffer.from("safe content", "utf8")
  );
  assert.equal(storedKey, "passwd.txt");
  const content = await storageService.readFile(storedKey);
  assert.equal(content.toString("utf8"), "safe content");
  await storageService.deleteFile(storedKey);
});
