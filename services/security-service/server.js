require("dotenv").config();
const express = require("express");
const { scanForSecrets } = require("./src/secretsDetector");
const { scanDependencies } = require("./src/dependencyScanner");

const app = express();
const PORT = process.env.PORT || 7002;

app.use(express.json({ limit: "10mb" }));

app.get("/health", (req, res) => {
  res.json({
    success: true,
    service: "security-service",
    status: "healthy"
  });
});

app.post("/api/scan", async (req, res) => {
  try {
    const { files } = req.body;

    if (!Array.isArray(files)) {
      return res.status(400).json({
        success: false,
        error: "files must be an array"
      });
    }

    const secretFindings = scanForSecrets(files);
    const dependencyFindings = await scanDependencies(files);

    res.json({
      success: true,
      service: "security-service",
      results: {
        secrets: secretFindings,
        vulnerabilities: dependencyFindings
      },
      summary: {
        secretsFound: secretFindings.length,
        vulnerabilitiesFound: dependencyFindings.length
      }
    });
  } catch (error) {
    console.error("Security scan failed:", error);

    res.status(500).json({
      success: false,
      error: "Security scan failed"
    });
  }
});

app.listen(PORT, () => {
  console.log(`Security Service running on port ${PORT}`);
});

