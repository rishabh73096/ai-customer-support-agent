const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 255,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["customer", "support_agent", "admin", "user"],
      default: "customer",
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isProtectedAdmin: {
      type: Boolean,
      default: false,
    },
    resetOtpHash: {
      type: String,
      default: null,
      select: false,
    },
    resetOtpExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ createdAt: -1 });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
