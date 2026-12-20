const express = require("express");
const chatController = require("../controllers/chat.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { chatRateLimiter } = require("../middleware/rateLimiter");
const { chatMessageSchema, validateBody } = require("../middleware/validate");

const router = express.Router();

router.use(authenticate);

router.post(
  "/message",
  chatRateLimiter,
  validateBody(chatMessageSchema),
  chatController.postMessage
);

router.post(
  "/stream",
  chatRateLimiter,
  validateBody(chatMessageSchema),
  chatController.streamMessage
);

module.exports = router;
