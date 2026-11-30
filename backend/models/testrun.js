const mongoose = require("mongoose");

const testResultSchema = new mongoose.Schema({
  name: String,
  status: {
    type: String,
    enum: ["passed", "failed", "skipped", "error"],
  },
  duration: Number,
  error: String,
});

const testRunSchema = new mongoose.Schema({
  review: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Review",
    required: true,
  },
  status: {
    type: String,
    enum: ["pending", "running", "completed", "failed"],
    default: "pending",
  },
  results: [testResultSchema],
  passed: { type: Number, default: 0 },
  failed: { type: Number, default: 0 },
  skipped: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  duration: Number,
  output: String,
  error: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("TestRun", testRunSchema);