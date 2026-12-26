function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseNonNegativeInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function parseDurationToMs(expr, fallbackMs) {
  const raw = String(expr || "").trim();
  const match = /^(\d+)\s*(ms|s|m|h|d|w)?$/i.exec(raw);
  if (!match) return fallbackMs;
  const amount = Number.parseInt(match[1], 10);
  const unit = (match[2] || "s").toLowerCase();
  const multipliers = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
  };
  return amount * (multipliers[unit] || 1000);
}

function parseCorsOrigins(rawClientUrl, rawCorsOrigins) {
  const combined = [rawClientUrl, rawCorsOrigins]
    .filter(Boolean)
    .join(",")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return combined.length > 0
    ? Array.from(new Set(combined))
    : ["http://localhost:3000", "https://ai-support-rose.vercel.app"];
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parsePositiveInt(process.env.PORT, 8000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  corsOrigins: Array.from(
    new Set([
      ...parseCorsOrigins(process.env.CLIENT_URL, process.env.CORS_ORIGINS),
      "https://ai-support-rose.vercel.app",
    ])
  ),
  mongodbUri: process.env.MONGODB_URI || "",
  openaiApiKey: process.env.OPENAI_API_KEY || "",
  openaiBaseUrl: (process.env.OPENAI_BASE_URL || "").trim(),
  openaiModel: process.env.OPENAI_MODEL || "",
  maxContextMessages: parsePositiveInt(process.env.MAX_CONTEXT_MESSAGES, 20),
  openaiTimeoutMs: parsePositiveInt(process.env.OPENAI_TIMEOUT_MS, 30000),
  openaiMaxOutputTokens: parsePositiveInt(
    process.env.OPENAI_MAX_OUTPUT_TOKENS,
    1024
  ),
  openaiEmbeddingModel:
    (process.env.OPENAI_EMBEDDING_MODEL || "").trim() ||
    ((process.env.OPENAI_BASE_URL || "").includes("generativelanguage.googleapis.com")
      ? "gemini-embedding-001"
      : "text-embedding-3-small"),
  embeddingDimensions: parsePositiveInt(
    process.env.EMBEDDING_DIMENSIONS,
    (process.env.OPENAI_BASE_URL || "").includes("generativelanguage.googleapis.com")
      ? 3072
      : 1536
  ),
  ragChunkSize: parsePositiveInt(process.env.RAG_CHUNK_SIZE, 800),
  ragChunkOverlap: parsePositiveInt(process.env.RAG_CHUNK_OVERLAP, 150),
  ragTopK: parsePositiveInt(process.env.RAG_TOP_K, 4),
  ragSimilarityThreshold: (() => {
    const parsed = Number.parseFloat(process.env.RAG_SIMILARITY_THRESHOLD);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 1 ? parsed : 0.45;
  })(),
  vectorIndexName:
    (process.env.VECTOR_INDEX_NAME || "").trim() || "knowledge_vector_index",
  jwtAccessSecret: (process.env.JWT_ACCESS_SECRET || "").trim(),
  jwtRefreshSecret: (process.env.JWT_REFRESH_SECRET || "").trim(),
  jwtAccessExpiresIn:
    (process.env.JWT_ACCESS_EXPIRES_IN || "").trim() || "15m",
  jwtRefreshExpiresIn:
    (process.env.JWT_REFRESH_EXPIRES_IN || "").trim() || "7d",
  jwtRefreshTtlMs: parseDurationToMs(
    (process.env.JWT_REFRESH_EXPIRES_IN || "").trim() || "7d",
    7 * 24 * 60 * 60 * 1000
  ),
  passwordResetOtp:
    (process.env.PASSWORD_RESET_OTP || "").trim() ||
    ((process.env.NODE_ENV || "development") !== "production" ? "000" : ""),
  aiDailyUserRequestLimit: parseNonNegativeInt(
    process.env.AI_DAILY_USER_REQUEST_LIMIT,
    100
  ),
  aiDailyUserTokenLimit: parseNonNegativeInt(
    process.env.AI_DAILY_USER_TOKEN_LIMIT,
    100000
  ),
  storageProvider: (process.env.STORAGE_PROVIDER || "local").trim().toLowerCase(),
  s3Bucket: (process.env.S3_BUCKET || "").trim(),
  s3Region: (process.env.S3_REGION || "").trim() || "auto",
  s3Endpoint: (process.env.S3_ENDPOINT || "").trim(),
  s3AccessKeyId: (process.env.S3_ACCESS_KEY_ID || "").trim(),
  s3SecretAccessKey: (process.env.S3_SECRET_ACCESS_KEY || "").trim(),
  s3ForcePathStyle:
    String(process.env.S3_FORCE_PATH_STYLE || "").toLowerCase() === "true",
  s3Prefix: (process.env.S3_PREFIX || "knowledge/").trim(),
  upiId: (process.env.UPI_ID || "risho@upi").trim(),
  upiPayeeName: (process.env.UPI_PAYEE_NAME || "Risho Support SaaS").trim(),
  stripeSecretKey: (process.env.STRIPE_SECRET_KEY || "").trim(),
  stripeWebhookSecret: (process.env.STRIPE_WEBHOOK_SECRET || "").trim(),
  stripePriceStarter: (process.env.STRIPE_PRICE_STARTER || "").trim(),
  stripePricePro: (process.env.STRIPE_PRICE_PRO || "").trim(),
  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || "").trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || "").trim(),
  razorpayWebhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim(),
  razorpayPlanStarter: (process.env.RAZORPAY_PLAN_STARTER || "").trim(),
  razorpayPlanPro: (process.env.RAZORPAY_PLAN_PRO || "").trim(),
  logLevel: (process.env.LOG_LEVEL || "info").trim().toLowerCase(),
};

function validateStartupEnv({ strict = env.nodeEnv === "production" } = {}) {
  const missing = [];
  if (
    !env.mongodbUri ||
    (!env.mongodbUri.startsWith("mongodb://") &&
      !env.mongodbUri.startsWith("mongodb+srv://"))
  ) {
    missing.push("MONGODB_URI");
  }
  if (!env.openaiApiKey && !env.openaiBaseUrl) {
    missing.push("OPENAI_API_KEY");
  }
  if (!env.openaiModel) {
    missing.push("OPENAI_MODEL");
  }
  if (!env.jwtAccessSecret) {
    missing.push("JWT_ACCESS_SECRET");
  }
  if (!env.jwtRefreshSecret) {
    missing.push("JWT_REFRESH_SECRET");
  }
  if (env.storageProvider === "s3" || env.storageProvider === "r2") {
    if (!env.s3Bucket) missing.push("S3_BUCKET");
    if (!env.s3AccessKeyId) missing.push("S3_ACCESS_KEY_ID");
    if (!env.s3SecretAccessKey) missing.push("S3_SECRET_ACCESS_KEY");
  }

  if (missing.length > 0) {
    const message = `Missing or invalid environment variables: ${missing.join(", ")}`;
    if (strict) {
      throw new Error(message);
    }
    console.warn(`Startup configuration warning — ${message}`);
  }

  return missing;
}

module.exports = {
  ...env,
  validateStartupEnv,
  parseCorsOrigins,
};
