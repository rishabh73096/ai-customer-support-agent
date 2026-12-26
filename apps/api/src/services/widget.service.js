const { isDatabaseConnected } = require("../config/db");
const env = require("../config/env");
const AdminSettings = require("../models/AdminSettings");
const Workspace = require("../models/Workspace");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const { generateConversationTitle } = require("../utils/conversationTitle");
const promptService = require("./ai/prompt.service");
const openaiService = require("./ai/openai.service");
const knowledgeService = require("./rag/knowledge.service");
const usageService = require("./admin/usage.service");

function assertDatabaseReady() {
  if (!isDatabaseConnected()) {
    throw new ApiError(
      503,
      "Database service is currently unavailable.",
      "DATABASE_UNAVAILABLE"
    );
  }
}

function isOriginAllowed(allowedDomains, origin) {
  if (!Array.isArray(allowedDomains) || allowedDomains.length === 0) {
    return true;
  }
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const hostname = parsed.hostname.toLowerCase();
    return allowedDomains.some((entry) => {
      const normalized = String(entry || "")
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .split("/")[0]
        .split(":")[0];
      return normalized === hostname || normalized === origin.toLowerCase();
    });
  } catch {
    return false;
  }
}

async function validateWidgetAccess({ key, origin }) {
  assertDatabaseReady();
  if (!key) {
    throw new ApiError(401, "Invalid widget public key.", "INVALID_WIDGET_KEY");
  }

  const workspace = await Workspace.findOne({ "widget.publicKey": key }).lean();
  const settings = await AdminSettings.findOne({ key: "default" }).lean();

  let widget = null;
  let knowledgeOwnerId = null;

  if (workspace?.widget) {
    widget = workspace.widget;
    knowledgeOwnerId = workspace.ownerId;
  } else if (settings?.widget?.publicKey === key) {
    widget = settings.widget;
    knowledgeOwnerId = widget.knowledgeOwnerId || null;
    if (!knowledgeOwnerId) {
      const adminUser = await User.findOne({ role: "admin", isActive: true })
        .sort({ createdAt: 1 })
        .select("_id")
        .lean();
      knowledgeOwnerId = adminUser?._id || null;
    }
  } else {
    throw new ApiError(401, "Invalid widget public key.", "INVALID_WIDGET_KEY");
  }

  if (widget.enabled === false) {
    throw new ApiError(403, "Support widget is currently disabled.", "WIDGET_DISABLED");
  }

  if (!isOriginAllowed(widget.allowedDomains, origin)) {
    throw new ApiError(403, "Domain not allowed for this widget.", "WIDGET_DOMAIN_FORBIDDEN");
  }

  return {
    settings,
    widget,
    knowledgeOwnerId,
  };
}

async function getPublicConfig({ key, origin }) {
  const { widget } = await validateWidgetAccess({ key, origin });
  return {
    enabled: widget.enabled !== false,
    brandName: widget.brandName || "Risho Support",
    welcomeMessage: widget.welcomeMessage || "Hi! How can we help you today?",
    accentColor: widget.accentColor || "#2563EB",
  };
}

