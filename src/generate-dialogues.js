import { readFileSync, writeFileSync, existsSync } from "fs";
import { CONFIG } from "./config.js";
import { loadGitaData, getVerseWithTranslations } from "./gita-loader.js";
import { generateDialogue } from "./api.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadExisting() {
  if (!existsSync(CONFIG.outputPath)) return [];
  try {
    return JSON.parse(readFileSync(CONFIG.outputPath, "utf-8"));
  } catch {
    return [];
  }
}

function saveToDisk(results) {
  writeFileSync(CONFIG.outputPath, JSON.stringify(results, null, 2), "utf-8");
}

function buildVerseList(verseData, isSample) {
  if (isSample) {
    return CONFIG.sampleVerses
      .map((sv) => getVerseWithTranslations(verseData, sv.chapter, sv.verse))
      .filter(Boolean);
  }

  return verseData.verses
    .map((v) =>
      getVerseWithTranslations(verseData, v.chapter_number, v.verse_number)
    )
    .filter(Boolean);
}

function printDialogue(dialogue) {
  const d = dialogue.dialogue;
  console.log(`      📝 ${dialogue.scenario}`);
  console.log(`      💡 ${dialogue.lesson_hinglish}`);
  console.log(`      🗨️  Arjun: "${d.panel_1.text}"`);
  console.log(`      🗨️  Krishna: "${d.panel_2.text}"`);
  console.log(`      🗨️  Arjun: "${d.panel_3.text}"`);
  console.log(`      🗨️  Krishna: "${d.panel_4.text}"`);
  console.log("");
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

async function main() {
  const isSample = process.argv.includes("--sample");
  const startTime = Date.now();

  // 1. Load Gita data
  console.log("📖 Loading Gita verse data...");
  const verseData = loadGitaData();
  console.log(
    `   ${verseData.verses.length} verses, ${verseData.translations.length} translations\n`
  );

  // 2. Print config
  console.log(`⚙️  Model: ${CONFIG.model}`);
  console.log(`⚙️  API: ${CONFIG.baseURL}\n`);

  // 3. Build verse list
  const allVerses = buildVerseList(verseData, isSample);
  console.log(
    isSample
      ? `🧪 SAMPLE MODE — ${allVerses.length} test verses\n`
      : `🚀 FULL MODE — ${allVerses.length} verses to process\n`
  );

  // 4. Load existing and figure out what's left
  const results = loadExisting();
  const existingIds = new Set(results.map((r) => r.verse_id));
  const remaining = allVerses.filter((v) => !existingIds.has(v.id));

  console.log(`   ✅ Already generated: ${existingIds.size}`);
  console.log(`   📝 Remaining: ${remaining.length}\n`);

  if (remaining.length === 0) {
    console.log("🎉 All verses already generated! Nothing to do.");
    return;
  }

  // 5. Generate!
  let generated = 0;
  let failed = 0;

  for (let i = 0; i < remaining.length; i++) {
    const verse = remaining[i];
    const progress = `[${existingIds.size + generated + 1}/${allVerses.length}]`;

    console.log(`   🎨 ${progress} ${verse.id} — ${verse.chapter_name}...`);

    const dialogue = await generateDialogue(verse);

    if (dialogue) {
      // Build entry
      const entry = {
        verse_id: verse.id,
        chapter_number: verse.chapter_number,
        verse_number: verse.verse_number,
        chapter_name: verse.chapter_name,
        sanskrit: verse.sanskrit,
        transliteration: verse.transliteration,
        translation_hindi: verse.translation_hindi,
        translation_english: verse.translation_english,
        scenario: dialogue.scenario,
        lesson_hinglish: dialogue.lesson_hinglish,
        dialogue: dialogue.dialogue,
        reviewed: false,
        generated_at: new Date().toISOString(),
      };

      results.push(entry);
      generated++;

      // 💾 Save after every verse (crash-safe!)
      if (generated % CONFIG.saveEvery === 0) {
        saveToDisk(results);
      }

      printDialogue(dialogue);

      // ETA calculation
      if (generated % 10 === 0 && generated > 0) {
        const elapsed = (Date.now() - startTime) / 1000;
        const avgPerVerse = elapsed / generated;
        const eta = avgPerVerse * (remaining.length - i - 1);
        console.log(
          `   ⏱️  ${generated} done, ~${formatTime(eta)} remaining\n`
        );
      }
    } else {
      failed++;
    }

    // Delay between calls
    await sleep(CONFIG.delayBetweenCalls);
  }

  // Final save
  saveToDisk(results);

  // 6. Summary
  const totalTime = (Date.now() - startTime) / 1000;
  console.log(`\n${"═".repeat(50)}`);
  console.log(`✅ COMPLETE!`);
  console.log(`   Generated: ${generated} new dialogues`);
  console.log(`   Failed: ${failed}`);
  console.log(`   Skipped: ${existingIds.size} (already existed)`);
  console.log(`   Total in file: ${results.length}`);
  console.log(`   Time: ${formatTime(totalTime)}`);
  console.log(`   Saved to: ${CONFIG.outputPath}`);
  console.log(`${"═".repeat(50)}`);
}

main().catch(console.error);
