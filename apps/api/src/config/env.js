function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parsePositiveInt(process.env.PORT, 8000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  mongodbUri: process.env.MONGODB_URI || "",
  openaiApiKey: process.env.OPENAI_API_KEY || "",
  openaiModel: process.env.OPENAI_MODEL || "",
  maxContextMessages: parsePositiveInt(process.env.MAX_CONTEXT_MESSAGES, 20),
  openaiTimeoutMs: parsePositiveInt(process.env.OPENAI_TIMEOUT_MS, 30000),
  openaiMaxOutputTokens: parsePositiveInt(
    process.env.OPENAI_MAX_OUTPUT_TOKENS,
    1024
  ),
};

function validateStartupEnv() {
  const missing = [];
  if (
    !env.mongodbUri ||
    (!env.mongodbUri.startsWith("mongodb://") &&
      !env.mongodbUri.startsWith("mongodb+srv://"))
  ) {
    missing.push("MONGODB_URI");
  }
  if (!env.openaiApiKey) {
    missing.push("OPENAI_API_KEY");
  }
  if (!env.openaiModel) {
    missing.push("OPENAI_MODEL");
  }

  if (missing.length > 0) {
    console.warn(
      `Startup configuration warning — missing or invalid env vars: ${missing.join(", ")}`
    );
  }
}

module.exports = {
  ...env,
  validateStartupEnv,
};
