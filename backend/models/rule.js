const mongoose = require("mongoose");

const ruleSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  description: String,
  pattern: {
    type: String,
    required: true,
  },
  severity: {
    type: String,
    enum: ["info", "low", "medium", "high", "critical"],
    default: "medium",
  },
  category: {
    type: String,
    enum: ["quality", "bug", "security", "test"],
    default: "quality",
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Rule", ruleSchema);