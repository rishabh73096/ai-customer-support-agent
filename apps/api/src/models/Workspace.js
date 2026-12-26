const mongoose = require("mongoose");

const workspaceMemberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 255,
    },
    role: {
      type: String,
      enum: ["support_agent", "member"],
      default: "support_agent",
    },
    status: {
      type: String,
      enum: ["pending", "active"],
      default: "pending",
    },
    invitedAt: {
      type: Date,
      default: Date.now,
    },
    joinedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: true }
);

const workspaceWidgetSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    publicKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    brandName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "Risho Support",
    },
    welcomeMessage: {
      type: String,
      trim: true,
      maxlength: 240,
      default: "Hi! How can we help you today?",
    },
    accentColor: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "#2563EB",
    },
    allowedDomains: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const workspaceSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "My Workspace",
    },
    plan: {
      type: String,
      enum: ["free", "starter", "pro"],
      default: "free",
      index: true,
    },
    subscriptionStatus: {
      type: String,
      enum: ["active", "trialing", "past_due", "canceled"],
      default: "active",
      index: true,
    },
    billingProvider: {
      type: String,
      enum: ["none", "qr_upi", "stripe", "razorpay", "demo"],
      default: "none",
    },
    stripeCustomerId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    stripeSubscriptionId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    razorpayCustomerId: {
      type: String,
      trim: true,
      default: null,
    },
    razorpaySubscriptionId: {
      type: String,
      trim: true,
      default: null,
    },
    currentPeriodStart: {
      type: Date,
      default: () => new Date(),
    },
    currentPeriodEnd: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },
    seatsUsed: {
      type: Number,
      default: 1,
      min: 1,
    },
    members: {
      type: [workspaceMemberSchema],
      default: [],
    },
    widget: {
      type: workspaceWidgetSchema,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports =
  mongoose.models.Workspace || mongoose.model("Workspace", workspaceSchema);
