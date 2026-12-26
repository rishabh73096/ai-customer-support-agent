const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const adminController = require("../controllers/admin.controller");
const { authenticate, requireRoles } = require("../middleware/auth.middleware");
const { apiRateLimiter } = require("../middleware/rateLimiter");
const { validateBody, validateObjectId } = require("../middleware/validate");

const router = express.Router();

const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

const updateUserRoleSchema = z.object({
  role: z.enum(["customer", "support_agent"]),
});

const updateTicketSchema = z.object({
  status: z
    .enum([
      "open",
      "in_progress",
      "waiting_for_customer",
      "resolved",
      "closed",
    ])
    .optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  assignedTo: z
    .union([
      z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), {
        message: "Invalid assignee ID.",
      }),
      z.literal(""),
      z.null(),
    ])
    .optional(),
});

const ticketNoteSchema = z.object({
  content: z
    .string({ required_error: "Note content is required." })
    .trim()
    .min(1, "Note cannot be empty.")
    .max(2000, "Note must not exceed 2000 characters."),
});

const updateSettingsSchema = z.object({
  ragEnabled: z.boolean().optional(),
  regenerateWidgetKey: z.boolean().optional(),
  widget: z
    .object({
      enabled: z.boolean().optional(),
      brandName: z.string().trim().min(1).max(60).optional(),
      welcomeMessage: z.string().trim().min(1).max(240).optional(),
      accentColor: z
        .string()
        .trim()
        .regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color.")
        .optional(),
      allowedDomains: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
    })
    .optional(),
  modelPricing: z
    .array(
      z.object({
        model: z.string().trim().min(1),
        inputPer1M: z.number().min(0),
        outputPer1M: z.number().min(0),
      })
    )
    .optional(),
});

const conversationHandoffSchema = z.object({
  action: z.enum(["take_over", "return_to_ai", "close"]),
});

const agentReplySchema = z.object({
  content: z
    .string({ required_error: "Reply content is required." })
    .trim()
    .min(1, "Reply cannot be empty.")
    .max(4000, "Reply must not exceed 4000 characters."),
});

const reviewPaymentSchema = z.object({
  action: z.enum(["approve", "reject"]),
  rejectionReason: z.string().trim().max(300).optional(),
});

router.use(authenticate);
router.use(apiRateLimiter);

// Dashboard (admin + support_agent)
router.get(
  "/dashboard",
  requireRoles("admin", "support_agent"),
  adminController.getDashboard
);

// Users (admin only)
router.get("/users", requireRoles("admin"), adminController.listUsers);
router.get(
  "/users/:id",
  requireRoles("admin"),
  validateObjectId("id"),
  adminController.getUserDetails
);
router.patch(
  "/users/:id/status",
  requireRoles("admin"),
  validateObjectId("id"),
  validateBody(updateUserStatusSchema),
  adminController.updateUserStatus
);
router.patch(
  "/users/:id/role",
  requireRoles("admin"),
  validateObjectId("id"),
  validateBody(updateUserRoleSchema),
  adminController.updateUserRole
);

// Conversations (view for admin + support_agent; delete for admin only)
router.get(
  "/conversations",
  requireRoles("admin", "support_agent"),
  adminController.listConversations
);
router.get(
  "/conversations/:id",
  requireRoles("admin", "support_agent"),
  validateObjectId("id"),
  adminController.getConversationDetails
);
router.patch(
  "/conversations/:id/handoff",
  requireRoles("admin", "support_agent"),
  validateObjectId("id"),
  validateBody(conversationHandoffSchema),
  adminController.updateConversationHandoff
);
router.post(
  "/conversations/:id/reply",
  requireRoles("admin", "support_agent"),
  validateObjectId("id"),
  validateBody(agentReplySchema),
  adminController.sendAgentReply
);
router.delete(
  "/conversations/:id",
  requireRoles("admin"),
  validateObjectId("id"),
  adminController.deleteConversation
);
router.delete(
  "/conversations/:id/messages/:messageId",
  requireRoles("admin"),
  validateObjectId("id"),
  validateObjectId("messageId"),
  adminController.deleteConversationMessage
);

// Support Tickets (admin + support_agent)
router.get(
  "/tickets",
  requireRoles("admin", "support_agent"),
  adminController.listTickets
);
router.get(
  "/tickets/:id",
  requireRoles("admin", "support_agent"),
  validateObjectId("id"),
  adminController.getTicketDetails
);
router.patch(
  "/tickets/:id",
  requireRoles("admin", "support_agent"),
  validateObjectId("id"),
  validateBody(updateTicketSchema),
  adminController.updateTicket
);
router.post(
  "/tickets/:id/notes",
  requireRoles("admin", "support_agent"),
  validateObjectId("id"),
  validateBody(ticketNoteSchema),
  adminController.addTicketNote
);
router.delete(
  "/tickets/:id",
  requireRoles("admin"),
  validateObjectId("id"),
  adminController.deleteTicket
);

// Knowledge Base (view for admin + support_agent; retry/delete for admin only)
router.get(
  "/knowledge",
  requireRoles("admin", "support_agent"),
  adminController.listKnowledge
);
router.post(
  "/knowledge/:id/retry",
  requireRoles("admin"),
  validateObjectId("id"),
  adminController.retryKnowledge
);
router.delete(
  "/knowledge/:id",
  requireRoles("admin"),
  validateObjectId("id"),
  adminController.deleteKnowledge
);

// Analytics, Activity Logs, Settings (admin only)
router.get("/analytics", requireRoles("admin"), adminController.getAnalytics);
router.get(
  "/activity-logs",
  requireRoles("admin"),
  adminController.listActivityLogs
);
router.get("/settings", requireRoles("admin"), adminController.getSettings);
router.patch(
  "/settings",
  requireRoles("admin"),
  validateBody(updateSettingsSchema),
  adminController.updateSettings
);

// QR Payments Verification (admin only)
router.get("/payments", requireRoles("admin"), adminController.listPayments);
router.patch(
  "/payments/:id/review",
  requireRoles("admin"),
  validateObjectId("id"),
  validateBody(reviewPaymentSchema),
  adminController.reviewPayment
);

module.exports = router;
