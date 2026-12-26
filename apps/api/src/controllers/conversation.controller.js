const conversationService = require("../services/conversation.service");

async function list(req, res, next) {
  try {
    const data = await conversationService.listConversations({
      userId: req.user.id,
      ...req.validatedQuery,
    });
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const data = await conversationService.getConversationById(
      req.params.id,
      req.user.id
    );
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const data = await conversationService.deleteConversation(
      req.params.id,
      req.user.id
    );
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function requestHandoff(req, res, next) {
  try {
    const data = await conversationService.requestHandoff(
      req.params.id,
      req.user.id,
      req.validatedBody?.reason || ""
    );
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  list,
  getById,
  remove,
  requestHandoff,
};
