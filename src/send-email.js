/**
 * Email Sender — Sends today's comic to all subscribers via Resend
 *
 * Usage:
 *   node src/send-email.js              → Send next verse to all subscribers
 *   node src/send-email.js --test       → Send to first subscriber only (test mode)
 *   node src/send-email.js --verse 2.47 → Send a specific verse
 *   node src/send-email.js --dry-run    → Show what would be sent without actually sending
 */

import { Resend } from "resend";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { config } from "dotenv";

config();

// ─── Paths ────────────────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, "..");

const SUBSCRIBERS_PATH = resolve(ROOT, "data/subscribers.json");
const VERSES_PATH = resolve(ROOT, "data/gita_comic_content.json");
const RENDERS_DIR = resolve(ROOT, "output/renders");

// ─── Load Data ────────────────────────────────────────────
const verses = JSON.parse(readFileSync(VERSES_PATH, "utf-8"));
const subscriberData = JSON.parse(readFileSync(SUBSCRIBERS_PATH, "utf-8"));

// ─── Resend Client ───────────────────────────────────────
const resend = new Resend(process.env.RESEND_API_KEY);

// ─── Get Today's Verse ────────────────────────────────────
function getNextVerse(specificVerseId) { 
  if (specificVerseId) {
    const verse = verses.find((v) => v.verse_id === specificVerseId);
    if (!verse) {
      console.error(`❌ Verse "${specificVerseId}" not found.`);
      process.exit(1);
    }
    return verse;
  }

  // Get next verse in sequence
  const index = subscriberData.current_verse_index || 0;
  if (index >= verses.length) {
    console.log("🎉 All verses have been sent! Cycling back to start.");
    subscriberData.current_verse_index = 0;
    return verses[0];
  }
  return verses[index];
}

// ─── Build Email HTML ─────────────────────────────────────
function buildEmailHtml(verse) {
  const imageUrl = `${process.env.R2_PUBLIC_URL}/comics/verse_${verse.verse_id.replace(".", "_")}.png`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:20px; background:#f5f5f5; font-family:sans-serif;">
  <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:8px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.1);">
    
    <!-- Comic Image (hosted on Cloudflare R2) -->
    <img src="${imageUrl}" alt="Hey Kanha - Verse ${verse.verse_id}" style="width:100%; display:block;" />
    
    <!-- Footer -->
    <div style="padding:16px 20px; background:#111; color:#fff; text-align:center;">
      <p style="margin:0 0 4px; font-size:13px; color:#ccc;">
        📖 Bhagavad Gita ${verse.verse_id} — ${verse.chapter_name}
      </p>
      <p style="margin:0; font-size:11px; color:#888;">
        हे Kanha — Daily Gita wisdom as comics | <a href="https://heykanha.com" style="color:#FFD700;">heykanha.com</a>
      </p>
    </div>
  </div>
  
  <p style="text-align:center; font-size:11px; color:#999; margin-top:16px;">
    Don't want these? <a href="https://heykanha.com/unsubscribe" style="color:#999;">Unsubscribe</a>
  </p>
</body>
</html>`;
}

// ─── Send Email to One Subscriber ─────────────────────────
async function sendToSubscriber(subscriber, verse) {
  const { data, error } = await resend.emails.send({
    from: "Hey Kanha <onboarding@resend.dev>",
    to: subscriber.email,
    subject: `हे Kanha — ${verse.verse_id}: ${verse.lesson_hinglish}`,
    html: buildEmailHtml(verse),
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

// ─── Main ─────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);
  const isTest = args.includes("--test");
  const isDryRun = args.includes("--dry-run");
  const verseFlag = args.indexOf("--verse");
  const specificVerse = verseFlag !== -1 ? args[verseFlag + 1] : null;

  // Get the verse to send
  const verse = getNextVerse(specificVerse);
  console.log(`\n📬 Sending verse ${verse.verse_id}: "${verse.leson_hinglish}"\n`);
s
  // Check if render exists
  const imagePath = resolve(RENDERS_DIR, `verse_${verse.verse_id.replace(".", "_")}.png`);
  if (!existsSync(imagePath)) {
    console.error(`❌ Render not found: ${imagePath}`);
    console.log(`   Run: node src/renderer.js ${verse.verse_id}`);
    process.exit(1);
  }

  // Get subscribers
  const activeSubscribers = subscriberData.subscribers.filter((s) => s.active);
  const recipients = isTest ? [activeSubscribers[0]] : activeSubscribers;

  if (isDryRun) {
    console.log(`🔍 DRY RUN — would send to ${recipients.length} subscriber(s):`);
    recipients.forEach((s) => console.log(`   → ${s.email}`));
    console.log(`   Image: ${imagePath}`);
    console.log(`   Subject: हे Kanha — ${verse.verse_id}: ${verse.lesson_hinglish}`);
    return;
  }

  console.log(`   Sending to ${recipients.length} subscriber(s)...\n`);

  let sent = 0;
  let failed = 0;

  for (const subscriber of recipients) {
    try {
      await sendToSubscriber(subscriber, verse);
      sent++;
      console.log(`   ✅ ${subscriber.email}`);
    } catch (err) {
      failed++;
      console.error(`   ❌ ${subscriber.email}: ${err.message}`);
    }
  }

  // Update progress (only if not test/specific verse)
  if (!isTest && !specificVerse) {
    subscriberData.current_verse_index = (subscriberData.current_verse_index || 0) + 1;
    subscriberData.last_sent_verse = verse.verse_id;
    subscriberData.last_sent_at = new Date().toISOString();
    writeFileSync(SUBSCRIBERS_PATH, JSON.stringify(subscriberData, null, 2), "utf-8");
  }

  console.log(`\n📊 Results: ${sent} sent, ${failed} failed`);
  console.log(`   Next verse: ${verses[(subscriberData.current_verse_index || 0)]?.verse_id || "done!"}\n`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
