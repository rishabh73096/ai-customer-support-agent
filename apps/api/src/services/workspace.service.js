const crypto = require("crypto");
const mongoose = require("mongoose");
const QRCode = require("qrcode");
const env = require("../config/env");
const { isDatabaseConnected } = require("../config/db");
const { getPlanConfig, listPlanConfigs } = require("../config/plans");
const Workspace = require("../models/Workspace");
const User = require("../models/User");
const KnowledgeDocument = require("../models/KnowledgeDocument");
const AiUsageLog = require("../models/AiUsageLog");
const PaymentRequest = require("../models/PaymentRequest");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const ApiError = require("../utils/ApiError");

function assertDatabaseReady() {
  if (!isDatabaseConnected()) {
    throw new ApiError(
      503,
      "Database service is currently unavailable.",
      "DATABASE_UNAVAILABLE"
    );
  }
}

function generatePublicKey() {
  return `risho_pk_${crypto.randomBytes(16).toString("hex")}`;
}

function buildUpiUri({ upiId, payeeName, amountInr, referenceId, planName }) {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: String(amountInr),
    cu: "INR",
    tn: `Risho ${planName} (${referenceId})`,
  });
  return `upi://pay?${params.toString()}`;
}

async function resolveWorkspaceContext(userId) {
  assertDatabaseReady();
  let workspace = await Workspace.findOne({ ownerId: userId });
  let isOwner = true;
  let memberRole = "owner";

  if (!workspace) {
    workspace = await Workspace.findOne({
      members: { $elemMatch: { userId, status: "active" } },
    });
    if (workspace) {
      isOwner = false;
      const memberEntry = (workspace.members || []).find(
        (m) => String(m.userId) === String(userId) && m.status === "active"
      );
      memberRole = memberEntry?.role || "support_agent";
    }
  }

  if (!workspace) {
    const user = await User.findById(userId).select("name").lean();
    workspace = await Workspace.create({
      ownerId: userId,
      name: user?.name ? `${user.name}'s Workspace` : "My Workspace",
      plan: "free",
      subscriptionStatus: "active",
      billingProvider: "none",
      seatsUsed: 1,
      members: [],
      widget: {
        enabled: true,
        publicKey: generatePublicKey(),
        brandName: "Risho Support",
        welcomeMessage: "Hi! How can we help you today?",
        accentColor: "#2563EB",
        allowedDomains: [],
      },
    });
  }

  return {
    workspace,
    ownerId: workspace.ownerId,
    isOwner,
    memberRole,
  };
}

async function getOrCreateWorkspace(userId) {
  const { workspace } = await resolveWorkspaceContext(userId);
  return workspace;
}

async function requireWorkspaceOwner(userId) {
  const ctx = await resolveWorkspaceContext(userId);
  if (!ctx.isOwner) {
    throw new ApiError(
      403,
      "Only the workspace owner can manage billing, widget keys, or team seats.",
      "WORKSPACE_OWNER_REQUIRED"
    );
  }
  return ctx.workspace;
}

async function getWorkspaceOverview(userId) {
  const { workspace, ownerId, isOwner, memberRole } =
    await resolveWorkspaceContext(userId);
  const plan = getPlanConfig(workspace.plan);

  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);
  const periodStart =
    workspace.currentPeriodStart && workspace.currentPeriodStart > startOfMonth
      ? workspace.currentPeriodStart
      : startOfMonth;

  const objectOwnerId =
    typeof ownerId === "string" && mongoose.Types.ObjectId.isValid(ownerId)
      ? new mongoose.Types.ObjectId(ownerId)
      : ownerId;

  const [documentsUsed, usageAgg, payments] = await Promise.all([
    KnowledgeDocument.countDocuments({ userId: objectOwnerId }),
    AiUsageLog.aggregate([
      {
        $match: {
          userId: objectOwnerId,
          createdAt: { $gte: periodStart },
        },
      },
      {
        $group: {
          _id: null,
          messages: { $sum: 1 },
          tokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
        },
      },
    ]),
    isOwner
      ? PaymentRequest.find({ userId: objectOwnerId })
          .sort({ createdAt: -1 })
          .limit(10)
          .lean()
      : Promise.resolve([]),
  ]);

  const usage = usageAgg[0] || { messages: 0, tokens: 0 };
  const seatsUsed = 1 + (workspace.members?.length || 0);

  return {
    workspace: workspace.toObject(),
    isOwner,
    memberRole,
    plan,
    plans: listPlanConfigs(),
    payments,
    usage: {
      documentsUsed,
      monthlyMessagesUsed: usage.messages || 0,
      monthlyTokensUsed: usage.tokens || 0,
      seatsUsed,
    },
  };
}

