/**
 * Tiny HTTP client the gateway uses to talk to the other microservices.
 * Zero dependencies (uses the fetch built into Node 18+).
 */
async function postJson(url, body, { timeoutMs = 180000 } = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.error || `Service request failed with status ${response.status} (${url})`
    );
  }

  return data;
}

module.exports = { postJson };
