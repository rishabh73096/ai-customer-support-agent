const crypto = require("crypto");
const logger = require("../utils/logger");

const SLOW_REQUEST_MS = 2000;

function requestLogger(req, res, next) {
  const incomingId = req.headers["x-request-id"];
  const requestId =
    typeof incomingId === "string" && incomingId.trim().length > 0
      ? incomingId.trim().slice(0, 64)
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  const start = Date.now();

  res.on("finish", () => {
    const durationMs = Date.now() - start;
    const meta = {
      requestId,
      method: req.method,
      path: req.originalUrl?.split("?")[0] || req.path,
      statusCode: res.statusCode,
      durationMs,
    };

    if (res.statusCode >= 500) {
      logger.error("HTTP request failed", meta);
    } else if (durationMs >= SLOW_REQUEST_MS) {
      logger.warn("Slow HTTP request", meta);
    } else if (res.statusCode === 401 || res.statusCode === 403) {
      logger.warn("Auth/authorization rejection", meta);
    } else {
      logger.info("HTTP request", meta);
    }
  });

  next();
}

module.exports = {
  requestLogger,
};
