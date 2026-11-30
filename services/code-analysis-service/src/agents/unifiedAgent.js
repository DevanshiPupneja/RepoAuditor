const { chat } = require("./groqClient");
const { extractJson } = require("./parseJson");
const { combineChunkFiles, estimateTokens } = require("./contextBuilder");

const SYSTEM_PROMPT = `You are an expert code reviewer. Analyze the provided code and respond with ONLY valid JSON—no markdown, no explanations, no text outside the JSON object.

Required JSON structure:
{
  "projectAnalysis": "string (2-3 sentences describing what the code does)",
  "quality": {
    "score": 0-100,
    "summary": "string",
    "findings": [{"severity": "info|low|medium|high|critical", "title": "string", "description": "string", "file": "string", "line": number|null, "suggestion": "string"}]
  },
  "bug": {
    "score": 0-100,
    "summary": "string",
    "findings": [{"severity": "info|low|medium|high|critical", "title": "string", "description": "string", "file": "string", "line": number|null, "suggestion": "string"}]
  },
  "security": {
    "score": 0-100,
    "summary": "string",
    "findings": [{"severity": "info|low|medium|high|critical", "title": "string", "description": "string", "file": "string", "line": number|null, "suggestion": "string"}]
  },
  "test": {
    "score": 0-100,
    "summary": "string",
    "findings": [{"severity": "info|low|medium|high", "title": "string", "description": "string", "file": "string", "line": number|null, "suggestion": "string"}],
    "generatedTests": "string (complete runnable test code)"
  }
}

Rules:
- Output ONLY the JSON object. No markdown code blocks, no backticks, no explanatory text.
- All string values must be properly escaped.
- Scores must be integers 0-100.
- Severity must be one of: info, low, medium, high, critical.
- If no findings in a category, use an empty array [].
- Tag each finding with the correct filename from multi-file code (files separated by "// ===== FILE: filename =====").
- Focus on real issues only. Be specific and actionable.`;

/**
 * Validate that parsed JSON has the required structure.
 */
function validateResponse(parsed) {
  if (!parsed || typeof parsed !== "object") return { valid: false, error: "Response is not an object" };

  const requiredAgents = ["quality", "bug", "security", "test"];
  for (const agent of requiredAgents) {
    if (!parsed[agent] || typeof parsed[agent] !== "object") {
      return { valid: false, error: `Missing or invalid "${agent}" section` };
    }
    if (typeof parsed[agent].score !== "number") {
      return { valid: false, error: `"${agent}.score" must be a number` };
    }
    if (!Array.isArray(parsed[agent].findings)) {
      return { valid: false, error: `"${agent}.findings" must be an array` };
    }
  }

  if (typeof parsed.projectAnalysis !== "string" || parsed.projectAnalysis.length < 5) {
    return { valid: false, error: "Missing or too short projectAnalysis" };
  }

  return { valid: true };
}

/**
 * Repair prompt sent when initial JSON is invalid.
 */
function buildRepairPrompt(originalError) {
  return `Your previous response was not valid JSON. Error: ${originalError}

Please respond with ONLY a valid JSON object matching this exact structure. No markdown, no backticks, no text outside JSON:
{
  "projectAnalysis": "string",
  "quality": { "score": 0-100, "summary": "string", "findings": [] },
  "bug": { "score": 0-100, "summary": "string", "findings": [] },
  "security": { "score": 0-100, "summary": "string", "findings": [] },
  "test": { "score": 0-100, "summary": "string", "findings": [], "generatedTests": "string" }
}`;
}

/**
 * Analyze a single chunk of code with one API call.
 * Includes retry-with-repair if JSON parsing fails.
 */
