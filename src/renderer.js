/**
 * Puppeteer Renderer — HTML comic template → PNG image
 *
 * Usage:
 *   node src/renderer.js 1.1          → Render single verse
 *   node src/renderer.js --all        → Render all verses
 *   node src/renderer.js --range 1.1 1.10  → Render a range
 *
 * Output: ./output/renders/verse_1_1.png
 */

import puppeteer from "puppeteer";
import { readFileSync, writeFileSync, mkdirSync, unlinkSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

// ─── Paths ────────────────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, "..");

const TEMPLATE_PATH = resolve(ROOT, "templates/comic-page.html");
const DATA_PATH = resolve(ROOT, "data/gita_comic_content.json");
const OUTPUT_DIR = resolve(ROOT, "output/renders");

// ─── Setup ────────────────────────────────────────────────
mkdirSync(OUTPUT_DIR, { recursive: true });

const template = readFileSync(TEMPLATE_PATH, "utf-8");
const verses = JSON.parse(readFileSync(DATA_PATH, "utf-8"));

// ─── Template Filler ──────────────────────────────────────
function fillTemplate(verse) {
  let html = template
    .replace(/\{\{VERSE_ID\}\}/g, verse.verse_id)
    .replace(/\{\{SCENARIO\}\}/g, verse.scenario || "")
    .replace(/\{\{PANEL_1_TEXT\}\}/g, verse.dialogue.panel_1.text)
    .replace(/\{\{PANEL_2_TEXT\}\}/g, verse.dialogue.panel_2.text)
    .replace(/\{\{PANEL_3_TEXT\}\}/g, verse.dialogue.panel_3.text)
    .replace(/\{\{PANEL_4_TEXT\}\}/g, verse.dialogue.panel_4.text);

  // Convert relative paths to absolute paths for Puppeteer
  // Template is in /templates/, images reference ../assets/ → need absolute path
  const assetsAbsolute = resolve(ROOT, "assets");
  html = html.replace(/\.\.\/assets/g, assetsAbsolute);

  return html;
}

// ─── Renderer ─────────────────────────────────────────────
const TEMP_HTML = resolve(ROOT, "output/renders/_temp_render.html");

async function renderVerse(browser, verse) {
  const page = await browser.newPage();

  // Set viewport to match comic page width
  await page.setViewport({ width: 600, height: 900, deviceScaleFactor: 2 });

  // Write filled HTML to a temp file so local images resolve correctly
  const html = fillTemplate(verse);
  writeFileSync(TEMP_HTML, html, "utf-8");

  await page.goto(`file://${TEMP_HTML}`, { waitUntil: "networkidle0" });

  // Wait for fonts to load
  await page.evaluate(() => document.fonts.ready);

  // Screenshot just the comic page element
  const comicPage = await page.$(".comic-page");
  const filename = `verse_${verse.verse_id.replace(".", "_")}.png`;
  const outputPath = resolve(OUTPUT_DIR, filename);

  await comicPage.screenshot({
    path: outputPath,
    type: "png",
  });

  await page.close();
  return outputPath;
}

// ─── CLI Entry Point ──────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);
  const isAll = args.includes("--all");
  const isRange = args.includes("--range");

  let versesToRender = [];

  if (isAll) {
    versesToRender = verses;
  } else if (isRange) {
    const rangeIdx = args.indexOf("--range");
    const start = args[rangeIdx + 1];
    const end = args[rangeIdx + 2];
    const startIdx = verses.findIndex((v) => v.verse_id === start);
    const endIdx = verses.findIndex((v) => v.verse_id === end);

    if (startIdx === -1 || endIdx === -1) {
      console.error(`❌ Invalid range: ${start} to ${end}`);
      process.exit(1);
    }

    versesToRender = verses.slice(startIdx, endIdx + 1);
  } else {
    // Single verse
    const verseId = args[0];
    const verse = verses.find((v) => v.verse_id === verseId);

    if (!verse) {
      console.error(`❌ Verse "${verseId}" not found.`);
      console.log(`   Available: ${verses.slice(0, 5).map((v) => v.verse_id).join(", ")}...`);
      process.exit(1);
    }

    versesToRender = [verse];
  }

  console.log(`\n🎨 Rendering ${versesToRender.length} comic(s)...\n`);

  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const startTime = Date.now();
  let rendered = 0;

  for (const verse of versesToRender) {
    try {
      const outputPath = await renderVerse(browser, verse);
      rendered++;
      console.log(`   ✅ ${verse.verse_id} → ${outputPath.split("/").pop()}`);
    } catch (err) {
      console.error(`   ❌ ${verse.verse_id} failed: ${err.message}`);
    }
  }

  await browser.close();

  // Clean up temp file
  try { unlinkSync(TEMP_HTML); } catch {}

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n🎉 Done! ${rendered}/${versesToRender.length} rendered in ${elapsed}s`);
  console.log(`   📂 Output: ${OUTPUT_DIR}\n`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
