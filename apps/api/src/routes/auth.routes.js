const express = require("express");
const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authRateLimiter, refreshRateLimiter } = require("../middleware/rateLimiter");
const { validateTrustedOrigin } = require("../middleware/validateOrigin");
const {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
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

router.post(
  "/refresh",
  validateTrustedOrigin,
  refreshRateLimiter,
  authController.refresh
);
router.post("/logout", validateTrustedOrigin, authController.logout);
router.post(
  "/forgot-password",
  authRateLimiter,
  validateBody(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  "/reset-password",
  authRateLimiter,
  validateBody(resetPasswordSchema),
  authController.resetPassword
);
router.get("/me", authenticate, authController.me);

module.exports = router;
