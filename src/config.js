import { config } from "dotenv";
config();

export const CONFIG = {
  // Paths
  gitaDataPath: "../gita/data",
  outputPath: "./data/gita_comic_content.json",

  // API
  baseURL: process.env.ANTHROPIC_BASE_URL,
  apiKey: process.env.ANTHROPIC_FOUNDRY_API_KEY,
  model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",

  // Generation settings
  maxTokens: 500,
  delayBetweenCalls: 500, // ms between API calls (rate limit safety)
  retryAttempts: 3,
  retryDelay: 5000, // ms to wait before retrying a failed call
  saveEvery: 1, // save to disk after every N successful generations

  // Sample verses for testing
  sampleVerses: [
    { chapter: 2, verse: 47 },
    { chapter: 2, verse: 14 },
    { chapter: 3, verse: 21 },
  ],
};
