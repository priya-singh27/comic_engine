import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { resolve } from "path";

const TEMPLATE_PATH = "./templates/four-panel.html";
const DATA_PATH = "./data/gita_comic_content.json";
const OUTPUT_DIR = "./output/previews";

// Ensure output directory exists
mkdirSync(OUTPUT_DIR, { recursive: true });

// Load template and data
const template = readFileSync(TEMPLATE_PATH, "utf-8");
const verses = JSON.parse(readFileSync(DATA_PATH, "utf-8"));

function fillTemplate(verse) {
  // Clean up Sanskrit — take first line only
  const sanskritClean = verse.sanskrit.split("\n")[0].trim();

  let html = template
    .replace(/\{\{VERSE_ID\}\}/g, verse.verse_id)
    .replace(/\{\{CHAPTER_NUMBER\}\}/g, verse.chapter_number)
    .replace(/\{\{CHAPTER_NAME\}\}/g, verse.chapter_name)
    .replace(/\{\{SANSKRIT\}\}/g, sanskritClean)
    .replace(/\{\{LESSON_HINGLISH\}\}/g, verse.lesson_hinglish)
    .replace(/\{\{SCENARIO\}\}/g, verse.scenario)
    .replace(/\{\{PANEL_1_POSE\}\}/g, verse.dialogue.panel_1.pose)
    .replace(/\{\{PANEL_1_TEXT\}\}/g, verse.dialogue.panel_1.text)
    .replace(/\{\{PANEL_2_POSE\}\}/g, verse.dialogue.panel_2.pose)
    .replace(/\{\{PANEL_2_TEXT\}\}/g, verse.dialogue.panel_2.text)
    .replace(/\{\{PANEL_3_POSE\}\}/g, verse.dialogue.panel_3.pose)
    .replace(/\{\{PANEL_3_TEXT\}\}/g, verse.dialogue.panel_3.text)
    .replace(/\{\{PANEL_4_POSE\}\}/g, verse.dialogue.panel_4.pose)
    .replace(/\{\{PANEL_4_TEXT\}\}/g, verse.dialogue.panel_4.text);

  // Fix image paths for output directory (go up 2 levels)
  html = html.replace(/\.\.\/assets/g, "../../assets");

  return html;
}

// ─── Main ────────────────────────────────────────────────

const args = process.argv.slice(2);
const isAll = args.includes("--all");
const verseId = args.find((a) => !a.startsWith("--"));

if (isAll) {
  // Generate all previews
  console.log(`🖼️  Generating ${verses.length} preview pages...\n`);

  for (const verse of verses) {
    const html = fillTemplate(verse);
    const filename = `${verse.verse_id.replace(".", "_")}.html`;
    writeFileSync(`${OUTPUT_DIR}/${filename}`, html, "utf-8");
    console.log(`   ✅ ${verse.verse_id} → ${filename}`);
  }

  console.log(`\n🎉 Done! ${verses.length} previews in ${OUTPUT_DIR}/`);
} else {
  // Generate single preview
  const target = verseId || verses[0]?.verse_id;
  const verse = verses.find((v) => v.verse_id === target);

  if (!verse) {
    console.error(`❌ Verse "${target}" not found in data.`);
    console.log(`   Available: ${verses.slice(0, 5).map((v) => v.verse_id).join(", ")}...`);
    process.exit(1);
  }

  const html = fillTemplate(verse);
  const filename = `preview_${verse.verse_id.replace(".", "_")}.html`;
  const outputPath = resolve(OUTPUT_DIR, filename);
  writeFileSync(outputPath, html, "utf-8");

  console.log(`🖼️  Preview generated for verse ${verse.verse_id}`);
  console.log(`   📝 "${verse.lesson_hinglish}"`);
  console.log(`   📂 ${outputPath}`);
  console.log(`\n   Open in browser: file://${outputPath}`);
}
