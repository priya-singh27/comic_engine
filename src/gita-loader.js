import { readFileSync } from "fs";
import { CONFIG } from "./config.js";

// ─── Load raw JSON files ─────────────────────────────────
export function loadGitaData() {
  const p = CONFIG.gitaDataPath;
  return {
    verses: JSON.parse(readFileSync(`${p}/verse.json`, "utf-8")),
    translations: JSON.parse(readFileSync(`${p}/translation.json`, "utf-8")),
    chapters: JSON.parse(readFileSync(`${p}/chapters.json`, "utf-8")),
  };
}

// ─── Enrich a single verse with translations + chapter ───
export function getVerseWithTranslations(data, chapterNum, verseNum) {
  const verse = data.verses.find(
    (v) => v.chapter_number === chapterNum && v.verse_number === verseNum
  );
  if (!verse) return null;

  const hindi = data.translations.find(
    (t) => t.verse_id === verse.id && t.lang === "hindi"
  );
  const english = data.translations.find(
    (t) => t.verse_id === verse.id && t.lang === "english"
  );
  const chapter = data.chapters.find((c) => c.chapter_number === chapterNum);

  return {
    id: `${chapterNum}.${verseNum}`,
    chapter_number: chapterNum,
    verse_number: verseNum,
    chapter_name: chapter?.name_translation || "",
    chapter_name_hindi: chapter?.name || "",
    sanskrit: verse.text,
    transliteration: verse.transliteration,
    word_meanings: verse.word_meanings,
    translation_hindi: hindi?.description || "N/A",
    translation_english: english?.description || "N/A",
  };
}
