const { Review, Project, Rule, APIUsage } = require("../../../backend");
const { postJson } = require("../../../libs/serviceClient");

const { computeCodeHash, extractChangedSections, buildDiffPrompt } =
  require("../lib/diffAnalyzer");
const { estimateMultiFileCoverage } =
  require("../lib/coverageEstimator");

const CODE_ANALYSIS_URL =
  process.env.CODE_ANALYSIS_SERVICE_URL || "http://localhost:7001";

const SECURITY_URL =
  process.env.SECURITY_SERVICE_URL || "http://localhost:7002";

const MODEL =
  process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

const SEVERITY_ORDER = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

const postToService = (url, body) =>
  postJson(url, body, { timeoutMs: 180000 });

async function loadUserRules(userId) {
  try {
    return await Rule.find({ user: userId, enabled: true }).lean();
  } catch (error) {
    console.error("Could not load custom rules:", error.message);
    return [];
  }
}

function sortFindings(agents) {
  for (const agent of agents) {
    if (Array.isArray(agent.findings)) {
      agent.findings.sort(
        (a, b) =>
          (SEVERITY_ORDER[a.severity] ?? 5) -
          (SEVERITY_ORDER[b.severity] ?? 5)
      );
    }
  }
}

function calculateOverallScore(agents, secretFindings, dependencyFindings) {
  const completed = agents.filter(
    (agent) => agent.status === "completed"
  );

  if (!completed.length) return 0;

  const average =
    completed.reduce((sum, agent) => sum + agent.score, 0) /
    completed.length;

  const criticalSecrets = secretFindings.filter(
    (item) => item.severity === "critical"
  ).length;

  const secretPenalty = Math.min(
    20,
    criticalSecrets * 5 + secretFindings.length * 2
  );

  const criticalVulnerabilities = dependencyFindings.filter(
    (item) => item.severity === "critical"
  ).length;

  const dependencyPenalty = Math.min(
    15,
    criticalVulnerabilities * 5 + dependencyFindings.length
  );

  return Math.max(
    0,
    Math.min(100, Math.round(average - secretPenalty - dependencyPenalty))
  );
}

