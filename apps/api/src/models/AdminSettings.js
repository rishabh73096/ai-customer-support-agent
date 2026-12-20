const mongoose = require("mongoose");

const modelPriceSchema = new mongoose.Schema(
  {
    model: { type: String, required: true, trim: true },
    inputPer1M: { type: Number, required: true, min: 0 },
    outputPer1M: { type: Number, required: true, min: 0 },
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
