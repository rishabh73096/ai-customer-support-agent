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

module.exports = {
  listConversations,
  getConversationById,
  deleteConversation,
};
