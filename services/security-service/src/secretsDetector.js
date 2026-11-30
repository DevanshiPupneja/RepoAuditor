/**
 * Secrets detection — scans code for hardcoded secrets, API keys, tokens, passwords.
 * Runs before sending code to Groq to catch secrets early.
 */

const SECRET_PATTERNS = [
  {
    type: "AWS Access Key",
    pattern: /(?:AKIA|ABIA|ACCA|ASIA)[0-9A-Z]{16}/g,
    severity: "critical",
    suggestion: "Use environment variables or AWS Secrets Manager. Never hardcode AWS keys.",
  },
  {
    type: "AWS Secret Key",
    pattern: /(?:aws_secret_access_key|aws_secret_key|secret_key)\s*[=:]\s*['"]?[A-Za-z0-9/+=]{40}['"]?/gi,
    severity: "critical",
    suggestion: "Use environment variables or AWS Secrets Manager.",
  },
  {
    type: "GitHub Token",
    pattern: /(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,}/g,
    severity: "critical",
    suggestion: "Use GitHub secrets or environment variables. Rotate this token immediately.",
  },
  {
    type: "GitHub Fine-grained Token",
    pattern: /github_pat_[A-Za-z0-9_]{82}/g,
    severity: "critical",
    suggestion: "Use GitHub secrets or environment variables.",
  },
  {
    type: "Generic API Key",
    pattern: /(?:api[_-]?key|apikey)\s*[=:]\s*['"][A-Za-z0-9_\-]{20,}['"]/gi,
    severity: "high",
    suggestion: "Store API keys in environment variables or a secrets manager.",
  },
  {
    type: "Generic Secret",
    pattern: /(?:secret|password|passwd|pwd)\s*[=:]\s*['"][^\s'"]{8,}['"]/gi,
    severity: "high",
    suggestion: "Never hardcode secrets. Use environment variables or a vault service.",
  },
  {
    type: "Private Key",
    pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g,
    severity: "critical",
    suggestion: "Never commit private keys. Use a secrets manager or key vault.",
  },
  {
    type: "JWT Token",
    pattern: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
    severity: "medium",
    suggestion: "JWTs should not be hardcoded. Store in secure session or token storage.",
  },
  {
    type: "Slack Token",
    pattern: /xox[bpors]-[0-9A-Za-z\-]{10,}/g,
    severity: "high",
    suggestion: "Use Slack environment variables. Rotate this token.",
  },
  {
    type: "Stripe Key",
    pattern: /(?:sk|pk)_(?:test|live)_[0-9A-Za-z]{24,}/g,
    severity: "critical",
    suggestion: "Use environment variables for payment keys. Rotate immediately if exposed.",
  },
  {
    type: "Google API Key",
    pattern: /AIza[0-9A-Za-z_-]{35}/g,
    severity: "high",
    suggestion: "Use environment variables. Restrict this key in Google Cloud Console.",
  },
  {
    type: "Heroku API Key",
    pattern: /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g,
    severity: "medium",
    suggestion: "If this is a Heroku API key, use environment variables instead.",
  },
  {
    type: "Connection String",
    pattern: /(?:mongodb|postgres|mysql|redis|amqp):\/\/[^"'\s]+:[^"'\s]+@[^"'\s]+/gi,
    severity: "critical",
    suggestion: "Never hardcode database connection strings. Use environment variables.",
  },
  {
    type: "Bearer Token",
    pattern: /(?:Authorization|Bearer)\s*[:=]\s*['"]?Bearer\s+[A-Za-z0-9_\-\.]{20,}['"]?/gi,
    severity: "high",
    suggestion: "Use environment variables for auth tokens.",
  },
  {
    type: "Groq API Key",
    pattern: /gsk_[A-Za-z0-9]{40,}/g,
    severity: "critical",
    suggestion: "Never hardcode API keys. Use environment variables.",
  },
  {
    type: "OpenAI API Key",
    pattern: /sk-[A-Za-z0-9]{48}/g,
    severity: "critical",
    suggestion: "Never hardcode API keys. Use environment variables.",
  },
];

// Lines to skip (comments, test fixtures, etc.)
const SKIP_PATTERNS = [
  /^\s*\/\//, // single-line comment
  /^\s*#/, // hash comment
  /^\s*\*/, // block comment continuation
  /^\s*\/\*/, // block comment start
  /example/i, // example values
  /placeholder/i, // placeholder values
  /your[_-]?(api[_-]?key|secret|token)/i, // documentation placeholders
  /xxx+/i, // xxx placeholders
  /todo/i,
];

/**
 * Scan code for hardcoded secrets.
 * @param {Array} files - Array of { filename, content } objects
 * @returns {Array} Array of { type, file, line, severity, suggestion }
 */
function scanForSecrets(files) {
  const findings = [];

  for (const file of files) {
    if (!file.content) continue;
    const lines = file.content.split("\n");

    for (let lineNum = 0; lineNum < lines.length; lineNum++) {
      const line = lines[lineNum];

      // Skip comment lines and placeholders
      if (SKIP_PATTERNS.some((p) => p.test(line))) continue;

      for (const pattern of SECRET_PATTERNS) {
        // Reset regex state
        pattern.pattern.lastIndex = 0;
        if (pattern.pattern.test(line)) {
          findings.push({
            type: pattern.type,
            file: file.filename,
            line: lineNum + 1,
            severity: pattern.severity,
            suggestion: pattern.suggestion,
          });
        }
      }
    }
  }

  return findings;
}

module.exports = { scanForSecrets, SECRET_PATTERNS };