const env = require("../../config/env");
const { isDatabaseConnected } = require("../../config/db");
const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const ApiError = require("../../utils/ApiError");
const { generateConversationTitle } = require("../../utils/conversationTitle");
const promptService = require("./prompt.service");
const openaiService = require("./openai.service");
const knowledgeService = require("../rag/knowledge.service");
const usageService = require("../admin/usage.service");
const { TOOL_DEFINITIONS } = require("../../modules/tools/tool.definitions");
const { executeToolCall } = require("../../modules/tools/tool.executor");

function assertDatabaseReady() {
  if (!isDatabaseConnected()) {
    throw new ApiError(
      503,
      "Database service is currently unavailable.",
      "DATABASE_UNAVAILABLE"
    );
  }
}

async function prepareConversationAndContext({
  userId,
  conversationId,
  message,
  signal,
}) {
  assertDatabaseReady();
  await usageService.assertUserWithinBudget(userId);

  let conversation;
  if (conversationId) {
    conversation = await Conversation.findOne({ _id: conversationId, userId });
    if (!conversation) {
      throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
    }
  } else {
    conversation = await Conversation.create({
      userId,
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
          userId,
          status: "completed",
        })
          .sort({ createdAt: -1 })
          .limit(historyLimit)
          .lean()
      : [];

  const chronologicalHistory = recentHistory.reverse();

  const userMessage = await Message.create({
    userId,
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

  const { contextBlock, sources } =
    await knowledgeService.retrieveRelevantContext(message, {
      userId,
      signal,
    });

  const input = [
    ...chronologicalHistory.map((item) => ({
      role: item.role,
      content: item.content,
    })),
    ...(contextBlock ? [{ role: "user", content: contextBlock }] : []),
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
    sources,
  };
}

async function sendMessage({ userId, conversationId, message }) {
  const { conversation, userMessage, instructions, input, sources } =
    await prepareConversationAndContext({ userId, conversationId, message });

  try {
    const { text: replyText, toolRecords, usage } =
      await openaiService.generateResponse({
        instructions,
        input,
        tools: TOOL_DEFINITIONS,
        executeTool: executeToolCall,
        context: { userId, conversationId: conversation._id },
      });

    const assistantMessage = await Message.create({
      userId,
      conversationId: conversation._id,
      role: "assistant",
      content: replyText,
      status: "completed",
      ...(toolRecords?.length ? { toolCalls: toolRecords } : {}),
      ...(sources?.length ? { sources } : {}),
    });

    conversation.lastMessageAt = assistantMessage.createdAt || new Date();
    await conversation.save();

    await usageService.recordAiUsage({
      userId,
      conversationId: conversation._id,
      model: env.openaiModel || "unknown",
      requestType: "chat",
      usage,
      status: "completed",
      toolRecords,
      ragUsed: sources?.length > 0,
      ragChunksCount: sources?.length || 0,
    });

    return {
      conversationId: conversation._id.toString(),
      userMessage,
      assistantMessage,
    };
  } catch (error) {
    await Message.create({
      userId,
      conversationId: conversation._id,
      role: "assistant",
      content: "Failed to generate response.",
      status: "failed",
    }).catch(() => {});

    await usageService.recordAiUsage({
      userId,
      conversationId: conversation._id,
      model: env.openaiModel || "unknown",
      requestType: "chat",
      status: "failed",
      ragUsed: sources?.length > 0,
      ragChunksCount: sources?.length || 0,
    });

    throw error;
  }
}

async function streamMessage({
  userId,
  conversationId,
  message,
  signal,
  onStart,
  onDelta,
  onComplete,
}) {
  const { conversation, userMessage, instructions, input, sources } =
    await prepareConversationAndContext({
      userId,
      conversationId,
      message,
      signal,
    });

  onStart?.({
    conversationId: conversation._id.toString(),
    userMessage,
  });

  const stream = await openaiService.createResponseStream({
    instructions,
    input,
    tools: TOOL_DEFINITIONS,
    executeTool: executeToolCall,
    context: { userId, conversationId: conversation._id },
    signal,
  });

  let fullText = "";
  let isCompleted = false;
  let finalToolRecords = [];
  let finalUsage = null;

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
        if (Array.isArray(event.toolRecords)) {
          finalToolRecords = event.toolRecords;
        }
        if (event.usage) {
          finalUsage = event.usage;
        }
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
        userId,
        conversationId: conversation._id,
        role: "assistant",
        content: finalContent,
        status: "completed",
        ...(finalToolRecords.length ? { toolCalls: finalToolRecords } : {}),
        ...(sources?.length ? { sources } : {}),
      });

      conversation.lastMessageAt = assistantMessage.createdAt || new Date();
      await conversation.save();

      await usageService.recordAiUsage({
        userId,
        conversationId: conversation._id,
        model: env.openaiModel || "unknown",
        requestType: "stream",
        usage: finalUsage,
        status: "completed",
        toolRecords: finalToolRecords,
        ragUsed: sources?.length > 0,
        ragChunksCount: sources?.length || 0,
      });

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
      userId,
      conversationId: conversation._id,
      role: "assistant",
      content: "Failed to generate streamed response.",
      status: "failed",
    }).catch(() => {});

    await usageService.recordAiUsage({
      userId,
      conversationId: conversation._id,
      model: env.openaiModel || "unknown",
      requestType: "stream",
      status: "failed",
      ragUsed: sources?.length > 0,
      ragChunksCount: sources?.length || 0,
    });

    throw openaiService.normalizeOpenAIError(error);
  }
}

module.exports = {
  sendMessage,
  streamMessage,
};
