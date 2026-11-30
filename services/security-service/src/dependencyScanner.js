/**
 * Dependency vulnerability scanner — queries OSV.dev API for known CVEs.
 * Supports package.json (npm), requirements.txt (pip), go.mod, Gemfile, etc.
 */

const OSV_API_URL = "https://api.osv.dev/v1/query";

/**
 * Parse package.json for dependencies.
 */
function parsePackageJson(content) {
  try {
    const pkg = JSON.parse(content);
    const deps = [];
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const [name, version] of Object.entries(allDeps)) {
      deps.push({
        package: name,
        version: version.replace(/^[\^~>=<]+/, ""),
        ecosystem: "npm",
      });
    }
    return deps;
  } catch {
    return [];
  }
}

/**
 * Parse requirements.txt for Python dependencies.
 */
function parseRequirementsTxt(content) {
  const deps = [];
  const lines = content.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("-")) continue;
    const match = trimmed.match(/^([a-zA-Z0-9_.-]+)\s*[=<>!~]+\s*([0-9][0-9a-zA-Z.*_-]*)/);
    if (match) {
      deps.push({
        package: match[1],
        version: match[2],
        ecosystem: "PyPI",
      });
    } else if (/^[a-zA-Z0-9_.-]+$/.test(trimmed)) {
      deps.push({
        package: trimmed,
        version: "",
        ecosystem: "PyPI",
      });
    }
  }
  return deps;
}

/**
 * Parse go.mod for Go dependencies.
 */
function parseGoMod(content) {
  const deps = [];
  const lines = content.split("\n");
  let inRequire = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("require (")) {
      inRequire = true;
      continue;
    }
    if (trimmed === ")") {
      inRequire = false;
      continue;
    }
    if (inRequire || trimmed.startsWith("require ")) {
      const match = trimmed.replace("require ", "").match(/^(\S+)\s+v?(\S+)/);
      if (match) {
        deps.push({
          package: match[1],
          version: match[2].replace(/^v/, ""),
          ecosystem: "Go",
        });
      }
    }
  }
  return deps;
}

/**
 * Parse Gemfile for Ruby dependencies.
 */
function parseGemfile(content) {
  const deps = [];
  const lines = content.split("\n");
  for (const line of lines) {
    const match = line.match(/^\s*gem\s+['"]([^'"]+)['"]\s*(?:,\s*['"]~>\s*([^'"]+)['"])?/);
    if (match) {
      deps.push({
        package: match[1],
        version: match[2] || "",
        ecosystem: "RubyGems",
      });
    }
  }
  return deps;
}

/**
 * Extract dependencies from project files.
 */
function extractDependencies(files) {
  const allDeps = [];

  for (const file of files) {
    const name = file.filename?.toLowerCase() || "";
    const content = file.content || "";

    if (name === "package.json") {
      allDeps.push(...parsePackageJson(content));
    } else if (name === "requirements.txt") {
      allDeps.push(...parseRequirementsTxt(content));
    } else if (name === "go.mod") {
      allDeps.push(...parseGoMod(content));
    } else if (name === "gemfile") {
      allDeps.push(...parseGemfile(content));
    }
  }

  return allDeps;
}

/**
 * Query OSV API for vulnerabilities in a package.
 */
async function queryOSV(pkg, version, ecosystem) {
  try {
    const body = {
      package: {
        name: pkg,
        ecosystem: ecosystem,
      },
    };

    if (version) {
      body.version = version;
    }

    const response = await fetch(OSV_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) return [];

    const data = await response.json();
    return (data.vulns || []).map((v) => ({
      package: pkg,
      version: version || "unknown",
      severity: mapSeverity(v.database_specific?.severity),
      title: v.summary || v.id,
      description: v.details?.substring(0, 300) || v.summary || "Known vulnerability",
      cve: v.id || "",
      fixedIn: getFixedIn(v),
    }));
  } catch (err) {
    console.warn(`OSV query failed for ${pkg}:`, err.message);
    return [];
  }
}

function mapSeverity(sev) {
  if (!sev) return "medium";
  const s = sev.toUpperCase();
  if (s === "CRITICAL") return "critical";
  if (s === "HIGH") return "high";
  if (s === "MODERATE" || s === "MEDIUM") return "medium";
  return "low";
}

function getFixedIn(vuln) {
  for (const affected of vuln.affected || []) {
    for (const range of affected.ranges || []) {
      for (const event of range.events || []) {
        if (event.fixed) return event.fixed;
      }
    }
  }
  return "unknown";
}

/**
 * Scan all project files for dependency vulnerabilities.
 * @param {Array} files - Array of { filename, content }
 * @returns {Promise<Array>} Array of vulnerability findings
 */
async function scanDependencies(files) {
  const deps = extractDependencies(files);
  if (deps.length === 0) return [];

  console.log(`Scanning ${deps.length} dependencies for vulnerabilities...`);

  // Query OSV for each dependency (with rate limiting)
  const findings = [];
  const batchSize = 5;

  for (let i = 0; i < deps.length; i += batchSize) {
    const batch = deps.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map((d) => queryOSV(d.package, d.version, d.ecosystem))
    );
    for (const vulns of results) {
      findings.push(...vulns);
    }
    // Small delay between batches to avoid rate limiting
    if (i + batchSize < deps.length) {
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  return findings;
}

module.exports = { scanDependencies, extractDependencies };