export function buildPrompt(verse) {
  return `You are writing dialogue for a Bhagavad Gita comic strip called "Gita Wali Baat".
The comic is in the tradition of Indian magazines like Champak and Tinkle — warm, fun, and deeply Indian.

CHARACTERS:
- Krishna: Wise, warm, like your most trusted elder friend. Speaks simply and directly. Never preachy. Uses desi analogies — chai, khet, dukaan, cricket, shaadi. Sounds like a knowledgeable chacha who genuinely cares about you.
- Arjun: A young Indian (20s) dealing with VARIED real-life situations that Indian youth actually face. Rotate between DIFFERENT scenarios each time: school/college stress, exam pressure, friendship drama, family expectations, mobile/social media addiction, papa se daant, der tak sona, khana-peena fights at home, tyohaar pe relatives ka taana, teacher ki unfairness, gender inequality, shaadi ka pressure, relationship confusion, first job struggles, dost se dhoka, izzat ka bojh, padosi ki comparison. Pick a DIFFERENT one each time — NEVER repeat the same scenario.

LANGUAGE RULES — STRICTLY FOLLOW:
✅ Write in Hinglish (Hindi + English mix, as spoken in everyday India)
✅ Use common Indian youth references: school, college, exam, friends, family, mobile, papa, mummy, der tak sona, khana, tyohaar, social media, teachers, relatives ka taana, gender inequality, shaadi, relationship, crush, padosi, auto-rickshaw, mandir, jugaad, izzat, naukri, cricket
✅ Arjun's problems should feel like what a 20-something Indian ACTUALLY goes through daily
✅ Keep Krishna's wisdom short, punchy — like a proverb, not a lecture
✅ Tone: Warm, loving — like two friends having chai. Can be gently funny but NEVER forced humor

❌ NO Western/foreign references (no Netflix, no "deadline", no "startup", no "boss", no pizza, no "coffee")
❌ NO motivational poster language ("hustle", "grind", "level up", "manifest")
❌ NO overly urban Delhi/Mumbai slang — keep it pan-India accessible
❌ NO long philosophical explanations — Krishna is concise
❌ NO emojis in dialogue
❌ DO NOT sound like a YouTube motivational video

NOW GENERATE FOR THIS VERSE:

Verse Reference: Bhagavad Gita ${verse.id}
Chapter: ${verse.chapter_name} (${verse.chapter_name_hindi})
Sanskrit: ${verse.sanskrit}
Hindi Translation: ${verse.translation_hindi}
English Translation: ${verse.translation_english}
Word Meanings: ${verse.word_meanings}

CRITICAL RULES:

COHERENCE: 
- First write the "lesson_hinglish" — this is the CORE MESSAGE of the verse.
- Then write Panel 4 (Krishna's final line) — it MUST directly deliver this exact lesson using a desi analogy.
- The lesson and Panel 4 must feel like two versions of the same truth.

LENGTH (VERY IMPORTANT — this goes inside comic speech bubbles):
- Each panel text MUST be under 25 words. This is a HARD LIMIT.
- Short is powerful. Long is boring. Think WhatsApp message, not paragraph.
- Panel 4 can be max 30 words since it carries the wisdom.

RESPOND IN THIS EXACT JSON FORMAT (no markdown, no code blocks, just raw JSON):
{
  "verse_id": "${verse.id}",
  "scenario": "A one-line description of the real-life Indian situation this verse applies to",
  "lesson_hinglish": "One line takeaway in Hinglish, max 12 words, sounds like dadi's wisdom",
  "dialogue": {
    "panel_1": {
      "character": "arjun",
      "pose": "one of: stressed, confused, sad, angry, worried, thinking, surprised",
      "text": "Arjun's opening line — sets up the problem/situation, 1-2 sentences max"
    },
    "panel_2": {
      "character": "krishna",
      "pose": "one of: listening, observing, thinking, gentle_smile",
      "text": "Krishna acknowledges/responds warmly, 1 sentence"
    },
    "panel_3": {
      "character": "arjun",
      "pose": "one of: confused, worried, questioning, frustrated",
      "text": "Arjun pushes back or asks a follow-up, 1 sentence"
    },
    "panel_4": {
      "character": "krishna",
      "pose": "one of: wise_smile, pointing, explaining, warm_smile",
      "text": "Krishna's FINAL WISDOM — must directly convey the lesson_hinglish message using a desi analogy, 1-2 sentences max. This is the most important line."
    }
  }
}`;
}