async function runReview(project, reviewDoc) {
  const startedAt = Date.now();

  try {
    const currentReview = await Review.findById(reviewDoc._id);

    if (!currentReview || currentReview.status === "cancelled") return;

    const files = project.files?.length
      ? project.files.map((file) => ({
          filename: file.filename,
          content: file.content || "",
          language: file.language || "Unknown",
        }))
      : [{
          filename: "snippet",
          content: project.codeSnippet || "",
          language: "Unknown",
        }];

    if (!files.some((file) => file.content.trim())) {
      throw new Error("The project contains no code to analyze.");
    }

    const codeHash = computeCodeHash(files);

    // Reuse a completed review if the code has not changed.
    if (project.codeHash === codeHash) {
      const cached = await Review.findOne({
        project: project._id,
        codeHash,
        status: "completed",
        _id: { $ne: reviewDoc._id },
      }).sort({ completedAt: -1 });

      if (cached) {
        const latest = await Review.findById(reviewDoc._id);

        if (!latest || latest.status === "cancelled") return;

        latest.agents = cached.agents;
        latest.overallScore = cached.overallScore;
        latest.overallSummary = `${cached.overallSummary || ""} (cached)`;
        latest.projectAnalysis = cached.projectAnalysis;
        latest.codeHash = cached.codeHash;
        latest.dependencyFindings = cached.dependencyFindings;
        latest.secretFindings = cached.secretFindings;
        latest.coverageEstimate = cached.coverageEstimate;
        latest.status = "completed";
        latest.completedAt = new Date();

        await latest.save();

        await Project.findByIdAndUpdate(project._id, {
          status: "completed",
          codeHash,
        });

        console.log(`Review ${reviewDoc._id}: reused cached results.`);
        return;
      }
    }

    // Prepare previous-review change information.
    let diffContext = null;

    if (reviewDoc.previousReviewId) {
      const previousReview = await Review.findById(
        reviewDoc.previousReviewId
      ).populate("project");

      if (previousReview?.project?.files) {
        const changedSections = extractChangedSections(
          previousReview.project.files,
          files
        );

        diffContext = buildDiffPrompt(changedSections);
      }
    }

    const customRules = await loadUserRules(reviewDoc.owner);

    const review = await Review.findById(reviewDoc._id);

    if (!review || review.status === "cancelled") return;

    review.status = "running";
    review.startedAt = new Date();
    review.agents = ["quality", "bug", "security", "test"].map(
      (agentName) => ({
        agentName,
        status: "running",
        score: 0,
        summary: "Analysis in progress",
        findings: [],
      })
    );

    await review.save();

    await Project.findByIdAndUpdate(project._id, {
      status: "reviewing",
    });

    // Run both independent services concurrently.
    const [analysisResult, securityResult] = await Promise.all([
      postToService(`${CODE_ANALYSIS_URL}/api/analyze`, {
        files,
        model: review.model || MODEL,
        customRules,
        diffContext,
      }),
      postToService(`${SECURITY_URL}/api/scan`, { files }),
    ]);

    const latestReview = await Review.findById(reviewDoc._id);

    // Never overwrite a cancellation with completed results.
    if (!latestReview || latestReview.status === "cancelled") return;

    const agents = analysisResult.result?.agents;

    if (!Array.isArray(agents) || agents.length !== 4) {
      throw new Error("Code Analysis Service returned an invalid agent response.");
    }

    if (agents.every((agent) => agent.status === "error")) {
      throw new Error("All AI analysis agents failed.");
    }

    const secretFindings = securityResult.results?.secrets || [];
    const dependencyFindings =
      securityResult.results?.vulnerabilities || [];

    sortFindings(agents);

    const testAgent = agents.find(
      (agent) => agent.agentName === "test"
    );

    const coverageEstimate = estimateMultiFileCoverage(
      files,
      testAgent?.generatedTests || ""
    );

    const overallScore = calculateOverallScore(
      agents,
      secretFindings,
      dependencyFindings
    );

    const totalFindings = agents.reduce(
      (sum, agent) => sum + (agent.findings?.length || 0),
      0
    );

    const elapsedSeconds = Math.round(
      (Date.now() - startedAt) / 1000
    );

    const overallSummary = [
      `Quality: ${agents.find(a => a.agentName === "quality")?.score ?? 0}/100`,
      `Bugs: ${agents.find(a => a.agentName === "bug")?.score ?? 0}/100`,
      `Security: ${agents.find(a => a.agentName === "security")?.score ?? 0}/100`,
      `Testing: ${agents.find(a => a.agentName === "test")?.score ?? 0}/100`,
      `Overall score: ${overallScore}/100`,
      `AI findings: ${totalFindings}`,
      `Secrets detected: ${secretFindings.length}`,
      `Dependency vulnerabilities: ${dependencyFindings.length}`,
      `Estimated test coverage: ${coverageEstimate.percentage}%`,
      `Completed in ${elapsedSeconds} seconds.`,
    ].join("\n");

    // Save token usage in the Gateway-owned database.
    const usage = analysisResult.usage;

    if (usage && usage.calls > 0) {
      await APIUsage.create({
        user: reviewDoc.owner,
        model: usage.model || MODEL,
        calls: usage.calls,
        tokensIn: usage.tokensIn || 0,
        tokensOut: usage.tokensOut || 0,
        estimatedCost: 0,
      });
    }

    // Check cancellation again before final persistence.
    const finalReview = await Review.findById(reviewDoc._id);

    if (!finalReview || finalReview.status === "cancelled") return;

    finalReview.agents = agents;
    finalReview.overallScore = overallScore;
    finalReview.overallSummary = overallSummary;
    finalReview.projectAnalysis =
      analysisResult.result.projectAnalysis || "";
    finalReview.codeHash = codeHash;
    finalReview.secretFindings = secretFindings;
    finalReview.dependencyFindings = dependencyFindings;
    finalReview.coverageEstimate = coverageEstimate;
    finalReview.status = "completed";
    finalReview.completedAt = new Date();

    await finalReview.save();

    await Project.findByIdAndUpdate(project._id, {
      status: "completed",
      codeHash,
    });

    console.log(`Review ${reviewDoc._id} completed successfully.`);
  } catch (error) {
    console.error(`Review ${reviewDoc._id} failed:`, error.message);

    const failedReview = await Review.findById(reviewDoc._id);

    if (failedReview && failedReview.status !== "cancelled") {
      failedReview.status = "failed";
      failedReview.overallSummary = `Review failed: ${error.message}`;
      failedReview.completedAt = new Date();
      await failedReview.save();

      await Project.findByIdAndUpdate(project._id, {
        status: "failed",
      });
    }
  }
}

module.exports = { runReview };
