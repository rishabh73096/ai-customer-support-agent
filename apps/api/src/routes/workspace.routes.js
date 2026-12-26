const express = require("express");
const { z } = require("zod");
const workspaceController = require("../controllers/workspace.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { apiRateLimiter } = require("../middleware/rateLimiter");
const { validateBody, validateObjectId } = require("../middleware/validate");

const router = express.Router();

const updateWidgetSchema = z.object({
  enabled: z.boolean().optional(),
  brandName: z.string().trim().min(1).max(60).optional(),
  welcomeMessage: z.string().trim().min(1).max(240).optional(),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color.")
    .optional(),
  allowedDomains: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
});

const qrRequestSchema = z.object({
  planId: z.enum(["starter", "pro"]),
});

const qrSubmitSchema = z.object({
  referenceId: z.string().trim().min(4).max(40),
  utrNumber: z.string().trim().min(6).max(40),
});

const qrCancelSchema = z.object({
  referenceId: z.string().trim().min(4).max(40),
});

const inviteMemberSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(255),
  role: z.enum(["support_agent", "member"]).optional().default("support_agent"),
});

const widgetHandoffSchema = z.object({
  action: z.enum(["take_over", "return_to_ai", "close"]),
});

const widgetReplySchema = z.object({
  content: z
    .string({ required_error: "Reply content is required." })
    .trim()
    .min(1, "Reply cannot be empty.")
    .max(4000, "Reply must not exceed 4000 characters."),
});

router.use(authenticate);
router.use(apiRateLimiter);

router.get("/", workspaceController.getOverview);
router.patch("/widget", validateBody(updateWidgetSchema), workspaceController.updateWidget);
router.post("/widget/regenerate-key", workspaceController.regenerateWidgetKey);

// QR / UPI Billing routes
router.post(
  "/billing/qr-request",
  validateBody(qrRequestSchema),
  workspaceController.createQrRequest
);
router.post(
  "/billing/qr-submit",
  validateBody(qrSubmitSchema),
  workspaceController.submitQrUtr
);
router.post(
  "/billing/qr-cancel",
  validateBody(qrCancelSchema),
  workspaceController.cancelQrPayment
);
router.post("/billing/downgrade", workspaceController.downgradeToFree);
router.post("/billing/cancel", workspaceController.cancelSubscription);
router.post("/billing/resume", workspaceController.resumeSubscription);

// Team / Seat management
router.post(
  "/members/invite",
  validateBody(inviteMemberSchema),
  workspaceController.inviteMember
);
router.delete(
  "/members/:memberId",
  validateObjectId("memberId"),
  workspaceController.removeMember
);

// Workspace Widget Inbox (owner + active workspace teammates)
router.get("/widget/conversations", workspaceController.listWidgetConversations);
router.get(
  "/widget/conversations/:id",
  validateObjectId("id"),
  workspaceController.getWidgetConversationDetails
);
router.patch(
  "/widget/conversations/:id/handoff",
  validateObjectId("id"),
  validateBody(widgetHandoffSchema),
  workspaceController.updateWidgetConversationHandoff
);
router.post(
  "/widget/conversations/:id/reply",
  validateObjectId("id"),
  validateBody(widgetReplySchema),
  workspaceController.sendWidgetAgentReply
);

module.exports = router;