async function analyzeChunk(code, language, fileList, chunkIndex, totalChunks, options = {}) {
  const isMultiFile = fileList && fileList.includes(",");
  const fileContext = isMultiFile
    ? ` across ${fileList.split(",").length} files: ${fileList}`
    : fileList
    ? ` in file "${fileList}"`
    : "";

  const chunkNote = totalChunks > 1
    ? `\n\nNote: This is chunk ${chunkIndex + 1} of ${totalChunks} of the full codebase. Focus on the code provided in this chunk.`
    : "";

  const userMessage = `Review the following ${language || "code"}${fileContext}:${chunkNote}

\`\`\`
${code}
\`\`\``;

  const chatOptions = {
    jsonMode: true,
    maxTokens: options.maxTokens || 8192,
    temperature: 0.2,
    model: options.model,
    onUsage: options.onUsage,
  };

  // Attempt 1: normal call
  let response;
  try {
    response = await chat(SYSTEM_PROMPT, userMessage, chatOptions);
  } catch (err) {
    // If it's a 400 token-limit error, retry with lower maxTokens
    if (/too large|token|context length|exceed/i.test(err.message || "")) {
      console.warn(`Chunk ${chunkIndex + 1}: Token limit error, retrying with reduced maxTokens`);
      chatOptions.maxTokens = Math.floor((chatOptions.maxTokens || 8192) * 0.5);
      response = await chat(SYSTEM_PROMPT, userMessage, chatOptions);
    } else {
      throw err;
    }
  }

  let parsed = extractJson(response);

  // Attempt 2: repair retry if JSON is invalid
  if (!parsed) {
    console.warn(`Chunk ${chunkIndex + 1}: Invalid JSON, attempting repair retry`);
    const repairResponse = await chat(
      buildRepairPrompt("Could not parse JSON from your response"),
      userMessage,
      { ...chatOptions, temperature: 0.1 }
    );
    parsed = extractJson(repairResponse);
  }

  // Attempt 3: validate structure and repair if needed
  if (parsed) {
    const validation = validateResponse(parsed);
    if (!validation.valid) {
      console.warn(`Chunk ${chunkIndex + 1}: JSON structure invalid (${validation.error}), attempting repair`);
      const repairResponse = await chat(
        buildRepairPrompt(validation.error),
        userMessage,
        { ...chatOptions, temperature: 0.1 }
      );
      const repaired = extractJson(repairResponse);
      if (repaired && validateResponse(repaired).valid) {
        parsed = repaired;
      }
    }
  }

  if (!parsed) {
    throw new Error(`Failed to parse valid JSON response for chunk ${chunkIndex + 1} after 3 attempts`);
  }

  return parsed;
}

/**
 * Merge findings from multiple chunks, deduplicating by title+file+line.
 */
