const mongoose = require("mongoose");

const agentResultSchema = new mongoose.Schema({
  agentName: {
    type: String,
    enum: ["quality", "bug", "security", "test"],
    required: true,
  },
  status: {
    type: String,
    enum: ["pending", "running", "completed", "error"],
    default: "pending",
  },
  score: {
    type: Number,
    min: 0,
    max: 100,
  },
  summary: String,
  findings: [
    {
      severity: {
        type: String,
        enum: ["info", "low", "medium", "high", "critical"],
      },
      title: String,
      description: String,
      line: Number,
      suggestion: String,
      file: String,
    },
  ],
  generatedTests: String,
  completedAt: Date,
});

const reviewSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  assignee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  agents: [agentResultSchema],
  overallScore: {
    type: Number,
    min: 0,
    max: 100,
  },
  overallSummary: String,
  projectAnalysis: String,
  model: {
    type: String,
    default: "",
  },
  previousReviewId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Review",
  },
  codeHash: String,
  coverageEstimate: {
    functionsFound: Number,
    functionsCovered: Number,
    percentage: Number,
  },
  dependencyFindings: [
    {
      package: String,
      version: String,
      severity: String,
      title: String,
      description: String,
      cve: String,
      fixedIn: String,
    },
  ],
  secretFindings: [
    {
      type: { type: String },
      file: String,
      line: Number,
      severity: String,
      suggestion: String,
    },
  ],
  status: {
    type: String,
    enum: ["pending", "running", "completed", "failed", "cancelled"],
    default: "pending",
  },
  startedAt: {
    type: Date,
    default: Date.now,
  },
  completedAt: Date,
});

module.exports = mongoose.model("Review", reviewSchema);