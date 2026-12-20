const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

function notFoundHandler(req, res, next) {
  next(new ApiError(404, "Route not found.", "NOT_FOUND"));
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body.",
      },
    });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_ID",
        message: "Invalid resource identifier.",
      },
    });
  }

  if (err?.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed.",
      },
    });
  }

  logger.error("Unhandled API error", {
    requestId: req.requestId,
    errorName: err?.name,
    errorMessage: err?.message,
  });

  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred.",
    },
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
