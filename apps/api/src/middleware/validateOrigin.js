const env = require("../config/env");
const ApiError = require("../utils/ApiError");

/**
 * Validates Origin / Referer for cookie-authenticated endpoints (CSRF defense).
 * Requests without Origin or Referer (e.g., curl, health checks, native apps) are
 * deliberately allowed because browser cross-site requests include Origin/Referer.
 */
function validateTrustedOrigin(req, res, next) {
  const origin = req.headers.origin;
  if (origin) {
    if (env.corsOrigins.includes(origin)) {
      return next();
    }
    return next(
      new ApiError(403, "Untrusted request origin.", "CSRF_ORIGIN_DENIED")
    );
  }

  const referer = req.headers.referer;
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (env.corsOrigins.includes(refererOrigin)) {
        return next();
      }
    } catch {
      // Malformed referer treated as untrusted
    }
    return next(
      new ApiError(403, "Untrusted request referer.", "CSRF_ORIGIN_DENIED")
    );
  }

  return next();
}

module.exports = {
  validateTrustedOrigin,
};
