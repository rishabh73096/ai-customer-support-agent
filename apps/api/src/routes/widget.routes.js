const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const widgetController = require("../controllers/widget.controller");
const { apiRateLimiter } = require("../middleware/rateLimiter");
const { validateBody, validateObjectId } = require("../middleware/validate");

const router = express.Router();

const widgetChatSchema = z.object({
  key: z.string().trim().min(1, "Widget key is required."),
  visitorId: z.string().trim().min(4).max(120),
  conversationId: z
    .string()
    .trim()
    .refine((v) => mongoose.Types.ObjectId.isValid(v), "Invalid conversation ID.")
    .optional(),
  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(2000, "Message must not exceed 2000 characters."),
});

const widgetHandoffSchema = z.object({
  key: z.string().trim().min(1, "Widget key is required."),
  visitorId: z.string().trim().min(4).max(120),
  reason: z.string().trim().max(500).optional(),
});

router.use(apiRateLimiter);

router.get("/config", widgetController.getConfig);
router.post("/chat", validateBody(widgetChatSchema), widgetController.sendMessage);
router.get(
  "/conversations/:id",
  validateObjectId("id"),
  widgetController.getConversation
);
router.post(
  "/conversations/:id/handoff",
  validateObjectId("id"),
  validateBody(widgetHandoffSchema),
  widgetController.requestHandoff
);

module.exports = router;
