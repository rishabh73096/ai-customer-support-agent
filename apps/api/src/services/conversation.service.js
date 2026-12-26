const { isDatabaseConnected } = require("../config/db");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const ApiError = require("../utils/ApiError");

function assertDatabaseReady() {
  if (!isDatabaseConnected()) {
    throw new ApiError(
      503,
      "Database service is currently unavailable.",
      "DATABASE_UNAVAILABLE"
    );
  }
}

async function listConversations({ userId, limit = 50 } = {}) {
  assertDatabaseReady();
  return Conversation.find({ userId })
    .sort({ lastMessageAt: -1, createdAt: -1 })
    .limit(limit)
    .lean();
}

async function getConversationById(id, userId) {
  assertDatabaseReady();
  const conversation = await Conversation.findOne({ _id: id, userId }).lean();
  if (!conversation) {
    throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
  }

  const messages = await Message.find({ conversationId: id, userId })
    .sort({ createdAt: 1 })
    .lean();

  return {
    ...conversation,
    messages,
  };
}

async function deleteConversation(id, userId) {
  assertDatabaseReady();
  const conversation = await Conversation.findOneAndDelete({
    _id: id,
    userId,
  }).lean();
  if (!conversation) {
    throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
  }

  await Message.deleteMany({ conversationId: id, userId });
  return { deletedId: id };
}

async function requestHandoff(id, userId, reason = "") {
  assertDatabaseReady();
  const conversation = await Conversation.findOne({ _id: id, userId });
  if (!conversation) {
    throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
  }
  if (conversation.status === "closed") {
    throw new ApiError(400, "Cannot escalate a closed conversation.", "CONVERSATION_CLOSED");
  }

  if (conversation.status === "escalated" || conversation.status === "agent_assigned") {
    return {
      conversation: conversation.toObject(),
      alreadyEscalated: true,
    };
  }

  conversation.status = "escalated";
  conversation.handoffRequestedAt = new Date();
  if (reason && reason.trim()) {
    conversation.handoffReason = reason.trim().slice(0, 500);
  }
  conversation.lastMessageAt = new Date();

  const noticeMessage = await Message.create({
    userId,
    conversationId: conversation._id,
    role: "assistant",
    content:
      "Your request has been escalated to a human support agent. Someone from our team will review this conversation and reply here shortly.",
    status: "completed",
  });

  await conversation.save();

  return {
    conversation: conversation.toObject(),
    noticeMessage: noticeMessage.toObject(),
    alreadyEscalated: false,
  };
}

module.exports = {
  listConversations,
  getConversationById,
  deleteConversation,
  requestHandoff,
};
