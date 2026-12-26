const adminService = require("../services/admin/admin.service");

async function getDashboard(req, res, next) {
  try {
    const data = await adminService.getDashboard(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const data = await adminService.listUsers(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getUserDetails(req, res, next) {
  try {
    const data = await adminService.getUserDetails(req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const data = await adminService.updateUserStatus({
      actorId: req.user.id,
      targetUserId: req.params.id,
      isActive: req.validatedBody.isActive,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const data = await adminService.updateUserRole({
      actorId: req.user.id,
      targetUserId: req.params.id,
      role: req.validatedBody.role,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function listConversations(req, res, next) {
  try {
    const data = await adminService.listConversations(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getConversationDetails(req, res, next) {
  try {
    const data = await adminService.getConversationDetails(req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateConversationHandoff(req, res, next) {
  try {
    const data = await adminService.updateConversationHandoff({
      actorId: req.user.id,
      conversationId: req.params.id,
      action: req.validatedBody.action,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function sendAgentReply(req, res, next) {
  try {
    const data = await adminService.sendAgentReply({
      actorId: req.user.id,
      actorName: req.user.name,
      conversationId: req.params.id,
      content: req.validatedBody.content,
    });
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteConversation(req, res, next) {
  try {
    const data = await adminService.deleteConversation({
      actorId: req.user.id,
      conversationId: req.params.id,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteConversationMessage(req, res, next) {
  try {
    const data = await adminService.deleteConversationMessage({
      actorId: req.user.id,
      conversationId: req.params.id,
      messageId: req.params.messageId,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteTicket(req, res, next) {
  try {
    const data = await adminService.deleteTicket({
      actorId: req.user.id,
      ticketId: req.params.id,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function listTickets(req, res, next) {
  try {
    const data = await adminService.listTickets(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getTicketDetails(req, res, next) {
  try {
    const data = await adminService.getTicketDetails(req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateTicket(req, res, next) {
  try {
    const data = await adminService.updateTicket({
      actorId: req.user.id,
      id: req.params.id,
      ...req.validatedBody,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function addTicketNote(req, res, next) {
  try {
    const data = await adminService.addTicketInternalNote({
      actorId: req.user.id,
      actorName: req.user.name,
      id: req.params.id,
      content: req.validatedBody.content,
    });
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function listKnowledge(req, res, next) {
  try {
    const data = await adminService.listKnowledgeDocuments(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function retryKnowledge(req, res, next) {
  try {
    const data = await adminService.retryKnowledgeDocument({
      actorId: req.user.id,
      id: req.params.id,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteKnowledge(req, res, next) {
  try {
    const data = await adminService.deleteKnowledgeDocument({
      actorId: req.user.id,
      id: req.params.id,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getAnalytics(req, res, next) {
  try {
    const data = await adminService.getAnalytics(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function listActivityLogs(req, res, next) {
  try {
    const data = await adminService.listActivityLogs(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getSettings(req, res, next) {
  try {
    const data = await adminService.getSettings();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const data = await adminService.updateSettings({
      actorId: req.user.id,
      ...req.validatedBody,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function listPayments(req, res, next) {
  try {
    const data = await adminService.listPayments(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function reviewPayment(req, res, next) {
  try {
    const data = await adminService.reviewPayment({
      actorId: req.user.id,
      paymentId: req.params.id,
      action: req.validatedBody.action,
      rejectionReason: req.validatedBody.rejectionReason,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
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
  addTicketNote,
  listKnowledge,
  retryKnowledge,
  deleteKnowledge,
  getAnalytics,
  listActivityLogs,
  getSettings,
  updateSettings,
  listPayments,
  reviewPayment,
};
