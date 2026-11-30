/**
 * Diff analyzer — compares two versions of code and extracts only changed sections.
 * Used for diff-based re-review to save API tokens.
 */

const crypto = require("crypto");

/**
 * Compute SHA-256 hash of combined code content.
 */
function computeCodeHash(files) {
  const combined = files
    .map((f) => `${f.filename}::${f.content || ""}`)
    .sort()
    .join("\n---\n");
  return crypto.createHash("sha256").update(combined).digest("hex");
}

/**
 * Simple line-based diff between two strings.
 * Returns only changed/added lines with surrounding context.
 */
function simpleDiff(oldCode, newCode, contextLines = 3) {
  const oldLines = oldCode.split("\n");
  const newLines = newCode.split("\n");

  // Find changed regions using LCS-based approach
  const changes = [];
  let i = 0, j = 0;

  while (i < oldLines.length || j < newLines.length) {
    if (i >= oldLines.length) {
      changes.push({ type: "add", line: j, content: newLines[j] });
      j++;
    } else if (j >= newLines.length) {
      changes.push({ type: "remove", line: i, content: oldLines[i] });
      i++;
    } else if (oldLines[i] === newLines[j]) {
      i++;
      j++;
    } else {
      // Look ahead for a match
      let foundMatch = false;
      for (let lookAhead = 1; lookAhead <= 5; lookAhead++) {
        if (i + lookAhead < oldLines.length && oldLines[i + lookAhead] === newLines[j]) {
          for (let k = 0; k < lookAhead; k++) {
            changes.push({ type: "remove", line: i + k, content: oldLines[i + k] });
          }
          i += lookAhead;
          foundMatch = true;
          break;
        }
        if (j + lookAhead < newLines.length && oldLines[i] === newLines[j + lookAhead]) {
          for (let k = 0; k < lookAhead; k++) {
            changes.push({ type: "add", line: j + k, content: newLines[j + k] });
          }
          j += lookAhead;
          foundMatch = true;
          break;
        }
      }
      if (!foundMatch) {
        changes.push({ type: "remove", line: i, content: oldLines[i] });
        changes.push({ type: "add", line: j, content: newLines[j] });
        i++;
        j++;
      }
    }
  }

  return changes;
}

/**
 * Extract changed sections from new code with context.
 * Returns a condensed version of the code showing only what changed.
 */
function extractChangedSections(oldFiles, newFiles, contextLines = 5) {
  const changedFiles = [];

  // Build map of old files by filename
  const oldFileMap = {};
  for (const f of oldFiles) {
    oldFileMap[f.filename] = f.content || "";
  }

  for (const newFile of newFiles) {
    const oldContent = oldFileMap[newFile.filename] || "";
    const newContent = newFile.content || "";

    if (oldContent === newContent) continue; // No changes

    // New file
    if (!oldContent) {
      changedFiles.push({
        filename: newFile.filename,
        changeType: "new",
        content: newContent,
      });
      continue;
    }

    // Modified file — extract changed sections
    const changes = simpleDiff(oldContent, newContent);
    if (changes.length === 0) continue;

    // Build condensed diff with context
    const newLines = newContent.split("\n");
    const changedLineNums = new Set(
      changes.filter((c) => c.type === "add").map((c) => c.line)
    );

    // Find ranges of changed lines with context
    const ranges = [];
    let rangeStart = null;

    for (let i = 0; i < newLines.length; i++) {
      const isChanged = changedLineNums.has(i);
      const isContext = ranges.some(
        (r) => i >= r.start && i <= r.end + contextLines
      );

      if (isChanged || isContext) {
        if (rangeStart === null) {
          rangeStart = Math.max(0, i - contextLines);
        }
      }

      if (isChanged && rangeStart !== null) {
        // Extend range
        const lastRange = ranges[ranges.length - 1];
        if (lastRange && i <= lastRange.end + contextLines * 2) {
          lastRange.end = Math.min(newLines.length - 1, i + contextLines);
        } else {
          ranges.push({
            start: Math.max(0, i - contextLines),
            end: Math.min(newLines.length - 1, i + contextLines),
          });
        }
      }
    }

    // Merge overlapping ranges
    const mergedRanges = [];
    for (const range of ranges) {
      if (mergedRanges.length > 0 && range.start <= mergedRanges[mergedRanges.length - 1].end + 1) {
        mergedRanges[mergedRanges.length - 1].end = Math.max(
          mergedRanges[mergedRanges.length - 1].end,
          range.end
        );
      } else {
        mergedRanges.push({ ...range });
      }
    }

    // Build condensed content
    const condensedLines = [];
    let lastEnd = -1;
    for (const range of mergedRanges) {
      if (range.start > lastEnd + 1) {
        condensedLines.push(`\n// ... [${range.start - lastEnd - 1} unchanged lines] ...\n`);
      }
      for (let i = range.start; i <= range.end; i++) {
        const prefix = changedLineNums.has(i) ? "+ " : "  ";
        condensedLines.push(`${prefix}${newLines[i]}`);
      }
      lastEnd = range.end;
    }

    changedFiles.push({
      filename: newFile.filename,
      changeType: "modified",
      content: condensedLines.join("\n"),
      changeCount: changes.filter((c) => c.type === "add").length,
    });
  }

  // Check for deleted files
  const newFileMap = {};
  for (const f of newFiles) {
    newFileMap[f.filename] = true;
  }
  for (const oldFile of oldFiles) {
    if (!newFileMap[oldFile.filename]) {
      changedFiles.push({
        filename: oldFile.filename,
        changeType: "deleted",
        content: "",
      });
    }
  }

  return changedFiles;
}

/**
 * Build a diff summary for the AI prompt.
 */
function buildDiffPrompt(changedFiles) {
  if (changedFiles.length === 0) return null;

  const summary = changedFiles
    .map((f) => {
      if (f.changeType === "new") return `  + ${f.filename} (new file)`;
      if (f.changeType === "deleted") return `  - ${f.filename} (deleted)`;
      return `  ~ ${f.filename} (${f.changeCount || "?"} changes)`;
    })
    .join("\n");

  const code = changedFiles
    .filter((f) => f.changeType !== "deleted")
    .map((f) => `// ===== FILE: ${f.filename} (${f.changeType}) =====\n${f.content}\n// ===== END: ${f.filename} =====`)
    .join("\n\n");

  return {
    summary: `Changed files:\n${summary}`,
    code,
  };
}

module.exports = {
  computeCodeHash,
  simpleDiff,
  extractChangedSections,
  buildDiffPrompt,
};