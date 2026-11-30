/**
 * Context builder — token estimation, smart chunking, and per-agent filtering.
 * Prevents 413 payload-too-large errors by splitting code into safe-sized chunks.
 */

// Groq llama-3.3-70b has 128K context, but we stay well under to avoid 413.
// Reserve ~8K tokens for system prompt + output overhead.
const MAX_INPUT_TOKENS = 22000;
const CHARS_PER_TOKEN = 3.5; // conservative for code
const MAX_CHUNK_CHARS = Math.floor(MAX_INPUT_TOKENS * CHARS_PER_TOKEN); // ~77K chars

// Minimum chunk size — never split smaller than this
const MIN_CHUNK_CHARS = 5000;

/**
 * Estimate token count for a string (rough but conservative).
 */
function estimateTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

/**
 * Check if a line is a function/class boundary (good split point).
 */
function isBoundary(line) {
  const trimmed = line.trim();
  return (
    /^(export\s+)?(async\s+)?function\s+\w+/.test(trimmed) ||
    /^(export\s+)?(class|interface|type|enum|struct|def|fn|func|pub\s+fn)\s+/.test(trimmed) ||
    /^(module|describe|context)\s*[\.(]/.test(trimmed) ||
    /^\/\*\*/.test(trimmed) // JSDoc start
  );
}

/**
 * Find a good split point near the target position.
 * Prefers function/class boundaries; falls back to blank lines.
 */
function findSplitPoint(lines, targetIndex, searchRadius = 20) {
  // Search forward from target for a boundary
  for (let i = targetIndex; i < Math.min(lines.length, targetIndex + searchRadius); i++) {
    if (isBoundary(lines[i])) return i;
  }
  // Search backward
  for (let i = targetIndex; i > Math.max(0, targetIndex - searchRadius); i--) {
    if (isBoundary(lines[i])) return i;
  }
  // Fallback: find nearest blank line
  for (let i = targetIndex; i < Math.min(lines.length, targetIndex + searchRadius); i++) {
    if (lines[i].trim() === "") return i;
  }
  for (let i = targetIndex; i > Math.max(0, targetIndex - searchRadius); i--) {
    if (lines[i].trim() === "") return i;
  }
  // Last resort: split at target
  return targetIndex;
}

/**
 * Split a single file's content into chunks that fit within char limit.
 */
function splitFileContent(content, maxChars) {
  if (content.length <= maxChars) return [content];

  const lines = content.split("\n");
  const chunks = [];
  let currentChunk = [];
  let currentChars = 0;
  const targetChars = maxChars * 0.9; // leave some margin

  for (let i = 0; i < lines.length; i++) {
    const lineChars = lines[i].length + 1; // +1 for newline

    if (currentChars + lineChars > maxChars && currentChunk.length > 0) {
      // Need to split — find a good boundary
      const splitAt = findSplitPoint(lines, i, 15);

      if (splitAt > 0 && splitAt <= i) {
        // Backtrack to the boundary
        const backtrack = i - splitAt;
        // Add lines up to boundary to current chunk
        for (let j = i - backtrack; j <= i; j++) {
          if (j < lines.length) {
            currentChunk.push(lines[j]);
            currentChars += lines[j].length + 1;
          }
        }
        chunks.push(currentChunk.join("\n"));
        currentChunk = [];
        currentChars = 0;
        i = splitAt; // will be incremented by loop
        continue;
      }

      // No good boundary — just cut here
      chunks.push(currentChunk.join("\n"));
      currentChunk = [];
      currentChars = 0;
    }

    currentChunk.push(lines[i]);
    currentChars += lineChars;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk.join("\n"));
  }

  return chunks;
}

/**
 * Split an array of files into chunks that each fit within the token budget.
 * Each chunk is an array of { filename, content, language } objects.
 *
 * Strategy:
 * 1. Try to fit small files together in one chunk
 * 2. Split large files individually at function boundaries
 * 3. Never exceed MAX_CHUNK_CHARS per chunk
 */
function splitIntoChunks(files) {
  const chunks = [];
  let currentChunk = [];
  let currentChars = 0;

  for (const file of files) {
    const fileContent = file.content || "";
    const headerOverhead = 100; // "// ===== FILE: ... =====" overhead
    const totalFileChars = fileContent.length + headerOverhead;

    // File fits in current chunk
    if (currentChars + totalFileChars <= MAX_CHUNK_CHARS) {
      currentChunk.push(file);
      currentChars += totalFileChars;
      continue;
    }

    // File is too large even for an empty chunk — split it
    if (totalFileChars > MAX_CHUNK_CHARS) {
      // Flush current chunk first
      if (currentChunk.length > 0) {
        chunks.push(currentChunk);
        currentChunk = [];
        currentChars = 0;
      }

      // Split the large file's content
      const contentChunks = splitFileContent(fileContent, MAX_CHUNK_CHARS - headerOverhead);
      for (let i = 0; i < contentChunks.length; i++) {
        const suffix = contentChunks.length > 1 ? ` [part ${i + 1}/${contentChunks.length}]` : "";
        chunks.push([
          {
            filename: file.filename + suffix,
            content: contentChunks[i],
            language: file.language,
          },
        ]);
      }
      continue;
    }

    // File doesn't fit in current chunk — flush and start new
    if (currentChunk.length > 0) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentChars = 0;
    }

    currentChunk.push(file);
    currentChars += totalFileChars;
  }

  // Flush remaining
  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}

/**
 * Combine chunk files into a single code block with headers.
 */
function combineChunkFiles(files) {
  if (files.length === 1) {
    return files[0].content;
  }
  return files
    .map((file) => {
      const lang = file.language || "Unknown";
      return `// ===== FILE: ${file.filename} (${lang}) =====\n${file.content}\n// ===== END: ${file.filename} =====`;
    })
    .join("\n\n");
}

/**
 * Build context info for logging/debugging.
 */
function buildContextInfo(chunks, totalFiles) {
  return {
    totalFiles,
    totalChunks: chunks.length,
    chunks: chunks.map((chunk, i) => ({
      index: i + 1,
      fileCount: chunk.length,
      charCount: chunk.reduce((sum, f) => sum + (f.content?.length || 0), 0),
      estimatedTokens: estimateTokens(
        chunk.reduce((sum, f) => sum + (f.content?.length || 0), 0)
      ),
      filenames: chunk.map((f) => f.filename),
    })),
  };
}

module.exports = {
  estimateTokens,
  splitIntoChunks,
  combineChunkFiles,
  buildContextInfo,
  MAX_CHUNK_CHARS,
  MAX_INPUT_TOKENS,
};