async function updateWorkspaceWidget(userId, payload) {
  const workspace = await requireWorkspaceOwner(userId);
  const plan = getPlanConfig(workspace.plan);

  const wantsCustomBrand =
    (payload.brandName !== undefined &&
      payload.brandName !== "Risho Support" &&
      payload.brandName !== workspace.widget.brandName) ||
    (payload.accentColor !== undefined &&
      payload.accentColor.toUpperCase() !== "#2563EB" &&
      payload.accentColor.toUpperCase() !==
        (workspace.widget.accentColor || "#2563EB").toUpperCase());

  if (wantsCustomBrand && !plan.limits.customBranding) {
    throw new ApiError(
      403,
      "Custom widget branding (brand name and accent color) requires Starter or Pro plan.",
      "PLAN_LIMIT_EXCEEDED"
    );
  }

  if (payload.enabled !== undefined) workspace.widget.enabled = payload.enabled;
  if (payload.welcomeMessage !== undefined) {
    workspace.widget.welcomeMessage = payload.welcomeMessage;
  }
  if (payload.allowedDomains !== undefined) {
    workspace.widget.allowedDomains = payload.allowedDomains;
  }
  if (payload.brandName !== undefined && plan.limits.customBranding) {
    workspace.widget.brandName = payload.brandName;
  }
  if (payload.accentColor !== undefined && plan.limits.customBranding) {
    workspace.widget.accentColor = payload.accentColor;
  }

  await workspace.save();
  return getWorkspaceOverview(userId);
}

async function regenerateWidgetKey(userId) {
  const workspace = await requireWorkspaceOwner(userId);
  workspace.widget.publicKey = generatePublicKey();
  await workspace.save();
  return getWorkspaceOverview(userId);
}

/*
 * Stripe & Razorpay Checkout/Webhook integrations are intentionally commented out
 * while QR / UPI manual verification is active.
 *
 * async function createStripeOrRazorpayCheckout({ userId, planId, provider }) { ... }
 * async function createBillingPortalSession(userId) { ... }
 * async function handleBillingWebhook({ rawBody, headers }) { ... }
 */

