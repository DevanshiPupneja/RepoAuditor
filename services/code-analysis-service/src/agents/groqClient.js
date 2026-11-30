const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const DEFAULT_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getAvailableModels() {
  return [
    { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B (Best Quality)", cost: "$$" },
    { id: "llama-3.1-8b-instant", name: "Llama 3.1 8B (Fast)", cost: "$" },
    { id: "llama-3.2-90b-vision-preview", name: "Llama 3.2 90B (Vision)", cost: "$$$" },
    { id: "mixtral-8x7b-32768", name: "Mixtral 8x7B (Balanced)", cost: "$" },
    { id: "gemma2-9b-it", name: "Gemma 2 9B", cost: "$" },
  ];
}

async function chat(systemPrompt, userMessage, options = {}) {
  let maxTokens = options.maxTokens || 8192;
  let jsonMode = !!options.jsonMode;
  const model = options.model || DEFAULT_MODEL;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ];

      const params = {
        model,
        messages,
        temperature: options.temperature ?? 0.3,
        max_tokens: maxTokens,
      };

      if (jsonMode) {
        params.response_format = { type: "json_object" };
      }

      const response = await client.chat.completions.create(params);
      const content = response.choices[0]?.message?.content || "";

      if (response.usage && typeof options.onUsage === "function") {
        try {
          options.onUsage({
            model,
            tokensIn: response.usage.prompt_tokens || 0,
            tokensOut: response.usage.completion_tokens || 0,
          });
        } catch (usageError) {
          console.warn("Usage callback failed:", usageError.message);
        }
      }

      return content;
    } catch (error) {
      const errMsg = error.message || "";

      if (error.status === 413 && attempt < MAX_RETRIES) {
        const reduced = Math.floor(maxTokens * 0.5);

        if (reduced < 1024) {
          throw new Error(
            `Groq 413: Payload too large even after reducing max_tokens to ${maxTokens}. Split the input into smaller chunks.`
          );
        }

        console.warn(
          `Groq 413: Reducing max_tokens from ${maxTokens} to ${reduced}`
        );

        maxTokens = reduced;
        await sleep(BASE_DELAY_MS * (attempt + 1));
        continue;
      }

      if (error.status === 429 && attempt < MAX_RETRIES) {
        const delay = BASE_DELAY_MS * Math.pow(2, attempt);

        console.warn(`Groq rate limit. Retrying in ${delay}ms`);
        await sleep(delay);
        continue;
      }

      if (
        error.status === 400 &&
        /failed to generate json|json.*generat|generat.*json/i.test(errMsg) &&
        jsonMode
      ) {
        console.warn("Disabling JSON mode and retrying.");
        jsonMode = false;
        await sleep(BASE_DELAY_MS);
        continue;
      }

      if (
        error.status === 400 &&
        /too large|context length|exceed/i.test(errMsg) &&
        attempt < MAX_RETRIES
      ) {
        const reduced = Math.floor(maxTokens * 0.5);

        if (reduced < 1024) {
          throw new Error(
            "Groq 400: Input too large. Split into smaller chunks."
          );
        }

        maxTokens = reduced;
        await sleep(BASE_DELAY_MS * (attempt + 1));
        continue;
      }

      if (error.status === 429) {
        throw new Error(`Groq rate limit exceeded: ${error.message}`);
      }

      if (error.status) {
        throw new Error(`Groq API error (${error.status}): ${error.message}`);
      }

      throw error;
    }
  }

  throw new Error("Groq request failed after all retry attempts.");
}

module.exports = {
  client,
  chat,
  DEFAULT_MODEL,
  getAvailableModels,
};
