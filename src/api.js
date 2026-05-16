import { CONFIG } from "./config.js";
import { buildPrompt } from "./prompt.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Call Claude API to generate dialogue for a verse.
 * Retries up to CONFIG.retryAttempts times on failure.
 */
export async function generateDialogue(verse) {
  const prompt = buildPrompt(verse);

  for (let attempt = 1; attempt <= CONFIG.retryAttempts; attempt++) {
    try {
      const response = await fetch(`${CONFIG.baseURL}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": CONFIG.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: CONFIG.model,
          max_tokens: CONFIG.maxTokens,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      // Rate limited — wait and retry
      if (response.status === 429) {
        const waitTime = CONFIG.retryDelay * attempt;
        console.warn(`   ⏳ Rate limited, waiting ${waitTime / 1000}s...`);
        await sleep(waitTime);
        continue;
      }

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`API ${response.status}: ${errBody}`);
      }

      const data = await response.json();
      let text = data.content[0].text.trim();

      // Strip markdown code blocks if present
      if (text.startsWith("```")) {
        text = text
          .replace(/^```(?:json)?\s*\n?/, "")
          .replace(/\n?```\s*$/, "");
      }

      return JSON.parse(text);
    } catch (error) {
      const isLastAttempt = attempt === CONFIG.retryAttempts;

      if (isLastAttempt) {
        console.error(`   ❌ Failed after ${attempt} attempts: ${error.message}`);
        return null;
      }

      console.warn(
        `   ⚠️  Attempt ${attempt} failed: ${error.message}. Retrying in ${CONFIG.retryDelay / 1000}s...`
      );
      await sleep(CONFIG.retryDelay);
    }
  }

  return null;
}
