/**
 * Daily Cron — Automated pipeline for sending daily comics
 *
 * This script handles the full daily flow:
 *   1. Render the next verse as PNG (if not already rendered)
 *   2. Upload the PNG to R2 (if not already uploaded)
 *   3. Send email to all subscribers
 *
 * Usage:
 *   node src/daily-cron.js          → Run full daily pipeline
 *   node src/daily-cron.js --dry    → Preview what would happen without sending
 *
 * For automated daily execution, add to system cron:
 *   crontab -e
 *   0 7 * * * cd /path/to/comic_engine && node src/daily-cron.js >> logs/daily.log 2>&1
 *
 * Or use a cloud scheduler (GitHub Actions, Cloudflare Workers Cron, etc.)
 */

import { execSync } from "child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { config } from "dotenv";

config();

// ─── Paths ────────────────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, "..");

const VERSES_PATH = resolve(ROOT, "data/gita_comic_content.json");
const SUBSCRIBERS_PATH = resolve(ROOT, "data/subscribers.json");
const RENDERS_DIR = resolve(ROOT, "output/renders");
const LOGS_DIR = resolve(ROOT, "logs");

// Ensure logs directory exists
mkdirSync(LOGS_DIR, { recursive: true });

// ─── Helpers ──────────────────────────────────────────────
function log(msg) {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] ${msg}`;
  console.log(line);
}

function run(command) {
  try {
    const output = execSync(command, { cwd: ROOT, encoding: "utf-8" });
    return { success: true, output };
  } catch (err) {
    return { success: false, output: err.stderr || err.message };
  }
}

// ─── Main Pipeline ────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);
  const isDry = args.includes("--dry");

  log("═══════════════════════════════════════════════");
  log("🌅 Hey Kanha — Daily Comic Pipeline Starting");
  log("═══════════════════════════════════════════════");

  // 1. Determine next verse
  const subscriberData = JSON.parse(readFileSync(SUBSCRIBERS_PATH, "utf-8"));
  const verses = JSON.parse(readFileSync(VERSES_PATH, "utf-8"));
  const index = subscriberData.current_verse_index || 0;
  const verse = verses[index];

  if (!verse) {
    log("🎉 All verses sent! Resetting to start.");
    subscriberData.current_verse_index = 0;
    writeFileSync(SUBSCRIBERS_PATH, JSON.stringify(subscriberData, null, 2));
    return;
  }

  log(`📖 Today's verse: ${verse.verse_id} — "${verse.lesson_hinglish}"`);
  log(`   Subscribers: ${subscriberData.subscribers.filter(s => s.active).length} active`);

  if (isDry) {
    log("🔍 DRY RUN — stopping here (no render/upload/send)");
    return;
  }

  // 2. Render (if PNG doesn't exist)
  const pngFile = `verse_${verse.verse_id.replace(".", "_")}.png`;
  const pngPath = resolve(RENDERS_DIR, pngFile);

  if (!existsSync(pngPath)) {
    log(`🎨 Rendering ${verse.verse_id}...`);
    const result = run(`node src/renderer.js ${verse.verse_id}`);
    if (!result.success) {
      log(`❌ Render failed: ${result.output}`);
      process.exit(1);
    }
    log(`   ✅ Rendered`);
  } else {
    log(`   ✅ Render already exists`);
  }

  // 3. Upload to R2 (always upload to ensure latest version)
  log(`☁️  Uploading to R2...`);
  const uploadResult = run(`node src/upload-to-r2.js ${verse.verse_id}`);
  if (!uploadResult.success) {
    log(`❌ Upload failed: ${uploadResult.output}`);
    process.exit(1);
  }
  log(`   ✅ Uploaded to R2`);

  // 4. Send emails
  log(`📬 Sending emails...`);
  const sendResult = run(`node src/send-email.js`);
  if (!sendResult.success) {
    log(`❌ Send failed: ${sendResult.output}`);
    process.exit(1);
  }
  log(`   ✅ Emails sent`);

  // 5. Done
  log("═══════════════════════════════════════════════");
  log(`✅ Daily pipeline complete — ${verse.verse_id} delivered!`);
  log("═══════════════════════════════════════════════\n");
}

main().catch((err) => {
  log(`❌ FATAL: ${err.message}`);
  process.exit(1);
});
