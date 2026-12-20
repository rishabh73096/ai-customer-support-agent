const mongoose = require("mongoose");
const { z } = require("zod");
const ApiError = require("../utils/ApiError");

const chatMessageSchema = z.object({
  conversationId: z
    .string()
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: "Invalid conversationId format.",
    })
    .optional(),
  message: z
    .string({ required_error: "Message is required." })
    .trim()
    .min(1, "Message cannot be empty.")
    .max(4000, "Message must not exceed 4000 characters."),
});

const listConversationsQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1, "Limit must be at least 1.")
    .max(100, "Limit must not exceed 100.")
    .default(50),
});

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      return next(
        new ApiError(
          400,
          firstIssue?.message || "Invalid request body.",
          "VALIDATION_ERROR"
        )
      );
    }
    req.validatedBody = result.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      return next(
        new ApiError(
          400,
          firstIssue?.message || "Invalid query parameters.",
          "VALIDATION_ERROR"
        )
      );
    }
    req.validatedQuery = result.data;
    return next();
  };
}

function validateObjectId(paramName = "id") {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new ApiError(400, `Invalid ${paramName} format.`, "INVALID_ID"));
    }
    return next();
  };
}

module.exports = {
  chatMessageSchema,
  listConversationsQuerySchema,
  validateBody,
  validateQuery,
  validateObjectId,
};
