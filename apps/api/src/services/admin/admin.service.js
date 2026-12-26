const crypto = require("crypto");
const mongoose = require("mongoose");
const { isDatabaseConnected } = require("../../config/db");
const User = require("../../models/User");
const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const SupportTicket = require("../../models/SupportTicket");
const KnowledgeDocument = require("../../models/KnowledgeDocument");
const KnowledgeChunk = require("../../models/KnowledgeChunk");
const AiUsageLog = require("../../models/AiUsageLog");
const ActivityLog = require("../../models/ActivityLog");
const AdminSettings = require("../../models/AdminSettings");
const PaymentRequest = require("../../models/PaymentRequest");
const Workspace = require("../../models/Workspace");
const ApiError = require("../../utils/ApiError");
const storageService = require("../storage/storage.service");
const { recordActivity } = require("./activity.service");
const { extractTextFromBuffer } = require("../rag/extractor.service");
const { chunkDocument } = require("../rag/chunking.service");
const { generateEmbeddings } = require("../rag/embedding.service");

function assertDatabaseReady() {
  if (!isDatabaseConnected()) {
    throw new ApiError(
      503,
      "Database service is currently unavailable.",
      "DATABASE_UNAVAILABLE"
    );
  }
}

function buildDateFilter(from, to) {
  const filter = {};
  if (from) {
    const d = new Date(from);
    if (!Number.isNaN(d.getTime())) filter.$gte = d;
  }
  if (to) {
    const d = new Date(to);
    if (!Number.isNaN(d.getTime())) filter.$lte = d;
  }
  return Object.keys(filter).length > 0 ? filter : null;
}

