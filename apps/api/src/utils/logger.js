const LOG_LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "accesstoken",
  "refreshtoken",
  "authorization",
  "apikey",
  "openai_api_key",
  "secret",
  "jwt_access_secret",
  "jwt_refresh_secret",
  "mongodb_uri",
]);

function getConfiguredLevel() {
  const raw = (process.env.LOG_LEVEL || "info").toLowerCase();
  return Object.hasOwn(LOG_LEVELS, raw) ? raw : "info";
}

function redact(value, depth = 0) {
  if (depth > 4 || value === null || value === undefined) return value;
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));

  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (REDACTED_KEYS.has(k.toLowerCase())) {
      out[k] = "[REDACTED]";
    } else {
      out[k] = redact(v, depth + 1);
    }
  }
  return out;
}

function emit(level, message, meta = {}) {
  const threshold = LOG_LEVELS[getConfiguredLevel()];
  if (LOG_LEVELS[level] > threshold) return;

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...redact(meta),
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    process.stderr.write(`${line}\n`);
  } else {
    process.stdout.write(`${line}\n`);
  }
}

module.exports = {
  error: (msg, meta) => emit("error", msg, meta),
  warn: (msg, meta) => emit("warn", msg, meta),
  info: (msg, meta) => emit("info", msg, meta),
  debug: (msg, meta) => emit("debug", msg, meta),
  redact,
};
