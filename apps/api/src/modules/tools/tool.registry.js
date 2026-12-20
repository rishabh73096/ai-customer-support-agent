const {
  getOrderStatusSchema,
  getRefundPolicySchema,
  createSupportTicketSchema,
} = require("./tool.validation");
const { getOrderStatus } = require("./handlers/order.handler");
const { getRefundPolicy } = require("./handlers/refund.handler");
const { createSupportTicket } = require("./handlers/ticket.handler");

/**
 * Explicit allow-list of registered tools.
 * Unknown tool names are rejected by the executor.
 */
const TOOL_REGISTRY = Object.freeze({
  getOrderStatus: {
    name: "getOrderStatus",
    schema: getOrderStatusSchema,
    handler: getOrderStatus,
  },
  getRefundPolicy: {
    name: "getRefundPolicy",
    schema: getRefundPolicySchema,
    handler: getRefundPolicy,
  },
  createSupportTicket: {
    name: "createSupportTicket",
    schema: createSupportTicketSchema,
    handler: createSupportTicket,
  },
});

function getRegisteredTool(name) {
  if (typeof name !== "string" || !Object.hasOwn(TOOL_REGISTRY, name)) {
    return null;
  }
  return TOOL_REGISTRY[name];
}

module.exports = {
  TOOL_REGISTRY,
  getRegisteredTool,
};
