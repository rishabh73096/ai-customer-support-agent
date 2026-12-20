const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const adminController = require("../controllers/admin.controller");
const { authenticate, requireRoles } = require("../middleware/auth.middleware");
const { apiRateLimiter } = require("../middleware/rateLimiter");
const { validateBody, validateObjectId } = require("../middleware/validate");
const { handleSpreadsheetUpload } = require("../middleware/upload");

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

// Orders (view for admin + support_agent; import/delete for admin only)
router.get(
  "/orders",
  requireRoles("admin", "support_agent"),
  adminController.listOrders
);
router.post(
  "/orders/import",
  requireRoles("admin"),
  handleSpreadsheetUpload,
  adminController.importOrders
);
router.delete(
  "/orders/:id",
  requireRoles("admin"),
  validateObjectId("id"),
  adminController.deleteOrder
);

module.exports = router;
