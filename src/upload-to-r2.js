      /**
 * Upload rendered comic PNGs to Cloudflare R2
 *
 * Usage:
 *   node src/upload-to-r2.js 1.1           → Upload single verse
 *   node src/upload-to-r2.js --all         → Upload all rendered verses
 *   node src/upload-to-r2.js --range 1.1 1.5 → Upload a range
 *
 * Images become accessible at:
 *   https://pub-xxxx.r2.dev/comics/verse_1_1.png
 */

import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { readFileSync, readdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { config } from "dotenv";

config();

// ─── Paths ────────────────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, "..");
const RENDERS_DIR = resolve(ROOT, "output/renders");

// ─── R2 Client (S3-compatible) ────────────────────────────
const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME;
const PUBLIC_URL = process.env.R2_PUBLIC_URL;

// ─── Upload a single file ─────────────────────────────────
async function uploadFile(filename) {
  const filePath = resolve(RENDERS_DIR, filename);
  const fileBuffer = readFileSync(filePath);
  const key = `comics/${filename}`; // Store in comics/ folder in bucket

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: fileBuffer,
    ContentType: "image/png",
  });

  await r2.send(command);
  return `${PUBLIC_URL}/${key}`;
}

// ─── Main ─────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);
  const isAll = args.includes("--all");
  const isRange = args.includes("--range");

  // Get list of rendered files
  let filesToUpload = [];

  if (isAll) {
    filesToUpload = readdirSync(RENDERS_DIR)
      .filter((f) => f.endsWith(".png") && f.startsWith("verse_"))
      .sort();
  } else if (isRange) {
    const rangeIdx = args.indexOf("--range");
    const start = args[rangeIdx + 1];
    const end = args[rangeIdx + 2];
    const startFile = `verse_${start.replace(".", "_")}.png`;
    const endFile = `verse_${end.replace(".", "_")}.png`;

    const allFiles = readdirSync(RENDERS_DIR)
      .filter((f) => f.endsWith(".png") && f.startsWith("verse_"))
      .sort();

    const startIdx = allFiles.indexOf(startFile);
    const endIdx = allFiles.indexOf(endFile);

    if (startIdx === -1 || endIdx === -1) {
      console.error(`❌ Range files not found. Make sure renders exist.`);
      process.exit(1);
    }

    filesToUpload = allFiles.slice(startIdx, endIdx + 1);
  } else {
    // Single verse
    const verseId = args[0];
    if (!verseId) {
      console.log("Usage: node src/upload-to-r2.js <verse_id | --all | --range start end>");
      process.exit(1);
    }
    filesToUpload = [`verse_${verseId.replace(".", "_")}.png`];
  }

  console.log(`\n☁️  Uploading ${filesToUpload.length} file(s) to R2...\n`);

  let uploaded = 0;
  let failed = 0;

  for (const filename of filesToUpload) {
    try {
      const url = await uploadFile(filename);
      uploaded++;
      console.log(`   ✅ ${filename} → ${url}`);
    } catch (err) {
      failed++;
      console.error(`   ❌ ${filename}: ${err.message}`);
    }
  }

  console.log(`\n🎉 Done! ${uploaded} uploaded, ${failed} failed`);
  console.log(`   📂 Public base: ${PUBLIC_URL}/comics/\n`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