async function sendWidgetMessage({
  key,
  origin,
  visitorId,
  conversationId,
  message,
}) {
  const { settings, knowledgeOwnerId } = await validateWidgetAccess({
    key,
    origin,
  });

  let conversation;
  if (conversationId) {
    conversation = await Conversation.findOne({
      _id: conversationId,
      visitorId,
      source: "widget",
    });
    if (!conversation) {
      throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
    }
    if (conversation.status === "closed") {
      throw new ApiError(
        400,
        "This conversation is closed. Please start a new chat.",
        "CONVERSATION_CLOSED"
      );
    }
  } else {
    conversation = await Conversation.create({
      userId: null,
      widgetOwnerId: knowledgeOwnerId || null,
      source: "widget",
      visitorId,
      title: generateConversationTitle(message),
      status: "active",
      lastMessageAt: new Date(),
    });
  }

  if (knowledgeOwnerId) {
    await usageService.assertUserWithinBudget(knowledgeOwnerId);
  }

  const userMessage = await Message.create({
    userId: null,
    conversationId: conversation._id,
    role: "user",
    senderName: "Website Visitor",
    content: message,
    status: "completed",
  });

  conversation.lastMessageAt = userMessage.createdAt || new Date();
  await conversation.save();

  if (conversation.status === "agent_assigned") {
    return {
      conversationId: conversation._id.toString(),
      status: conversation.status,
      userMessage: userMessage.toObject(),
      assistantMessage: null,
      handoffActive: true,
    };
  }

  const historyLimit = Math.max(0, env.maxContextMessages - 1);
  const [recentHistory, ragResult] = await Promise.all([
    historyLimit > 0
      ? Message.find({
          conversationId: conversation._id,
          status: "completed",
          _id: { $ne: userMessage._id },
        })
          .sort({ createdAt: -1 })
          .limit(historyLimit)
          .lean()
      : Promise.resolve([]),
    knowledgeOwnerId && settings?.ragEnabled !== false
      ? knowledgeService.retrieveRelevantContext(message, {
          userId: knowledgeOwnerId,
        })
      : Promise.resolve({ contextBlock: "", sources: [] }),
  ]);

  const input = [
    ...recentHistory.reverse().map((item) => ({
      role: item.role === "agent" ? "assistant" : item.role,
      content: item.content,
    })),
    {
      role: "user",
      content: ragResult.contextBlock
        ? `${ragResult.contextBlock}\n\nCustomer Question:\n${userMessage.content}`
        : userMessage.content,
    },
  ];

  const { text: replyText, usage } = await openaiService.generateResponse({
    instructions: promptService.getSystemInstructions(),
    input,
    tools: [],
  });

  const isOutOfScope = replyText.includes("Request Outside Support Scope");
  const effectiveSources =
    !isOutOfScope && ragResult.sources?.length ? ragResult.sources : [];

  const assistantMessage = await Message.create({
    userId: null,
    conversationId: conversation._id,
    role: "assistant",
    content: replyText,
    status: "completed",
    ...(effectiveSources.length ? { sources: effectiveSources } : {}),
  });

  conversation.lastMessageAt = assistantMessage.createdAt || new Date();
  await conversation.save();

  if (knowledgeOwnerId) {
    await usageService.recordAiUsage({
      userId: knowledgeOwnerId,
      conversationId: conversation._id,
      model: env.openaiModel || "unknown",
      requestType: "chat",
      usage,
      status: "completed",
      ragUsed: effectiveSources.length > 0,
      ragChunksCount: effectiveSources.length,
    });
  }

  return {
    conversationId: conversation._id.toString(),
    status: conversation.status,
    userMessage: userMessage.toObject(),
    assistantMessage: assistantMessage.toObject(),
    handoffActive: false,
  };
}

async function getWidgetConversation({
  key,
  origin,
  conversationId,
  visitorId,
}) {
  await validateWidgetAccess({ key, origin });
  const conversation = await Conversation.findOne({
    _id: conversationId,
    visitorId,
    source: "widget",
  }).lean();

  if (!conversation) {
    throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
  }

  const messages = await Message.find({ conversationId: conversation._id })
    .sort({ createdAt: 1 })
    .lean();

  return {
    conversation,
    messages,
  };
}

async function requestWidgetHandoff({
  key,
  origin,
  conversationId,
  visitorId,
  reason = "",
}) {
  await validateWidgetAccess({ key, origin });
  const conversation = await Conversation.findOne({
    _id: conversationId,
    visitorId,
    source: "widget",
  });

  if (!conversation) {
    throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
  }
  if (conversation.status === "closed") {
    throw new ApiError(400, "Conversation is closed.", "CONVERSATION_CLOSED");
  }

  if (
    conversation.status === "escalated" ||
    conversation.status === "agent_assigned"
  ) {
    return { conversation: conversation.toObject(), alreadyEscalated: true };
  }

  conversation.status = "escalated";
  conversation.handoffRequestedAt = new Date();
  if (reason && reason.trim()) {
    conversation.handoffReason = reason.trim().slice(0, 500);
  }
  conversation.lastMessageAt = new Date();

  const noticeMessage = await Message.create({
    userId: null,
    conversationId: conversation._id,
    role: "assistant",
    content:
      "You have been connected to our human support queue. A support agent will reply here shortly.",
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
  getPublicConfig,
  sendWidgetMessage,
  getWidgetConversation,
  requestWidgetHandoff,
};
