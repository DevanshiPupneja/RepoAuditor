const mongoose = require("mongoose");

const apiUsageSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  date: {
    type: Date,
    default: Date.now,
  },
  model: String,
  calls: { type: Number, default: 0 },
  tokensIn: { type: Number, default: 0 },
  tokensOut: { type: Number, default: 0 },
  estimatedCost: { type: Number, default: 0 },
});

// Compound index for efficient date-range queries
apiUsageSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model("APIUsage", apiUsageSchema);