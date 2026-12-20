/**
 * OpenAI Responses API FunctionTool definitions.
 * Kept separate from execution logic.
 */
const TOOL_DEFINITIONS = [
  {
    type: "function",
    name: "getOrderStatus",
    description:
      "Retrieve the current shipping status, tracking number, and estimated delivery for a customer order.",
    parameters: {
      type: "object",
      properties: {
        orderId: {
          type: "string",
          description: "The customer order ID, e.g. ORD-4821 or #ORD-4821.",
        },
      },
      required: ["orderId"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "getRefundPolicy",
    description:
      "Retrieve the store's refund and return policy details, including refund window, eligibility, and processing time. Optionally accepts an orderId.",
    parameters: {
      type: "object",
      properties: {
        orderId: {
          type: "string",
          description: "Optional order ID for context.",
        },
      },
      required: [],
      additionalProperties: false,
    },
    strict: false,
  },
  {
    type: "function",
    name: "createSupportTicket",
    description:
      "Create a customer support ticket in the system when the customer has an issue requiring follow-up or escalation.",
    parameters: {
      type: "object",
      properties: {
        subject: {
          type: "string",
          description: "Short summary of the customer's issue.",
        },
        description: {
          type: "string",
          description: "Detailed description of the issue and relevant context.",
        },
        priority: {
          type: "string",
          enum: ["low", "medium", "high"],
          description: "Ticket urgency level.",
        },
      },
      required: ["subject", "description", "priority"],
      additionalProperties: false,
    },
    strict: true,
  },
];

module.exports = {
  TOOL_DEFINITIONS,
};
