const Conversation = require("../../../models/Conversation");
const SupportTicket = require("../../../models/SupportTicket");
const ApiError = require("../../../utils/ApiError");

function generateTicketCode() {
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `TKT-${Date.now().toString().slice(-6)}-${suffix}`;
}

async function createSupportTicket({ subject, description, priority }, context = {}) {
  const { userId, conversationId, callId } = context;

  if (!userId) {
    throw new ApiError(401, "Authenticated user context is required.", "UNAUTHORIZED");
  }

  if (conversationId) {
    const ownedConv = await Conversation.findOne({
      _id: conversationId,
      userId,
    })
      .select("_id")
      .lean();
    if (!ownedConv) {
      throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
    }
  }

  // Idempotency: if this exact tool call was already persisted for this user, return existing ticket
  if (callId) {
    const existingByCall = await SupportTicket.findOne({
      toolCallId: callId,
      userId,
    }).lean();
    if (existingByCall) {
      return {
        ticketId: existingByCall.ticketId,
        subject: existingByCall.subject,
        status: existingByCall.status,
        createdAt: existingByCall.createdAt,
      };
    }
  }

  const ticket = await SupportTicket.create({
    userId,
    ticketId: generateTicketCode(),
    ...(conversationId ? { conversationId } : {}),
    ...(callId ? { toolCallId: callId } : {}),
    subject,
    description,
    priority,
    status: "open",
    statusHistory: [
      {
        status: "open",
        changedBy: userId,
        note: "Created via AI support assistant",
      },
    ],
  });

  return {
    ticketId: ticket.ticketId,
    subject: ticket.subject,
    status: ticket.status,
    createdAt: ticket.createdAt,
  };
}

module.exports = {
  createSupportTicket,
};
