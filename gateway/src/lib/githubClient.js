const { postJson } = require("../../../libs/serviceClient");

const GITHUB_SERVICE_URL =
  process.env.GITHUB_SERVICE_URL || "http://localhost:7003";

async function fetchGitHubRepo(url) {
  const data = await postJson(
    `${GITHUB_SERVICE_URL}/api/import`,
    { url },
    { timeoutMs: 120000 }
  );
  return data.files;
}

module.exports = { fetchGitHubRepo };
