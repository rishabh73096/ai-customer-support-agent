const mongoose = require("mongoose");

const modelPriceSchema = new mongoose.Schema(
  {
    model: { type: String, required: true, trim: true },
    inputPer1M: { type: Number, required: true, min: 0 },
    outputPer1M: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const widgetSettingsSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    publicKey: { type: String, trim: true, default: "" },
    brandName: { type: String, trim: true, maxlength: 60, default: "Risho Support" },
    welcomeMessage: {
      type: String,
      trim: true,
      maxlength: 240,
      default: "Hi! How can we help you today?",
    },
    accentColor: { type: String, trim: true, maxlength: 20, default: "#2563EB" },
    allowedDomains: { type: [String], default: [] },
    knowledgeOwnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { _id: false }
);

const adminSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "default",
    },
    modelPricing: {
      type: [modelPriceSchema],
      default: [],
    },
    ragEnabled: {
      type: Boolean,
      default: true,
    },
    widget: {
      type: widgetSettingsSchema,
      default: () => ({}),
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports =
  mongoose.models.AdminSettings ||
  mongoose.model("AdminSettings", adminSettingsSchema);