async function createQrPaymentRequest({ userId, planId }) {
  const workspace = await requireWorkspaceOwner(userId);
  const targetPlan = getPlanConfig(planId);

  if (targetPlan.id !== "starter" && targetPlan.id !== "pro") {
    throw new ApiError(400, "Invalid paid plan selected.", "INVALID_PLAN");
  }

  if (workspace.plan === targetPlan.id && workspace.subscriptionStatus === "active") {
    throw new ApiError(
      400,
      `You are already on the ${targetPlan.name} plan.`,
      "ALREADY_ON_PLAN"
    );
  }

  const existingPending = await PaymentRequest.findOne({
    userId,
    status: "pending_verification",
  }).lean();

  if (existingPending) {
    throw new ApiError(
      409,
      `Payment ${existingPending.referenceId} (UTR: ${existingPending.utrNumber}) is already awaiting admin verification.`,
      "PENDING_VERIFICATION_EXISTS"
    );
  }

  // Cancel any stale unsubmitted awaiting_payment requests for this user
  await PaymentRequest.updateMany(
    { userId, status: "awaiting_payment" },
    { $set: { status: "cancelled" } }
  );

  const referenceId = `PAY-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const upiId = env.upiId || "risho@upi";
  const amountInr = targetPlan.priceMonthlyInr;

  const payment = await PaymentRequest.create({
    workspaceId: workspace._id,
    userId,
    referenceId,
    planId: targetPlan.id,
    amountInr,
    upiId,
    status: "awaiting_payment",
  });

  const upiUri = buildUpiUri({
    upiId,
    payeeName: env.upiPayeeName || "Risho Support",
    amountInr,
    referenceId,
    planName: targetPlan.name,
  });

  const qrCodeDataUrl = await QRCode.toDataURL(upiUri, {
    width: 240,
    margin: 2,
  });

  return {
    payment: payment.toObject(),
    upiUri,
    qrCodeDataUrl,
    plan: targetPlan,
  };
}

async function submitQrPaymentUtr({ userId, referenceId, utrNumber }) {
  assertDatabaseReady();
  const normalizedUtr = String(utrNumber || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6,40}$/.test(normalizedUtr)) {
    throw new ApiError(
      400,
      "Enter a valid 6–40 character alphanumeric UTR / Transaction ID.",
      "INVALID_UTR"
    );
  }

  const payment = await PaymentRequest.findOne({ userId, referenceId });
  if (!payment) {
    throw new ApiError(404, "Payment request not found.", "PAYMENT_NOT_FOUND");
  }
  if (!["awaiting_payment", "rejected"].includes(payment.status)) {
    throw new ApiError(
      400,
      `Cannot submit UTR for payment in "${payment.status}" status.`,
      "INVALID_PAYMENT_STATE"
    );
  }

  const duplicateUtr = await PaymentRequest.findOne({
    utrNumber: normalizedUtr,
    _id: { $ne: payment._id },
  }).lean();

  if (duplicateUtr) {
    throw new ApiError(
      409,
      "This UTR / Transaction ID has already been submitted.",
      "DUPLICATE_UTR"
    );
  }

  payment.utrNumber = normalizedUtr;
  payment.status = "pending_verification";
  payment.submittedAt = new Date();
  payment.rejectionReason = null;
  await payment.save();

  return getWorkspaceOverview(userId);
}

async function cancelPaymentRequest({ userId, referenceId }) {
  assertDatabaseReady();
  const payment = await PaymentRequest.findOne({ userId, referenceId });
  if (!payment) {
    throw new ApiError(404, "Payment request not found.", "PAYMENT_NOT_FOUND");
  }
  if (!["awaiting_payment", "pending_verification"].includes(payment.status)) {
    throw new ApiError(
      400,
      "Only awaiting or pending payments can be cancelled.",
      "INVALID_PAYMENT_STATE"
    );
  }
  payment.status = "cancelled";
  await payment.save();
  return getWorkspaceOverview(userId);
}

async function downgradeToFree(userId) {
  const workspace = await requireWorkspaceOwner(userId);
  const freeLimits = getPlanConfig("free").limits;
  const seatsUsed = 1 + (workspace.members?.length || 0);

  if (seatsUsed > freeLimits.maxSeats) {
    throw new ApiError(
      400,
      `Remove extra team members (${seatsUsed}/${freeLimits.maxSeats} seats) before downgrading to Free.`,
      "SEATS_EXCEED_FREE_LIMIT"
    );
  }

  workspace.plan = "free";
  workspace.subscriptionStatus = "active";
  workspace.cancelAtPeriodEnd = false;
  workspace.widget.brandName = "Risho Support";
  workspace.widget.accentColor = "#2563EB";
  await workspace.save();
  return getWorkspaceOverview(userId);
}

async function cancelSubscription(userId) {
  const workspace = await getOrCreateWorkspace(userId);
  if (workspace.plan === "free") {
    throw new ApiError(400, "Free plan cannot be canceled.", "INVALID_PLAN_ACTION");
  }
  workspace.cancelAtPeriodEnd = true;
  await workspace.save();
  return getWorkspaceOverview(userId);
}

async function resumeSubscription(userId) {
  const workspace = await getOrCreateWorkspace(userId);
  workspace.cancelAtPeriodEnd = false;
  if (workspace.subscriptionStatus === "canceled") {
    workspace.subscriptionStatus = "active";
  }
  await workspace.save();
  return getWorkspaceOverview(userId);
}

async function inviteMember({ userId, email, role = "support_agent" }) {
  const workspace = await requireWorkspaceOwner(userId);
  const owner = await User.findById(userId).select("email").lean();
  const normalizedEmail = String(email || "").trim().toLowerCase();

  if (!normalizedEmail) {
    throw new ApiError(400, "Member email is required.", "VALIDATION_ERROR");
  }
  if (owner?.email && owner.email.toLowerCase() === normalizedEmail) {
    throw new ApiError(
      400,
      "You are already the workspace owner.",
      "CANNOT_INVITE_SELF"
    );
  }

  const alreadyInvited = (workspace.members || []).some(
    (m) => m.email.toLowerCase() === normalizedEmail
  );
  if (alreadyInvited) {
    throw new ApiError(
      409,
      "This email is already invited to your workspace.",
      "DUPLICATE_INVITE"
    );
  }

  const plan = getPlanConfig(workspace.plan);
  const currentSeats = 1 + (workspace.members?.length || 0);
  if (currentSeats >= plan.limits.maxSeats) {
    throw new ApiError(
      403,
      `Seat limit reached (${currentSeats}/${plan.limits.maxSeats} on ${plan.name} plan). Upgrade your plan to invite more team members.`,
      "PLAN_LIMIT_EXCEEDED"
    );
  }

  const existingUser = await User.findOne({ email: normalizedEmail })
    .select("_id")
    .lean();

  workspace.members.push({
    userId: existingUser?._id || null,
    email: normalizedEmail,
    role,
    status: existingUser ? "active" : "pending",
    invitedAt: new Date(),
    joinedAt: existingUser ? new Date() : null,
  });
  workspace.seatsUsed = 1 + workspace.members.length;
  await workspace.save();

  return getWorkspaceOverview(userId);
}

async function removeMember({ userId, memberId }) {
  const workspace = await requireWorkspaceOwner(userId);
  const beforeCount = workspace.members.length;
  workspace.members = workspace.members.filter(
    (m) => String(m._id) !== String(memberId)
  );
  if (workspace.members.length === beforeCount) {
    throw new ApiError(404, "Team member not found.", "MEMBER_NOT_FOUND");
  }
  workspace.seatsUsed = 1 + workspace.members.length;
  await workspace.save();
  return getWorkspaceOverview(userId);
}

async function listWidgetConversations(userId, query = {}) {
  const { ownerId } = await resolveWorkspaceContext(userId);
  const filter = { widgetOwnerId: ownerId, source: "widget" };
  if (query.status) {
    filter.status = query.status;
  }
  const items = await Conversation.find(filter)
    .populate("assignedAgent", "name email")
    .sort({ lastMessageAt: -1 })
    .limit(50)
    .lean();
  return items;
}

async function getWidgetConversationDetails(userId, conversationId) {
  const { ownerId } = await resolveWorkspaceContext(userId);
  const conversation = await Conversation.findOne({
    _id: conversationId,
    widgetOwnerId: ownerId,
    source: "widget",
  })
    .populate("assignedAgent", "name email")
    .lean();
  if (!conversation) {
    throw new ApiError(404, "Widget conversation not found.", "CONVERSATION_NOT_FOUND");
  }
  const messages = await Message.find({ conversationId: conversation._id })
    .sort({ createdAt: 1 })
    .lean();
  return { ...conversation, messages };
}

async function updateWidgetConversationHandoff({ userId, conversationId, action }) {
  const { ownerId } = await resolveWorkspaceContext(userId);
  const conversation = await Conversation.findOne({
    _id: conversationId,
    widgetOwnerId: ownerId,
    source: "widget",
  });
  if (!conversation) {
    throw new ApiError(404, "Widget conversation not found.", "CONVERSATION_NOT_FOUND");
  }

  if (action === "take_over") {
    conversation.status = "agent_assigned";
    conversation.assignedAgent = userId;
  } else if (action === "return_to_ai") {
    conversation.status = "active";
    conversation.assignedAgent = null;
  } else if (action === "close") {
    conversation.status = "closed";
  }

  conversation.lastMessageAt = new Date();
  await conversation.save();
  return getWidgetConversationDetails(userId, conversationId);
}

async function sendWidgetAgentReply({ userId, actorName, conversationId, content }) {
  const { ownerId } = await resolveWorkspaceContext(userId);
  const conversation = await Conversation.findOne({
    _id: conversationId,
    widgetOwnerId: ownerId,
    source: "widget",
  });
  if (!conversation) {
    throw new ApiError(404, "Widget conversation not found.", "CONVERSATION_NOT_FOUND");
  }

  const trimmed = String(content || "").trim();
  if (!trimmed) {
    throw new ApiError(400, "Reply content cannot be empty.", "VALIDATION_ERROR");
  }

  const message = await Message.create({
    userId: null,
    conversationId: conversation._id,
    role: "agent",
    senderName: actorName || "Support Agent",
    content: trimmed,
    status: "completed",
  });

  conversation.status = "agent_assigned";
  conversation.assignedAgent = userId;
  conversation.lastMessageAt = message.createdAt || new Date();
  await conversation.save();

  const updated = await getWidgetConversationDetails(userId, conversationId);
  return { conversation: updated, message: message.toObject() };
}

module.exports = {
  resolveWorkspaceContext,
  getOrCreateWorkspace,
  getWorkspaceOverview,
  updateWorkspaceWidget,
  regenerateWidgetKey,
  createQrPaymentRequest,
  submitQrPaymentUtr,
  cancelPaymentRequest,
  downgradeToFree,
  cancelSubscription,
  resumeSubscription,
  inviteMember,
  removeMember,
  listWidgetConversations,
  getWidgetConversationDetails,
  updateWidgetConversationHandoff,
  sendWidgetAgentReply,
};
