const { createSupportTicketSchema } = require("./tool.validation");
const { createSupportTicket } = require("./handlers/ticket.handler");

/**
 * Explicit allow-list of registered tools.
 * Unknown tool names are rejected by the executor.
 */
const TOOL_REGISTRY = Object.freeze({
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
