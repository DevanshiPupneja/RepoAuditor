const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
  review: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Review",
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  agentName: {
    type: String,
    enum: ["quality", "bug", "security", "test"],
  },
  findingIndex: {
    type: Number,
  },
  text: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ["open", "resolved", "wontfix"],
    default: "open",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

commentSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model("Comment", commentSchema);