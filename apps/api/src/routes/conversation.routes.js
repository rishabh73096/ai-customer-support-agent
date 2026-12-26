const express = require("express");
const { z } = require("zod");
const conversationController = require("../controllers/conversation.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { apiRateLimiter } = require("../middleware/rateLimiter");
const {
  listConversationsQuerySchema,
  validateBody,
  validateObjectId,
  validateQuery,
} = require("../middleware/validate");

const router = express.Router();

const handoffSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

router.use(authenticate);
router.use(apiRateLimiter);

router.get(
  "/",
  validateQuery(listConversationsQuerySchema),
  conversationController.list
);
router.get("/:id", validateObjectId("id"), conversationController.getById);
router.post(
  "/:id/handoff",
  validateObjectId("id"),
  validateBody(handoffSchema),
  conversationController.requestHandoff
);
router.delete("/:id", validateObjectId("id"), conversationController.remove);

module.exports = router;