function mergeFindings(allFindings) {
  const seen = new Set();
  const merged = [];

  for (const finding of allFindings) {
    const key = `${finding.title}|${finding.file}|${finding.line}|${finding.severity}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(finding);
    }
  }

  return merged;
}

/**
 * Merge parsed responses from multiple chunks into a single result.
 */
function mergeChunkResponses(chunkResults, defaultFile) {
  if (chunkResults.length === 1) {
    return parseUnifiedResponse(chunkResults[0], defaultFile);
  }

  // Use the first chunk's project analysis (it has the broadest view)
  let projectAnalysis = "";
  const findingsByAgent = { quality: [], bug: [], security: [], test: [] };
  const scoresByAgent = { quality: [], bug: [], security: [], test: [] };
  let generatedTests = "";
  let summaries = { quality: [], bug: [], security: [], test: [] };

  for (const result of chunkResults) {
    if (!projectAnalysis && result.projectAnalysis) {
      projectAnalysis = result.projectAnalysis;
    }

    for (const agentName of ["quality", "bug", "security", "test"]) {
      const section = result[agentName];
      if (!section) continue;

      if (typeof section.score === "number") {
        scoresByAgent[agentName].push(section.score);
      }
      if (section.summary) {
        summaries[agentName].push(section.summary);
      }
      if (Array.isArray(section.findings)) {
        findingsByAgent[agentName].push(...section.findings);
      }
      if (agentName === "test" && section.generatedTests && !generatedTests) {
        generatedTests = section.generatedTests;
      }
    }
  }

  // Average scores across chunks
  const avgScore = (scores) =>
    scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : 0;

  // Use the first summary (most relevant)
  const pickSummary = (summs) => summs[0] || "Analysis completed";

  const normalizeFindings = (findings) => {
    const normalized = findings.map((f) => ({
      severity: f.severity || "info",
      title: f.title || "Untitled finding",
      description: f.description || "",
      line: f.line || null,
      suggestion: f.suggestion || "",
      file: f.file || defaultFile,
    }));
    return mergeFindings(normalized);
  };

  const buildAgentResult = (agentName) => ({
    agentName,
    status: "completed",
    score: Math.min(100, Math.max(0, avgScore(scoresByAgent[agentName]))),
    summary: pickSummary(summaries[agentName]),
    findings: normalizeFindings(findingsByAgent[agentName]),
    completedAt: new Date(),
  });

  const testResult = {
    ...buildAgentResult("test"),
    generatedTests,
  };

  return {
    projectAnalysis: projectAnalysis || "Unable to analyze project.",
    agents: [
      buildAgentResult("quality"),
      buildAgentResult("bug"),
      buildAgentResult("security"),
      testResult,
    ],
  };
}

/**
 * Parse a single unified response into per-agent result objects.
 */
function parseUnifiedResponse(parsed, defaultFile) {
  const normalizeFindings = (findings) => {
    if (!Array.isArray(findings)) return [];
    return findings.map((f) => ({
      severity: f.severity || "info",
      title: f.title || "Untitled finding",
      description: f.description || "",
      line: f.line || null,
      suggestion: f.suggestion || "",
      file: f.file || defaultFile,
    }));
  };

  const clamp = (s) => (typeof s === "number" ? Math.min(100, Math.max(0, Math.round(s))) : 0);

  const buildAgent = (name) => ({
    agentName: name,
    status: "completed",
    score: clamp(parsed[name]?.score),
    summary: parsed[name]?.summary || `${name} analysis completed`,
    findings: normalizeFindings(parsed[name]?.findings),
    completedAt: new Date(),
  });

  return {
    projectAnalysis: parsed.projectAnalysis || "Unable to analyze project.",
    agents: [
      buildAgent("quality"),
      buildAgent("bug"),
      buildAgent("security"),
      {
        ...buildAgent("test"),
        generatedTests: parsed.test?.generatedTests || "",
      },
    ],
  };
}

function buildErrorResponse(message) {
  const errorAgent = (name) => ({
    agentName: name,
    status: "error",
    score: 0,
    summary: `${name} agent failed: ${message}`,
    findings: [],
    generatedTests: name === "test" ? "" : undefined,
    completedAt: new Date(),
  });

  return {
    projectAnalysis: "Unable to analyze project.",
    agents: [
      errorAgent("quality"),
      errorAgent("bug"),
      errorAgent("security"),
      errorAgent("test"),
    ],
  };
}

/**
 * Analyze code — processes chunks sequentially and merges results.
 * @param {Array} chunks - Array of file arrays from contextBuilder.splitIntoChunks()
 * @param {string} language - Primary programming language
 * @param {string} fileList - Comma-separated filenames for context
 * @param {object} options - Options from orchestrator: { model, customRules, diffContext, onUsage }
 */
async function analyze(chunks, language, fileList = null, options = {}) {
  // Handle legacy single-string input (backward compat)
  if (typeof chunks === "string") {
    chunks = [[{ filename: fileList || "code", content: chunks, language }]];
  }

  const totalChunks = chunks.length;
  console.log(`Unified agent: processing ${totalChunks} chunk(s), ~${estimateTokens(
    chunks.reduce((sum, chunk) => sum + chunk.reduce((s, f) => s + (f.content?.length || 0), 0), 0)
  )} tokens total`);

  try {
    const chunkResults = [];

    for (let i = 0; i < totalChunks; i++) {
      const chunkFiles = chunks[i];
      const code = combineChunkFiles(chunkFiles);
      const chunkFileList = chunkFiles.map((f) => f.filename).join(", ");

      console.log(`  Processing chunk ${i + 1}/${totalChunks} (${chunkFiles.length} file(s), ~${estimateTokens(code)} tokens)...`);

      const result = await analyzeChunk(code, language, chunkFileList, i, totalChunks, options);
      chunkResults.push(result);
    }

    return mergeChunkResponses(chunkResults, fileList);
  } catch (err) {
    console.error("Unified agent error:", err.message);
    return buildErrorResponse(err.message);
  }
}

module.exports = { analyze };
