const express = require("express");
const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authRateLimiter } = require("../middleware/rateLimiter");
const {
  loginSchema,
  registerSchema,
  validateBody,
} = require("../middleware/validate");

const router = express.Router();

router.post(
  "/register",
  authRateLimiter,
  validateBody(registerSchema),
  authController.register
);

router.post(
  "/login",
  authRateLimiter,
  validateBody(loginSchema),
  authController.login
);

router.post("/refresh", authRateLimiter, authController.refresh);
router.post("/logout", authController.logout);
router.get("/me", authenticate, authController.me);

module.exports = router;
