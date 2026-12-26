const mongoose = require("mongoose");

const paymentRequestSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    referenceId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    planId: {
      type: String,
      enum: ["starter", "pro"],
      required: true,
    },
    amountInr: {
      type: Number,
      required: true,
      min: 1,
    },
    upiId: {
      type: String,
      required: true,
      trim: true,
    },
    utrNumber: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
      default: undefined,
    },
    status: {
      type: String,
      enum: ["awaiting_payment", "pending_verification", "approved", "rejected", "cancelled"],
      default: "awaiting_payment",
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentRequestSchema.index({ userId: 1, createdAt: -1 });
paymentRequestSchema.index({ status: 1, createdAt: -1 });

module.exports =
  mongoose.models.PaymentRequest ||
  mongoose.model("PaymentRequest", paymentRequestSchema);
