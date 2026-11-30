require("dotenv").config();

const express = require("express");
const { analyze } = require("./src/agents/unifiedAgent");
const { splitIntoChunks } = require("./src/agents/contextBuilder");

const app = express();
const PORT = process.env.PORT || 7001;

app.use(express.json({ limit: "10mb" }));

app.get("/health", (req, res) => {
  res.json({
    success: true,
    service: "code-analysis-service",
    status: "healthy"
  });
});

app.post("/api/analyze", async (req, res) => {
  try {
    const { files, model } = req.body;

    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({
        success: false,
        error: "A non-empty files array is required."
      });
    }

    if (files.length > 500) {
      return res.status(400).json({
        success: false,
        error: "Maximum 500 files allowed per request."
      });
    }

    let totalCharacters = 0;

    for (const file of files) {
      if (
        !file ||
        typeof file.filename !== "string" ||
        typeof file.content !== "string"
      ) {
        return res.status(400).json({
          success: false,
          error: "Each file must contain filename and content strings."
        });
      }

      totalCharacters += file.content.length;
    }

    if (totalCharacters > 8_000_000) {
      return res.status(413).json({
        success: false,
        error: "Total source content exceeds the 8 MB limit."
      });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({
        success: false,
        error: "AI service is not configured."
      });
    }

    const chunks = splitIntoChunks(files);

    const language =
      files.find((file) => file.language)?.language || "code";

    const fileList = files.map((file) => file.filename).join(", ");

    const usage = {
      calls: 0,
      tokensIn: 0,
      tokensOut: 0,
      model: model || process.env.GROQ_MODEL || "llama-3.3-70b-versatile"
    };

    const result = await analyze(chunks, language, fileList, {
      model,
      onUsage: (entry) => {
        usage.calls += 1;
        usage.tokensIn += entry.tokensIn || 0;
        usage.tokensOut += entry.tokensOut || 0;
      }
    });

    const analysisFailed =
      !result ||
      !Array.isArray(result.agents) ||
      result.agents.every((agent) => agent.status === "error");

    if (analysisFailed) {
      return res.status(502).json({
        success: false,
        service: "code-analysis-service",
        error: "AI analysis failed.",
        usage
      });
    }

    return res.json({
      success: true,
      service: "code-analysis-service",
      result,
      usage,
      metadata: {
        totalFiles: files.length,
        totalChunks: chunks.length
      }
    });
  } catch (error) {
    console.error("Code analysis service error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Code analysis failed."
    });
  }
});

app.listen(PORT, () => {
  console.log(`Code Analysis Service running on port ${PORT}`);
});


