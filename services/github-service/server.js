require("dotenv").config();

const express = require("express");
const { fetchGitHubRepo } = require("./src/githubFetcher");

const app = express();
const PORT = process.env.PORT || 7003;

app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => {
  res.json({
    success: true,
    service: "github-service",
    status: "healthy"
  });
});

app.post("/api/import", async (req, res) => {
  try {
    const { url } = req.body;

    if (typeof url !== "string" || !url.trim()) {
      return res.status(400).json({
        success: false,
        error: "A valid GitHub repository URL is required."
      });
    }

    const files = await fetchGitHubRepo(url.trim());

    return res.json({
      success: true,
      service: "github-service",
      files,
      metadata: {
        totalFiles: files.length
      }
    });
  } catch (error) {
    console.error("GitHub import error:", error.message);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`GitHub Service running on port ${PORT}`);
});


