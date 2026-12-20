const { z } = require("zod");

const getOrderStatusSchema = z.object({
  orderId: z
    .string({ required_error: "orderId is required." })
    .trim()
    .min(2, "orderId is too short.")
    .max(64, "orderId is too long."),
});

const getRefundPolicySchema = z.object({
  orderId: z
    .string()
    .trim()
    .min(2, "orderId is too short.")
    .max(64, "orderId is too long.")
    .optional(),
});

const createSupportTicketSchema = z.object({
  subject: z
    .string({ required_error: "subject is required." })
    .trim()
    .min(3, "subject must be at least 3 characters.")
    .max(200, "subject must not exceed 200 characters."),
  description: z
    .string({ required_error: "description is required." })
    .trim()
    .min(5, "description must be at least 5 characters.")
    .max(4000, "description must not exceed 4000 characters."),
  priority: z.enum(["low", "medium", "high"], {
    errorMap: () => ({ message: "priority must be low, medium, or high." }),
  }),
});

function parseToolArguments(rawArguments) {
  if (rawArguments === undefined || rawArguments === null || rawArguments === "") {
    return {};
  }
  if (typeof rawArguments === "object" && !Array.isArray(rawArguments)) {
    return rawArguments;
  }
  if (typeof rawArguments !== "string") {
    throw new Error("Tool arguments must be a JSON object or string.");
  }
  try {
    const parsed = JSON.parse(rawArguments);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Tool arguments must parse to a JSON object.");
    }
    return parsed;
  } catch {
    throw new Error("Malformed JSON in tool arguments.");
  }
}

module.exports = {
  getOrderStatusSchema,
  getRefundPolicySchema,
  createSupportTicketSchema,
  parseToolArguments,
};
