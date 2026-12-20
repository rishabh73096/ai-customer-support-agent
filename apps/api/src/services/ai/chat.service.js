const env = require("../../config/env");
const { isDatabaseConnected } = require("../../config/db");
const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const ApiError = require("../../utils/ApiError");
const { generateConversationTitle } = require("../../utils/conversationTitle");
const promptService = require("./prompt.service");
const openaiService = require("./openai.service");

function assertDatabaseReady() {
  if (!isDatabaseConnected()) {
    throw new ApiError(
      503,
      "Database service is currently unavailable.",
      "DATABASE_UNAVAILABLE"
    );
  }
}

async function prepareConversationAndContext({ conversationId, message }) {
  assertDatabaseReady();

  let conversation;
  if (conversationId) {
    conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
    }
  } else {
    conversation = await Conversation.create({
      title: generateConversationTitle(message),
      status: "active",
      lastMessageAt: new Date(),
    });
  }

  const historyLimit = Math.max(0, env.maxContextMessages - 1);
  const recentHistory =
    historyLimit > 0
      ? await Message.find({
          conversationId: conversation._id,
          status: "completed",
        })
          .sort({ createdAt: -1 })
          .limit(historyLimit)
          .lean()
      : [];

  const chronologicalHistory = recentHistory.reverse();

  const userMessage = await Message.create({
    conversationId: conversation._id,
    role: "user",
    content: message,
    status: "completed",
  });

  if (
    chronologicalHistory.length === 0 &&
    (!conversation.title || conversation.title === "New conversation")
  ) {
    conversation.title = generateConversationTitle(message);
  }
  conversation.lastMessageAt = userMessage.createdAt || new Date();
  await conversation.save();

  const input = [
    ...chronologicalHistory.map((item) => ({
      role: item.role,
      content: item.content,
    })),
    {
      role: "user",
      content: userMessage.content,
    },
  ];

  return {
    conversation,
    userMessage,
    instructions: promptService.getSystemInstructions(),
    input,
  };
}

async function sendMessage({ conversationId, message }) {
  const { conversation, userMessage, instructions, input } =
    await prepareConversationAndContext({ conversationId, message });

  try {
    const replyText = await openaiService.generateResponse({
      instructions,
      input,
    });

    const assistantMessage = await Message.create({
      conversationId: conversation._id,
      role: "assistant",
      content: replyText,
      status: "completed",
    });

    conversation.lastMessageAt = assistantMessage.createdAt || new Date();
    await conversation.save();

    return {
      conversationId: conversation._id.toString(),
      userMessage,
      assistantMessage,
    };
  } catch (error) {
    await Message.create({
      conversationId: conversation._id,
      role: "assistant",
      content: "Failed to generate response.",
      status: "failed",
    }).catch(() => {});

    throw error;
  }
}

async function streamMessage({
  conversationId,
  message,
  signal,
  onStart,
  onDelta,
  onComplete,
}) {
  const { conversation, userMessage, instructions, input } =
    await prepareConversationAndContext({ conversationId, message });

  onStart?.({
    conversationId: conversation._id.toString(),
    userMessage,
  });

  const stream = await openaiService.createResponseStream({
    instructions,
    input,
    signal,
  });

  let fullText = "";
  let isCompleted = false;

  try {
    for await (const event of stream) {
      if (signal?.aborted) {
        return;
      }

      if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
        fullText += event.delta;
        onDelta?.(event.delta);
      } else if (event.type === "response.completed") {
        isCompleted = true;
      } else if (event.type === "error") {
        throw new ApiError(
          502,
          event.message || "Streaming error from AI service.",
          "AI_STREAM_ERROR"
        );
      }
    }

    if (signal?.aborted) {
      return;
    }

    const finalContent = fullText.trim();
    if (!finalContent) {
      throw new ApiError(
        502,
        "AI service returned an empty streamed response.",
        "AI_EMPTY_RESPONSE"
      );
    }

    // Only persist after stream completes cleanly
    if (isCompleted || finalContent.length > 0) {
      const assistantMessage = await Message.create({
        conversationId: conversation._id,
        role: "assistant",
        content: finalContent,
        status: "completed",
      });

      conversation.lastMessageAt = assistantMessage.createdAt || new Date();
      await conversation.save();

      onComplete?.({
        conversationId: conversation._id.toString(),
        userMessage,
        assistantMessage,
      });
    }
  } catch (error) {
    if (signal?.aborted) {
      return;
    }

    await Message.create({
      conversationId: conversation._id,
      role: "assistant",
      content: "Failed to generate streamed response.",
      status: "failed",
    }).catch(() => {});

    throw openaiService.normalizeOpenAIError(error);
  }
}

module.exports = {
  sendMessage,
  streamMessage,
};
