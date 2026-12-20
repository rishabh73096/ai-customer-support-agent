const express = require("express");
const conversationController = require("../controllers/conversation.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { apiRateLimiter } = require("../middleware/rateLimiter");
const {
  listConversationsQuerySchema,
  validateObjectId,
  validateQuery,
} = require("../middleware/validate");

const router = express.Router();

router.use(authenticate);
router.use(apiRateLimiter);

router.get(
  "/",
  validateQuery(listConversationsQuerySchema),
  conversationController.list
);
router.get("/:id", validateObjectId("id"), conversationController.getById);
router.delete("/:id", validateObjectId("id"), conversationController.remove);

module.exports = router;
