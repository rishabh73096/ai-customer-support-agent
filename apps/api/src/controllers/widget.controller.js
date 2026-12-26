const widgetService = require("../services/widget.service");

async function getConfig(req, res, next) {
  try {
    const data = await widgetService.getPublicConfig({
      key: req.query.key,
      origin: req.headers.origin,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function sendMessage(req, res, next) {
  try {
    const data = await widgetService.sendWidgetMessage({
      ...req.validatedBody,
      origin: req.headers.origin,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getConversation(req, res, next) {
  try {
    const data = await widgetService.getWidgetConversation({
      key: req.query.key,
      visitorId: req.query.visitorId,
      conversationId: req.params.id,
      origin: req.headers.origin,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function requestHandoff(req, res, next) {
  try {
    const data = await widgetService.requestWidgetHandoff({
      key: req.validatedBody.key,
      visitorId: req.validatedBody.visitorId,
      reason: req.validatedBody.reason,
      conversationId: req.params.id,
      origin: req.headers.origin,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getConfig,
  sendMessage,
  getConversation,
  requestHandoff,
};