function sanitizeRegex(input = "") {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parsePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

async function getDashboard({ from, to } = {}) {
  assertDatabaseReady();

  const dateRange = buildDateFilter(from, to);
  const createdFilter = dateRange ? { createdAt: dateRange } : {};

  const [
    totalUsers,
    activeUsers,
    totalConversations,
    totalTickets,
    openTickets,
    resolvedTickets,
    ticketBreakdownRaw,
    usageAggRaw,
    usageTrendsRaw,
    recentUsers,
    recentConversations,
    recentTickets,
    recentActivity,
  ] = await Promise.all([
    User.countDocuments(createdFilter),
    User.countDocuments({ ...createdFilter, isActive: { $ne: false } }),
    Conversation.countDocuments(createdFilter),
    SupportTicket.countDocuments(createdFilter),
    SupportTicket.countDocuments({
      ...createdFilter,
      status: { $in: ["open", "in_progress", "waiting_for_customer"] },
    }),
    SupportTicket.countDocuments({
      ...createdFilter,
      status: { $in: ["resolved", "closed"] },
    }),
    SupportTicket.aggregate([
      ...(dateRange ? [{ $match: { createdAt: dateRange } }] : []),
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    AiUsageLog.aggregate([
      ...(dateRange ? [{ $match: { createdAt: dateRange } }] : []),
      {
        $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
          totalInputTokens: { $sum: { $ifNull: ["$inputTokens", 0] } },
          totalOutputTokens: { $sum: { $ifNull: ["$outputTokens", 0] } },
          estimatedCostUsd: { $sum: { $ifNull: ["$estimatedCostUsd", 0] } },
          hasCostData: {
            $max: { $cond: [{ $ne: ["$estimatedCostUsd", null] }, 1, 0] },
          },
          hasTokenData: {
            $max: { $cond: [{ $ne: ["$totalTokens", null] }, 1, 0] },
          },
        },
      },
    ]),
    AiUsageLog.aggregate([
      ...(dateRange ? [{ $match: { createdAt: dateRange } }] : []),
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          requests: { $sum: 1 },
          tokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
          failed: {
            $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
    User.find(createdFilter)
      .select("name email role isActive createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Conversation.find(createdFilter)
      .populate("userId", "name email")
      .sort({ lastMessageAt: -1 })
      .limit(5)
      .lean(),
    SupportTicket.find(createdFilter)
      .populate("userId", "name email")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    ActivityLog.find(createdFilter)
      .populate("actorId", "name email")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const usageAgg = usageAggRaw[0] || {
    totalRequests: 0,
    totalTokens: 0,
    estimatedCostUsd: 0,
    hasCostData: 0,
    hasTokenData: 0,
  };

  const ticketStatusBreakdown = ticketBreakdownRaw.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  return {
    metrics: {
      totalUsers,
      activeUsers,
      totalConversations,
      totalTickets,
      openTickets,
      resolvedTickets,
      totalAiRequests: usageAgg.totalRequests,
      totalTokens: usageAgg.hasTokenData ? usageAgg.totalTokens : null,
      estimatedCostUsd: usageAgg.hasCostData
        ? Number(usageAgg.estimatedCostUsd.toFixed(4))
        : null,
    },
    ticketStatusBreakdown,
    usageTrends: usageTrendsRaw.map((d) => ({
      date: d._id,
      requests: d.requests,
      tokens: d.tokens,
      failed: d.failed,
    })),
    recentUsers,
    recentConversations,
    recentTickets,
    recentActivity,
  };
}

async function listUsers(query = {}) {
  assertDatabaseReady();
  const { page, limit, skip } = parsePagination(query);

  const filter = {};
  if (query.search) {
    const regex = new RegExp(sanitizeRegex(query.search.trim()), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }
  if (query.role) {
    filter.role = query.role === "customer" ? { $in: ["customer", "user"] } : query.role;
  }
  if (query.isActive === "true" || query.isActive === true) {
    filter.isActive = true;
  } else if (query.isActive === "false" || query.isActive === false) {
    filter.isActive = false;
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .select("name email role isActive isProtectedAdmin createdAt updatedAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

async function getUserDetails(userId) {
  assertDatabaseReady();
  const user = await User.findById(userId)
    .select("name email role isActive isProtectedAdmin createdAt updatedAt")
    .lean();
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }

  const [conversationCount, ticketCount] = await Promise.all([
    Conversation.countDocuments({ userId }),
    SupportTicket.countDocuments({ userId }),
  ]);

  return {
    ...user,
    conversationCount,
    ticketCount,
  };
}

async function updateUserStatus({ actorId, targetUserId, isActive }) {
  assertDatabaseReady();
  if (String(actorId) === String(targetUserId)) {
    throw new ApiError(
      400,
      "You cannot change your own account status.",
      "SELF_MODIFICATION_FORBIDDEN"
    );
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }
  if (user.isProtectedAdmin && !isActive) {
    throw new ApiError(
      403,
      "Protected admin accounts cannot be deactivated.",
      "PROTECTED_ADMIN"
    );
  }

  user.isActive = Boolean(isActive);
  await user.save();

  await recordActivity({
    actorId,
    action: isActive ? "user.activated" : "user.deactivated",
    targetType: "user",
    targetId: user._id.toString(),
    metadata: { email: user.email, isActive: user.isActive },
  });

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
}

async function updateUserRole({ actorId, targetUserId, role }) {
  assertDatabaseReady();
  if (String(actorId) === String(targetUserId)) {
    throw new ApiError(
      400,
      "You cannot change your own role.",
      "SELF_MODIFICATION_FORBIDDEN"
    );
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }
  if (user.isProtectedAdmin) {
    throw new ApiError(
      403,
      "Protected admin role cannot be modified.",
      "PROTECTED_ADMIN"
    );
  }

  const previousRole = user.role;
  user.role = role;
  await user.save();

  await recordActivity({
    actorId,
    action: "user.role_changed",
    targetType: "user",
    targetId: user._id.toString(),
    metadata: { email: user.email, previousRole, newRole: role },
  });

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
}

async function listConversations(query = {}) {
  assertDatabaseReady();
  const { page, limit, skip } = parsePagination(query);

  const filter = {};
  if (query.status) {
    filter.status = query.status;
  }
  const dateRange = buildDateFilter(query.from, query.to);
  if (dateRange) {
    filter.createdAt = dateRange;
  }
  if (query.search) {
    const regex = new RegExp(sanitizeRegex(query.search.trim()), "i");
    const matchingUsers = await User.find({
      $or: [{ name: regex }, { email: regex }],
    })
      .select("_id")
      .lean();
    const userIds = matchingUsers.map((u) => u._id);
    filter.$or = [
      { title: regex },
      ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
    ];
  }

  const [items, total] = await Promise.all([
    Conversation.find(filter)
      .populate("userId", "name email")
      .populate("assignedAgent", "name email")
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Conversation.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

async function getConversationDetails(conversationId) {
  assertDatabaseReady();
  const conversation = await Conversation.findById(conversationId)
    .populate("userId", "name email role")
    .populate("assignedAgent", "name email role")
    .lean();
  if (!conversation) {
    throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
  }

  const messages = await Message.find({ conversationId })
    .sort({ createdAt: 1 })
    .lean();

  return {
    ...conversation,
    messages,
  };
}

async function updateConversationHandoff({ actorId, conversationId, action }) {
  assertDatabaseReady();
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
  }

  if (action === "take_over") {
    conversation.status = "agent_assigned";
    conversation.assignedAgent = actorId;
  } else if (action === "return_to_ai") {
    conversation.status = "active";
    conversation.assignedAgent = null;
  } else if (action === "close") {
    conversation.status = "closed";
  }

  conversation.lastMessageAt = new Date();
  await conversation.save();

  await recordActivity({
    actorId,
    action: `conversation.handoff_${action}`,
    targetType: "conversation",
    targetId: String(conversation._id),
    metadata: { status: conversation.status },
  });

  return getConversationDetails(conversationId);
}

async function sendAgentReply({ actorId, actorName, conversationId, content }) {
  assertDatabaseReady();
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
  }

  const trimmed = String(content || "").trim();
  if (!trimmed) {
    throw new ApiError(400, "Reply message cannot be empty.", "VALIDATION_ERROR");
  }

  const message = await Message.create({
    userId: conversation.userId || null,
    conversationId: conversation._id,
    role: "agent",
    senderName: actorName || "Support Agent",
    content: trimmed,
    status: "completed",
  });

  conversation.status = "agent_assigned";
  if (!conversation.assignedAgent) {
    conversation.assignedAgent = actorId;
  }
  conversation.lastMessageAt = message.createdAt || new Date();
  await conversation.save();

  await recordActivity({
    actorId,
    action: "conversation.agent_replied",
    targetType: "conversation",
    targetId: String(conversation._id),
    metadata: { messageId: String(message._id) },
  });

  const updated = await getConversationDetails(conversationId);
  return {
    conversation: updated,
    message: message.toObject(),
  };
}

async function deleteConversation({ actorId, conversationId }) {
  assertDatabaseReady();
  const conversation = await Conversation.findByIdAndDelete(conversationId).lean();
  if (!conversation) {
    throw new ApiError(404, "Conversation not found.", "CONVERSATION_NOT_FOUND");
  }

  await Message.deleteMany({ conversationId });

  await recordActivity({
    actorId,
    action: "conversation.deleted",
    targetType: "conversation",
    targetId: String(conversation._id),
    metadata: { title: conversation.title },
  });

  return { deletedId: String(conversation._id) };
}

async function deleteConversationMessage({ actorId, conversationId, messageId }) {
  assertDatabaseReady();
  const deleted = await Message.findOneAndDelete({
    _id: messageId,
    conversationId,
  }).lean();

  if (!deleted) {
    throw new ApiError(404, "Message not found.", "MESSAGE_NOT_FOUND");
  }

  const latest = await Message.findOne({ conversationId })
    .sort({ createdAt: -1 })
    .select("createdAt")
    .lean();

  await Conversation.findByIdAndUpdate(conversationId, {
    lastMessageAt: latest?.createdAt || null,
  });

  await recordActivity({
    actorId,
    action: "message.deleted",
    targetType: "message",
    targetId: String(deleted._id),
    metadata: { conversationId: String(conversationId), role: deleted.role },
  });

  return { deletedId: String(deleted._id), conversationId: String(conversationId) };
}

async function deleteTicket({ actorId, ticketId }) {
  assertDatabaseReady();
  const ticket = await SupportTicket.findByIdAndDelete(ticketId).lean();
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found.", "TICKET_NOT_FOUND");
  }

  await recordActivity({
    actorId,
    action: "ticket.deleted",
    targetType: "ticket",
    targetId: ticket.ticketId || String(ticket._id),
    metadata: { subject: ticket.subject },
  });

  return { deletedId: String(ticket._id), ticketId: ticket.ticketId };
}

async function listTickets(query = {}) {
  assertDatabaseReady();
  const { page, limit, skip } = parsePagination(query);

  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.assignedTo) filter.assignedTo = query.assignedTo;

  if (query.search) {
    const regex = new RegExp(sanitizeRegex(query.search.trim()), "i");
    const matchingUsers = await User.find({
      $or: [{ name: regex }, { email: regex }],
    })
      .select("_id")
      .lean();
    const userIds = matchingUsers.map((u) => u._id);
    filter.$or = [
      { ticketId: regex },
      { subject: regex },
      ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
    ];
  }

  const [items, total, agents] = await Promise.all([
    SupportTicket.find(filter)
      .select("-internalNotes")
      .populate("userId", "name email")
      .populate("assignedTo", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SupportTicket.countDocuments(filter),
    User.find({ role: { $in: ["admin", "support_agent"] }, isActive: { $ne: false } })
      .select("name email role")
      .lean(),
  ]);

  return {
    items,
    agents,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

async function getTicketDetails(ticketId) {
  assertDatabaseReady();
  const ticket = await SupportTicket.findById(ticketId)
    .populate("userId", "name email")
    .populate("assignedTo", "name email role")
    .populate("statusHistory.changedBy", "name email")
    .lean();
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found.", "TICKET_NOT_FOUND");
  }
  return ticket;
}

async function updateTicket({ actorId, id, status, priority, assignedTo }) {
  assertDatabaseReady();
  const ticket = await SupportTicket.findById(id);
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found.", "TICKET_NOT_FOUND");
  }

  if (status && status !== ticket.status) {
    const prev = ticket.status;
    ticket.status = status;
    ticket.statusHistory.push({
      status,
      changedBy: actorId,
      changedAt: new Date(),
      note: `Status updated from ${prev} to ${status}`,
    });
    await recordActivity({
      actorId,
      action: "ticket.status_updated",
      targetType: "ticket",
      targetId: ticket.ticketId,
      metadata: { previousStatus: prev, newStatus: status },
    });
  }

  if (priority && priority !== ticket.priority) {
    const prev = ticket.priority;
    ticket.priority = priority;
    await recordActivity({
      actorId,
      action: "ticket.priority_updated",
      targetType: "ticket",
      targetId: ticket.ticketId,
      metadata: { previousPriority: prev, newPriority: priority },
    });
  }

  if (assignedTo !== undefined) {
    if (assignedTo === null || assignedTo === "") {
      ticket.assignedTo = null;
      await recordActivity({
        actorId,
        action: "ticket.unassigned",
        targetType: "ticket",
        targetId: ticket.ticketId,
        metadata: {},
      });
    } else {
      const assignee = await User.findOne({
        _id: assignedTo,
        role: { $in: ["admin", "support_agent"] },
        isActive: { $ne: false },
      })
        .select("_id name email")
        .lean();
      if (!assignee) {
        throw new ApiError(
          400,
          "Assignee must be an active support agent or admin.",
          "INVALID_ASSIGNEE"
        );
      }
      ticket.assignedTo = assignee._id;
      await recordActivity({
        actorId,
        action: "ticket.assigned",
        targetType: "ticket",
        targetId: ticket.ticketId,
        metadata: { assigneeEmail: assignee.email },
      });
    }
  }

  await ticket.save();
  return getTicketDetails(ticket._id);
}

async function addTicketInternalNote({ actorId, actorName, id, content }) {
  assertDatabaseReady();
  const ticket = await SupportTicket.findById(id);
  if (!ticket) {
    throw new ApiError(404, "Support ticket not found.", "TICKET_NOT_FOUND");
  }

  ticket.internalNotes.push({
    authorId: actorId,
    authorName: actorName || "Support Staff",
    content,
    createdAt: new Date(),
  });
  await ticket.save();

  await recordActivity({
    actorId,
    action: "ticket.internal_note_added",
    targetType: "ticket",
    targetId: ticket.ticketId,
    metadata: {},
  });

  return getTicketDetails(ticket._id);
}

async function listKnowledgeDocuments(query = {}) {
  assertDatabaseReady();
  const { page, limit, skip } = parsePagination(query);

  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.userId && mongoose.Types.ObjectId.isValid(query.userId)) {
    filter.userId = query.userId;
  }
  if (query.search) {
    filter.name = new RegExp(sanitizeRegex(query.search.trim()), "i");
  }

  const [items, total] = await Promise.all([
    KnowledgeDocument.find(filter)
      .select("-storagePath")
      .populate("userId", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    KnowledgeDocument.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

async function retryKnowledgeDocument({ actorId, id }) {
  assertDatabaseReady();
  const doc = await KnowledgeDocument.findById(id);
  if (!doc) {
    throw new ApiError(404, "Knowledge document not found.", "DOCUMENT_NOT_FOUND");
  }
  if (doc.status === "ready") {
    return doc.toObject();
  }

  const existingChunks = await KnowledgeChunk.countDocuments({
    documentRef: doc._id,
  });
  if (existingChunks > 0) {
    doc.status = "ready";
    doc.chunkCount = existingChunks;
    doc.errorMessage = null;
    await doc.save();
    return doc.toObject();
  }

  let buffer;
  try {
    buffer = await storageService.readFile(doc.storagePath);
  } catch {
    throw new ApiError(
      404,
      "Stored file for this document is no longer available.",
      "STORED_FILE_MISSING"
    );
  }

  doc.status = "processing";
  doc.errorMessage = null;
  await doc.save();

  try {
    const { pages, pageCount } = await extractTextFromBuffer({
      buffer,
      fileType: doc.fileType,
    });
    const chunks = chunkDocument({
      documentId: doc.documentId,
      documentName: doc.name,
      pages,
    });
    const embeddings = await generateEmbeddings(
      chunks.map((c) => c.content),
      { userId: doc.userId }
    );

    const chunkDocs = chunks.map((chunk, idx) => ({
      userId: doc.userId,
      documentRef: doc._id,
      documentId: doc.documentId,
      documentName: chunk.documentName,
      chunkIndex: chunk.chunkIndex,
      pageNumber: chunk.pageNumber,
      content: chunk.content,
      embedding: embeddings[idx],
      embeddingDimensions: embeddings[idx].length,
    }));

    await KnowledgeChunk.insertMany(chunkDocs);

    doc.status = "ready";
    doc.chunkCount = chunkDocs.length;
    doc.pageCount = pageCount;
    await doc.save();

    await recordActivity({
      actorId,
      action: "knowledge.retried",
      targetType: "knowledge_document",
      targetId: doc.documentId,
      metadata: { name: doc.name, chunkCount: chunkDocs.length },
    });

    return doc.toObject();
  } catch (err) {
    doc.status = "failed";
    doc.errorMessage =
      err instanceof ApiError ? err.message : "Retry processing failed.";
    await doc.save().catch(() => {});
    throw err;
  }
}

async function deleteKnowledgeDocument({ actorId, id }) {
  assertDatabaseReady();
  const doc = await KnowledgeDocument.findByIdAndDelete(id).lean();
  if (!doc) {
    throw new ApiError(404, "Knowledge document not found.", "DOCUMENT_NOT_FOUND");
  }

  await KnowledgeChunk.deleteMany({
    $or: [{ documentRef: doc._id }, { documentId: doc.documentId }],
  });

  if (doc.storagePath) {
    await storageService.deleteFile(doc.storagePath);
  }

  await recordActivity({
    actorId,
    action: "knowledge.deleted",
    targetType: "knowledge_document",
    targetId: doc.documentId,
    metadata: { name: doc.name },
  });

  return { deletedId: id, documentId: doc.documentId };
}

async function getAnalytics({ from, to } = {}) {
  assertDatabaseReady();
  const dateRange = buildDateFilter(from, to);
  const matchStage = dateRange ? [{ $match: { createdAt: dateRange } }] : [];

  const [summaryRaw, byModel, byDay, toolStatsRaw, ragStatsRaw] =
    await Promise.all([
      AiUsageLog.aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            failedRequests: {
              $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
            },
            inputTokens: { $sum: { $ifNull: ["$inputTokens", 0] } },
            outputTokens: { $sum: { $ifNull: ["$outputTokens", 0] } },
            totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
            estimatedCostUsd: { $sum: { $ifNull: ["$estimatedCostUsd", 0] } },
            hasTokenData: {
              $max: { $cond: [{ $ne: ["$totalTokens", null] }, 1, 0] },
            },
            hasCostData: {
              $max: { $cond: [{ $ne: ["$estimatedCostUsd", null] }, 1, 0] },
            },
            totalToolFailures: { $sum: "$toolFailuresCount" },
          },
        },
      ]),
      AiUsageLog.aggregate([
        ...matchStage,
        {
          $group: {
            _id: { model: "$model", requestType: "$requestType" },
            requests: { $sum: 1 },
            totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
            estimatedCostUsd: { $sum: { $ifNull: ["$estimatedCostUsd", 0] } },
          },
        },
        { $sort: { requests: -1 } },
      ]),
      AiUsageLog.aggregate([
        ...matchStage,
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            requests: { $sum: 1 },
            tokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
            failed: {
              $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      AiUsageLog.aggregate([
        ...matchStage,
        { $unwind: "$toolNames" },
        { $group: { _id: "$toolNames", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      AiUsageLog.aggregate([
        ...matchStage,
        {
          $group: {
            _id: null,
            ragQueries: { $sum: { $cond: ["$ragUsed", 1, 0] } },
            totalChunksRetrieved: { $sum: "$ragChunksCount" },
          },
        },
      ]),
    ]);

  const summary = summaryRaw[0] || {
    totalRequests: 0,
    failedRequests: 0,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    estimatedCostUsd: 0,
    hasTokenData: 0,
    hasCostData: 0,
    totalToolFailures: 0,
  };

  return {
    summary: {
      totalRequests: summary.totalRequests,
      failedRequests: summary.failedRequests,
      inputTokens: summary.hasTokenData ? summary.inputTokens : null,
      outputTokens: summary.hasTokenData ? summary.outputTokens : null,
      totalTokens: summary.hasTokenData ? summary.totalTokens : null,
      estimatedCostUsd: summary.hasCostData
        ? Number(summary.estimatedCostUsd.toFixed(6))
        : null,
      totalToolFailures: summary.totalToolFailures,
      ragQueries: ragStatsRaw[0]?.ragQueries || 0,
      totalChunksRetrieved: ragStatsRaw[0]?.totalChunksRetrieved || 0,
    },
    byModel: byModel.map((m) => ({
      model: m._id.model,
      requestType: m._id.requestType,
      requests: m.requests,
      totalTokens: m.totalTokens,
      estimatedCostUsd: Number(m.estimatedCostUsd.toFixed(6)),
    })),
    byDay: byDay.map((d) => ({
      date: d._id,
      requests: d.requests,
      tokens: d.tokens,
      failed: d.failed,
    })),
    toolsByName: toolStatsRaw.map((t) => ({ name: t._id, count: t.count })),
  };
}

async function listActivityLogs(query = {}) {
  assertDatabaseReady();
  const { page, limit, skip } = parsePagination(query);

  const filter = {};
  if (query.targetType) filter.targetType = query.targetType;
  if (query.action) filter.action = query.action;

  const [items, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate("actorId", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ActivityLog.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

function generateWidgetPublicKey() {
  return `risho_pk_${crypto.randomBytes(16).toString("hex")}`;
}

async function getSettings() {
  assertDatabaseReady();
  let settings = await AdminSettings.findOne({ key: "default" }).lean();
  if (!settings) {
    settings = await AdminSettings.create({
      key: "default",
      modelPricing: [],
      ragEnabled: true,
      widget: {
        enabled: true,
        publicKey: generateWidgetPublicKey(),
        brandName: "Risho Support",
        welcomeMessage: "Hi! How can we help you today?",
        accentColor: "#2563EB",
        allowedDomains: [],
      },
    });
    settings = settings.toObject();
  } else if (!settings.widget?.publicKey) {
    settings = await AdminSettings.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          "widget.publicKey": generateWidgetPublicKey(),
        },
      },
      { new: true }
    ).lean();
  }
  return settings;
}

async function updateSettings({
  actorId,
  modelPricing,
  ragEnabled,
  widget,
  regenerateWidgetKey,
}) {
  assertDatabaseReady();
  const existing = await getSettings();

  const update = {
    updatedBy: actorId,
    ...(modelPricing !== undefined ? { modelPricing } : {}),
    ...(ragEnabled !== undefined ? { ragEnabled } : {}),
  };

  if (widget || regenerateWidgetKey) {
    const currentWidget = existing.widget || {};
    update.widget = {
      enabled:
        widget?.enabled !== undefined
          ? widget.enabled
          : currentWidget.enabled !== false,
      publicKey: regenerateWidgetKey
        ? generateWidgetPublicKey()
        : currentWidget.publicKey || generateWidgetPublicKey(),
      brandName:
        widget?.brandName !== undefined
          ? widget.brandName
          : currentWidget.brandName || "Risho Support",
      welcomeMessage:
        widget?.welcomeMessage !== undefined
          ? widget.welcomeMessage
          : currentWidget.welcomeMessage || "Hi! How can we help you today?",
      accentColor:
        widget?.accentColor !== undefined
          ? widget.accentColor
          : currentWidget.accentColor || "#2563EB",
      allowedDomains:
        widget?.allowedDomains !== undefined
          ? widget.allowedDomains
          : currentWidget.allowedDomains || [],
      knowledgeOwnerId: currentWidget.knowledgeOwnerId || actorId,
    };
  }

  const settings = await AdminSettings.findOneAndUpdate(
    { key: "default" },
    { $set: update, $setOnInsert: { key: "default" } },
    { upsert: true, new: true }
  ).lean();

  await recordActivity({
    actorId,
    action: "settings.updated",
    targetType: "settings",
    targetId: "default",
    metadata: {
      ragEnabled: settings.ragEnabled,
      pricingCount: settings.modelPricing?.length || 0,
      widgetEnabled: settings.widget?.enabled,
    },
  });

  return settings;
}

async function listPayments(query = {}) {
  assertDatabaseReady();
  const { page, limit, skip } = parsePagination(query);

  const filter = {};
  if (query.status) {
    filter.status = query.status;
  }
  if (query.search) {
    const regex = new RegExp(sanitizeRegex(query.search.trim()), "i");
    filter.$or = [{ referenceId: regex }, { utrNumber: regex }];
  }

  const [items, total] = await Promise.all([
    PaymentRequest.find(filter)
      .populate("userId", "name email")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PaymentRequest.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

async function reviewPayment({ actorId, paymentId, action, rejectionReason = "" }) {
  assertDatabaseReady();
  const payment = await PaymentRequest.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, "Payment request not found.", "PAYMENT_NOT_FOUND");
  }
  if (payment.status !== "pending_verification") {
    throw new ApiError(
      400,
      `Payment has already been processed (${payment.status}).`,
      "PAYMENT_ALREADY_PROCESSED"
    );
  }

  payment.reviewedBy = actorId;
  payment.reviewedAt = new Date();

  if (action === "approve") {
    payment.status = "approved";
    payment.rejectionReason = null;
    await payment.save();

    const now = new Date();
    await Workspace.findByIdAndUpdate(payment.workspaceId, {
      $set: {
        plan: payment.planId,
        subscriptionStatus: "active",
        billingProvider: "qr_upi",
        cancelAtPeriodEnd: false,
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  } else {
    payment.status = "rejected";
    payment.rejectionReason =
      String(rejectionReason || "").trim().slice(0, 300) ||
      "Payment UTR could not be verified.";
    await payment.save();
  }

  await recordActivity({
    actorId,
    action: `payment.${action}d`,
    targetType: "payment",
    targetId: String(payment._id),
    metadata: {
      referenceId: payment.referenceId,
      planId: payment.planId,
      utrNumber: payment.utrNumber,
    },
  });

  return PaymentRequest.findById(paymentId)
    .populate("userId", "name email")
    .populate("reviewedBy", "name email")
    .lean();
}

module.exports = {
  getDashboard,
  listUsers,
  getUserDetails,
  updateUserStatus,
  updateUserRole,
  listConversations,
  getConversationDetails,
  updateConversationHandoff,
  sendAgentReply,
  deleteConversation,
  deleteConversationMessage,
  listTickets,
  getTicketDetails,
  updateTicket,
  deleteTicket,
  addTicketInternalNote,
  listKnowledgeDocuments,
  retryKnowledgeDocument,
  deleteKnowledgeDocument,
  getAnalytics,
  listActivityLogs,
  getSettings,
  updateSettings,
  listPayments,
  reviewPayment,
};
