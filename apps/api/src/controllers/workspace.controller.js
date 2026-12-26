const workspaceService = require("../services/workspace.service");

async function getOverview(req, res, next) {
  try {
    const data = await workspaceService.getWorkspaceOverview(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateWidget(req, res, next) {
  try {
    const data = await workspaceService.updateWorkspaceWidget(
      req.user.id,
      req.validatedBody
    );
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function regenerateWidgetKey(req, res, next) {
  try {
    const data = await workspaceService.regenerateWidgetKey(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function createQrRequest(req, res, next) {
  try {
    const data = await workspaceService.createQrPaymentRequest({
      userId: req.user.id,
      planId: req.validatedBody.planId,
    });
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function submitQrUtr(req, res, next) {
  try {
    const data = await workspaceService.submitQrPaymentUtr({
      userId: req.user.id,
      referenceId: req.validatedBody.referenceId,
      utrNumber: req.validatedBody.utrNumber,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function cancelQrPayment(req, res, next) {
  try {
    const data = await workspaceService.cancelPaymentRequest({
      userId: req.user.id,
      referenceId: req.validatedBody.referenceId,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function downgradeToFree(req, res, next) {
  try {
    const data = await workspaceService.downgradeToFree(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function cancelSubscription(req, res, next) {
  try {
    const data = await workspaceService.cancelSubscription(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function resumeSubscription(req, res, next) {
  try {
    const data = await workspaceService.resumeSubscription(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function inviteMember(req, res, next) {
  try {
    const data = await workspaceService.inviteMember({
      userId: req.user.id,
      email: req.validatedBody.email,
      role: req.validatedBody.role,
    });
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function removeMember(req, res, next) {
  try {
    const data = await workspaceService.removeMember({
      userId: req.user.id,
      memberId: req.params.memberId,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function listWidgetConversations(req, res, next) {
  try {
    const data = await workspaceService.listWidgetConversations(
      req.user.id,
      req.query
    );
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getWidgetConversationDetails(req, res, next) {
  try {
    const data = await workspaceService.getWidgetConversationDetails(
      req.user.id,
      req.params.id
    );
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateWidgetConversationHandoff(req, res, next) {
  try {
    const data = await workspaceService.updateWidgetConversationHandoff({
      userId: req.user.id,
      conversationId: req.params.id,
      action: req.validatedBody.action,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function sendWidgetAgentReply(req, res, next) {
  try {
    const data = await workspaceService.sendWidgetAgentReply({
      userId: req.user.id,
      actorName: req.user.name,
      conversationId: req.params.id,
      content: req.validatedBody.content,
    });
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getOverview,
  updateWidget,
  regenerateWidgetKey,
  createQrRequest,
  submitQrUtr,
  cancelQrPayment,
  downgradeToFree,
  cancelSubscription,
  resumeSubscription,
  inviteMember,
  removeMember,
  listWidgetConversations,
  getWidgetConversationDetails,
  updateWidgetConversationHandoff,
  sendWidgetAgentReply,
};
