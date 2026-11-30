/**
 * Robust JSON extraction from AI responses.
 * Uses multiple fallback strategies to handle malformed output.
 */

/**
 * Fix common JSON issues that AI models produce.
 */
function fixCommonJsonIssues(str) {
  let fixed = str;

  // Remove trailing commas before } or ]
  fixed = fixed.replace(/,\s*([}\]])/g, '$1');

  // Fix unescaped newlines inside string values
  // Replace literal newlines within quoted strings with \n
  fixed = fixed.replace(/"([^"]*)\n([^"]*)"/g, (match, before, after) => {
    return '"' + before + '\\n' + after + '"';
  });

  // Fix unescaped tabs inside strings
  fixed = fixed.replace(/"([^"]*)\t([^"]*)"/g, (match, before, after) => {
    return '"' + before + '\\t' + after + '"';
  });

  // Fix single-quoted strings -> double-quoted (only for keys)
  fixed = fixed.replace(/'([^']*?)'\s*:/g, '"$1":');

  // Remove trailing commas one more time after other fixes
  fixed = fixed.replace(/,\s*([}\]])/g, '$1');

  return fixed;
}

function extractJson(response) {
  if (!response || typeof response !== 'string') return null;

  // Strategy 1: Find ```json code block
  const jsonBlock = response.match(/```json\s*\n?([\s\S]*?)\n?```/);
  if (jsonBlock) {
    try {
      return JSON.parse(jsonBlock[1].trim());
    } catch {
      // Try with fixes
      try {
        return JSON.parse(fixCommonJsonIssues(jsonBlock[1].trim()));
      } catch {}
    }
  }

  // Strategy 1b: Find ``` code block without json tag (some models omit it)
  const codeBlock = response.match(/```\s*\n?([\s\S]*?)\n?```/);
  if (codeBlock) {
    try {
      const parsed = JSON.parse(codeBlock[1].trim());
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {}
  }

  // Strategy 2: Find first balanced { } with proper nesting
  const start = response.indexOf('{');
  if (start !== -1) {
    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let i = start; i < response.length; i++) {
      const ch = response[i];

      if (escaped) {
        escaped = false;
        continue;
      }

      if (ch === '\\') {
        escaped = true;
        continue;
      }

      if (ch === '"') {
        inString = !inString;
        continue;
      }

      if (inString) continue;

      if (ch === '{') depth++;
      if (ch === '}') depth--;

      if (depth === 0) {
        const candidate = response.substring(start, i + 1);
        try {
          return JSON.parse(candidate);
        } catch {
          // Try with fixes
          try {
            return JSON.parse(fixCommonJsonIssues(candidate));
          } catch {}
        }
      }
    }
  }

  // Strategy 3: Try to fix common issues on the full extracted range
  if (start !== -1) {
    const raw = response.substring(start);
    const end = raw.lastIndexOf('}');
    if (end !== -1) {
      let candidate = raw.substring(0, end + 1);
      candidate = fixCommonJsonIssues(candidate);
      try {
        return JSON.parse(candidate);
      } catch {}
    }
  }

  // Strategy 4: Last resort - try the whole response with fixes
  try {
    return JSON.parse(fixCommonJsonIssues(response));
  } catch {}

  // Strategy 5: Try the whole response raw
  try {
    return JSON.parse(response);
  } catch {}

  return null;
}

/**
 * Extract code blocks from AI response (excluding json blocks).
 */
function extractCodeBlocks(response) {
  if (!response || typeof response !== 'string') return [];

  const blocks = [];
  const regex = /```(\w+)?\s*\n?([\s\S]*?)\n?```/g;
  let match;

  while ((match = regex.exec(response)) !== null) {
    const lang = match[1] || '';
    const code = match[2].trim();
    // Skip json blocks
    if (lang.toLowerCase() !== 'json') {
      blocks.push({ language: lang, code });
    }
  }

  return blocks;
}

module.exports = { extractJson, extractCodeBlocks };