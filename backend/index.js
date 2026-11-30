/**
 * Shared data layer: ONE mongoose instance + every model.
 * The gateway imports from here so the models and the DB connection
 * always use the same mongoose instance.
 */
const mongoose = require("mongoose");

const User = require("./models/user");
const Project = require("./models/project");
const Review = require("./models/review");
const Rule = require("./models/rule");
const Comment = require("./models/comment");
const APIUsage = require("./models/apiusage");
const TestRun = require("./models/testrun");
const Workspace = require("./models/workspace");

async function connectDB(url = process.env.ATLAS_URL) {
  if (!url) throw new Error("ATLAS_URL is not set");
  await mongoose.connect(url);
  return mongoose.connection;
}

module.exports = {
  mongoose,
  connectDB,
  User,
  Project,
  Review,
  Rule,
  Comment,
  APIUsage,
  TestRun,
  Workspace,
};
