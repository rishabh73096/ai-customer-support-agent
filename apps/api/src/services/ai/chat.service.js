const env = require("../../config/env");
const { isDatabaseConnected } = require("../../config/db");
const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const KnowledgeDocument = require("../../models/KnowledgeDocument");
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
  documentId,
  signal,
}) {
  assertDatabaseReady();

  let conversation;
  if (conversationId) {
    const [, existingConversation] = await Promise.all([
      usageService.assertUserWithinBudget(userId),
      Conversation.findOne({ _id: conversationId, userId }),
    ]);
    conversation = existingConversation;
    if (!conversation) {
      throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
    }
    if (conversation.status === "closed") {
      throw new ApiError(
        400,
        "This conversation is closed. Please start a new conversation.",
        "CONVERSATION_CLOSED"
      );
    }
    if (conversation.status === "agent_assigned") {
      conversation.lastMessageAt = new Date();
      const [userMessage] = await Promise.all([
        Message.create({
          userId,
          conversationId: conversation._id,
          role: "user",
          content: message,
          status: "completed",
        }),
        conversation.save(),
      ]);
      return {
        conversation,
        userMessage,
        handoffActive: true,
        instructions: null,
        input: [],
        sources: [],
      };
    }
  } else {
    await usageService.assertUserWithinBudget(userId);
    conversation = await Conversation.create({
      userId,
      title: generateConversationTitle(message),
      status: "active",
      lastMessageAt: new Date(),
    });
  }

  const historyLimit = Math.max(0, env.maxContextMessages - 1);
  const [recentHistory, ragResult] = await Promise.all([
    historyLimit > 0
      ? Message.find({
          conversationId: conversation._id,
          userId,
          status: "completed",
        })
          .sort({ createdAt: -1 })
          .limit(historyLimit)
          .lean()
      : Promise.resolve([]),
    knowledgeService.retrieveRelevantContext(message, {
      userId,
      documentId,
      signal,
    }),
  ]);

  const { contextBlock, sources } = ragResult;

  const chronologicalHistory = recentHistory.reverse().filter((item, idx, arr) => {
    // Collapse consecutive identical user messages (e.g. from retries after a failed turn)
    if (
      item.role === "user" &&
      idx > 0 &&
      arr[idx - 1].role === "user" &&
      arr[idx - 1].content === item.content
    ) {
      return false;
    }
    return true;
  });

  // Also avoid duplicating the latest user message if it matches an unanswered trailing user turn
  const lastHistoryItem = chronologicalHistory[chronologicalHistory.length - 1];
  const filteredHistory =
    lastHistoryItem &&
    lastHistoryItem.role === "user" &&
    lastHistoryItem.content === message
      ? chronologicalHistory.slice(0, -1)
      : chronologicalHistory;

  // Exclude any historical messages whose cited knowledge document(s) were deleted
  const citedDocIds = Array.from(
    new Set(
      filteredHistory
        .flatMap((item) => item.sources || [])
        .map((src) => src.documentId)
        .filter(Boolean)
    )
  );

  let activeDocSet = new Set();
  if (citedDocIds.length > 0) {
    const activeDocs = await KnowledgeDocument.find({
      userId,
      documentId: { $in: citedDocIds },
      status: "ready",
    })
      .select("documentId")
      .lean();
    activeDocSet = new Set(activeDocs.map((d) => d.documentId));
  }

  const sanitizedHistory = filteredHistory.filter((item) => {
    if (!Array.isArray(item.sources) || item.sources.length === 0) {
      return true;
    }
    return item.sources.every(
      (src) => !src.documentId || activeDocSet.has(src.documentId)
    );
  });

  if (
    filteredHistory.length === 0 &&
    (!conversation.title || conversation.title === "New conversation")
  ) {
    conversation.title = generateConversationTitle(message);
  }
  const now = new Date();
  conversation.lastMessageAt = now;

  const [userMessage] = await Promise.all([
    Message.create({
      userId,
      conversationId: conversation._id,
      role: "user",
      content: message,
      status: "completed",
    }),
    conversation.save(),
  ]);

  const scopedMissingNote =
    documentId && !contextBlock
      ? "[Document Scope: The user is asking strictly about the selected uploaded document, and no matching excerpts were found in that document. Inform the user clearly that the uploaded document does not appear to contain that information.]\n\n"
      : "";

  const input = [
    ...sanitizedHistory.map((item) => ({
      role: item.role === "agent" ? "assistant" : item.role,
      content: item.content,
    })),
    {
      role: "user",
      content: contextBlock
        ? `${contextBlock}\n\nCustomer Question:\n${userMessage.content}`
        : `${scopedMissingNote}${userMessage.content}`,
    },
  ];

  return {
    conversation,
    userMessage,
    handoffActive: false,
    instructions: promptService.getSystemInstructions(),
    input,
    sources,
  };
}

async function sendMessage({ userId, conversationId, message, documentId }) {
  const { conversation, userMessage, handoffActive, instructions, input, sources } =
    await prepareConversationAndContext({
      userId,
      conversationId,
      message,
      documentId,
    });

  if (handoffActive) {
    return {
      conversationId: conversation._id.toString(),
      userMessage,
      assistantMessage: null,
      handoffActive: true,
    };
  }

  try {
    const { text: replyText, toolRecords, usage } =
      await openaiService.generateResponse({
        instructions,
        input,
        tools: TOOL_DEFINITIONS,
        executeTool: executeToolCall,
        context: { userId, conversationId: conversation._id },
      });

    const isOutOfScopeRejection = replyText.includes("Request Outside Support Scope");
    const effectiveSources = !isOutOfScopeRejection && sources?.length ? sources : [];

    const assistantMessage = await Message.create({
      userId,
      conversationId: conversation._id,
      role: "assistant",
      content: replyText,
      status: "completed",
      ...(toolRecords?.length ? { toolCalls: toolRecords } : {}),
      ...(effectiveSources.length ? { sources: effectiveSources } : {}),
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
  documentId,
  signal,
  onStart,
  onDelta,
  onComplete,
}) {
  const { conversation, userMessage, handoffActive, instructions, input, sources } =
    await prepareConversationAndContext({
      userId,
      conversationId,
      message,
      documentId,
      signal,
    });

  onStart?.({
    conversationId: conversation._id.toString(),
    userMessage,
    handoffActive,
  });

  if (handoffActive) {
    onComplete?.({
      conversationId: conversation._id.toString(),
      userMessage,
      assistantMessage: null,
      handoffActive: true,
    });
    return;
  }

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
      const isOutOfScopeRejection = finalContent.includes(
        "Request Outside Support Scope"
      );
      const effectiveSources =
        !isOutOfScopeRejection && sources?.length ? sources : [];

      const assistantMessage = await Message.create({
        userId,
        conversationId: conversation._id,
        role: "assistant",
        content: finalContent,
        status: "completed",
        ...(finalToolRecords.length ? { toolCalls: finalToolRecords } : {}),
        ...(effectiveSources.length ? { sources: effectiveSources } : {}),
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
