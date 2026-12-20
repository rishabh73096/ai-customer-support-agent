const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function sanitizeValue(value, depth = 0) {
  if (depth > 8 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value !== "object") return value;

  const clean = {};
  for (const [key, val] of Object.entries(value)) {
    if (key.startsWith("$") || BLOCKED_KEYS.has(key)) {
      continue;
    }
    clean[key] = sanitizeValue(val, depth + 1);
  }
  return clean;
}

/**
 * Strips MongoDB $-operator keys and prototype-pollution keys from req.body and req.query.
 */
function sanitizeRequest(req, res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === "object") {
    const cleanedQuery = sanitizeValue(req.query);
    for (const key of Object.keys(req.query)) {
      if (!(key in cleanedQuery)) {
        delete req.query[key];
      } else {
        req.query[key] = cleanedQuery[key];
      }
    }
  }
  next();
}

module.exports = {
  sanitizeRequest,
  sanitizeValue,
};
