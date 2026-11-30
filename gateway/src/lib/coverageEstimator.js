/**
 * Test coverage estimation — static analysis to estimate how much
 * of the source code is covered by generated tests.
 */

// Patterns to extract function/method names from source code
const FUNCTION_PATTERNS = [
  // JavaScript/TypeScript: function declarations
  /(?:export\s+)?(?:async\s+)?function\s+(\w+)/g,
  // JavaScript/TypeScript: arrow functions assigned to const/let/var
  /(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\(/g,
  // JavaScript/TypeScript: class methods
  /(?:async\s+)?(\w+)\s*\([^)]*\)\s*\{/g,
  // Python: def
  /def\s+(\w+)\s*\(/g,
  // Python: class methods
  /(?:async\s+)?def\s+(\w+)\s*\(/g,
  // Java/C#: method declarations
  /(?:public|private|protected|static|\s)+[\w<>\[\]]+\s+(\w+)\s*\([^)]*\)\s*(?:throws|{|;)/g,
  // Go: func
  /func\s+(?:\(\w+\s+\*?\w+\)\s+)?(\w+)\s*\(/g,
  // Ruby: def
  /def\s+(\w+)/g,
];

// Patterns to extract function/method names referenced in test code
const TEST_REF_PATTERNS = [
  // Direct function calls
  /(\w+)\s*\(/g,
  // Method access: obj.method
  /\.(\w+)\s*\(/g,
  // Import references
  /import\s+.*?(\w+).*?from/g,
  /require\s*\(\s*['"].*?(\w+)['"]\s*\)/g,
];

// Names to ignore (built-ins, common test helpers)
const IGNORE_NAMES = new Set([
  "if", "for", "while", "switch", "catch", "return", "throw",
  "describe", "it", "test", "expect", "beforeEach", "afterEach",
  "beforeAll", "afterAll", "jest", "mock", "spy", "stub",
  "console", "require", "import", "export", "new", "this",
  "super", "class", "extends", "implements", "interface",
  "true", "false", "null", "undefined", "NaN", "Infinity",
  "Array", "Object", "String", "Number", "Boolean", "Date",
  "Math", "JSON", "Promise", "Error", "Map", "Set",
  "setTimeout", "setInterval", "clearTimeout", "clearInterval",
  "fetch", "parseInt", "parseFloat", "toString", "valueOf",
  "push", "pop", "shift", "unshift", "splice", "slice", "map",
  "filter", "reduce", "forEach", "find", "some", "every",
  "includes", "indexOf", "join", "split", "replace", "match",
  "trim", "toLowerCase", "toUpperCase", "length", "keys", "values",
  "entries", "assign", "freeze", "log", "warn", "error",
  "resolve", "reject", "then", "catch", "finally",
  "setup", "teardown", "fixture", "parametrize", "mark",
  "pytest", "unittest", "assert", "assertEquals", "assertTrue",
  "assertFalse", "assertNull", "assertNotNull", "assertThrows",
]);

/**
 * Extract function/method names from source code.
 */
function extractFunctions(code) {
  const functions = new Set();

  for (const pattern of FUNCTION_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(code)) !== null) {
      const name = match[1];
      if (name && !IGNORE_NAMES.has(name) && name.length > 1) {
        functions.add(name);
      }
    }
  }

  return [...functions];
}

/**
 * Extract function references from test code.
 */
function extractTestReferences(testCode) {
  const refs = new Set();

  for (const pattern of TEST_REF_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(testCode)) !== null) {
      const name = match[1];
      if (name && !IGNORE_NAMES.has(name) && name.length > 1) {
        refs.add(name);
      }
    }
  }

  return [...refs];
}

/**
 * Estimate test coverage by comparing source functions to test references.
 * @param {string} sourceCode - Original source code
 * @param {string} testCode - Generated test code
 * @returns {{ functionsFound: number, functionsCovered: number, percentage: number, uncovered: string[] }}
 */
function estimateCoverage(sourceCode, testCode) {
  if (!sourceCode || !testCode) {
    return { functionsFound: 0, functionsCovered: 0, percentage: 0, uncovered: [] };
  }

  const sourceFunctions = extractFunctions(sourceCode);
  const testRefs = new Set(extractTestReferences(testCode));

  // Also check for function names in test descriptions (e.g., "should call processData")
  for (const fn of sourceFunctions) {
    if (testCode.includes(fn)) {
      testRefs.add(fn);
    }
  }

  const covered = sourceFunctions.filter((fn) => testRefs.has(fn));
  const uncovered = sourceFunctions.filter((fn) => !testRefs.has(fn));

  const percentage = sourceFunctions.length > 0
    ? Math.round((covered.length / sourceFunctions.length) * 100)
    : 0;

  return {
    functionsFound: sourceFunctions.length,
    functionsCovered: covered.length,
    percentage,
    uncovered,
  };
}

/**
 * Estimate coverage across multiple files.
 * @param {Array} sourceFiles - Array of { filename, content }
 * @param {string} testCode - Generated test code
 * @returns {{ functionsFound: number, functionsCovered: number, percentage: number }}
 */
function estimateMultiFileCoverage(sourceFiles, testCode) {
  let totalFound = 0;
  let totalCovered = 0;

  for (const file of sourceFiles) {
    if (!file.content) continue;
    const result = estimateCoverage(file.content, testCode);
    totalFound += result.functionsFound;
    totalCovered += result.functionsCovered;
  }

  return {
    functionsFound: totalFound,
    functionsCovered: totalCovered,
    percentage: totalFound > 0 ? Math.round((totalCovered / totalFound) * 100) : 0,
  };
}

module.exports = { estimateCoverage, estimateMultiFileCoverage, extractFunctions };