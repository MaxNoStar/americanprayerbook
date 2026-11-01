import type { LoadedVerse } from "./bible";
import type { RsvpTheme } from "./types";

export type { RsvpTheme };

export type RsvpWord = {
  text: string;
  orp: number;
  verse: number;
  book: string;
  chapter: number;
  pause: number;
};

const LETTER = /[A-Za-z\u00C0-\u024F']/;

export function orpIndex(word: string): number {
  let n = 0;
  for (const ch of word) if (LETTER.test(ch)) n += 1;
  if (n <= 1) return 0;
  if (n <= 5) return 1;
  if (n <= 9) return 2;
  if (n <= 13) return 3;
  return 4;
}

export function pauseFor(word: string): number {
  const trimmed = word.replace(/["'”’]+$/g, "");
  let p = 1;
  if (/[.!?]$/.test(trimmed)) p = 2.2;
  else if (/[:;]$/.test(trimmed)) p = 1.6;
  else if (/,$/.test(trimmed)) p = 1.35;
  if (word.length >= 12) p *= 1.15;
  return p;
}

export function tokenizeVerses(verses: LoadedVerse[]): RsvpWord[] {
  const out: RsvpWord[] = [];
  for (const v of verses) {
    const parts = v.text.split(/\s+/).filter(Boolean);
    for (const text of parts) {
      const letters = [...text];
      let letterI = 0;
      let orp = 0;
      const target = orpIndex(text);
      for (let i = 0; i < letters.length; i++) {
        if (LETTER.test(letters[i]!)) {
          if (letterI === target) {
            orp = i;
            break;
          }
          letterI += 1;
        }
      }
      out.push({
        text,
        orp,
        verse: v.verse,
        book: v.book,
        chapter: v.chapter,
        pause: pauseFor(text),
      });
    }
  }
  return out;
}

export function splitOrp(word: RsvpWord): { before: string; orp: string; after: string } {
  const chars = [...word.text];
  const i = Math.min(word.orp, Math.max(0, chars.length - 1));
  return {
    before: chars.slice(0, i).join(""),
    orp: chars[i] ?? "",
    after: chars.slice(i + 1).join(""),
  };
}

export function clampWpm(n: number): number {
  if (!Number.isFinite(n)) return 300;
  return Math.min(700, Math.max(150, Math.round(n)));
}

export function wordDelayMs(word: RsvpWord, wpm: number): number {
  return Math.round((60000 / clampWpm(wpm)) * word.pause);
}

export function verseKey(word: RsvpWord): string {
  return `${word.book}:${word.chapter}:${word.verse}`;
}

function clampIndex(words: RsvpWord[], index: number): number {
  if (words.length === 0) return 0;
  return Math.min(Math.max(0, index), words.length - 1);
}

/** First word of the current verse, or of the previous verse if already there. */
export function prevVerseIndex(words: RsvpWord[], index: number): number {
  if (words.length === 0) return 0;
  const i = clampIndex(words, index);
  const key = verseKey(words[i]!);
  let start = i;
  while (start > 0 && verseKey(words[start - 1]!) === key) start -= 1;
  if (i > start) return start;
  if (start === 0) return 0;
  const prevKey = verseKey(words[start - 1]!);
  let p = start - 1;
  while (p > 0 && verseKey(words[p - 1]!) === prevKey) p -= 1;
  return p;
}

/** First word of the next verse, or the current index if there is none. */
export function nextVerseIndex(words: RsvpWord[], index: number): number {
  if (words.length === 0) return 0;
  const i = clampIndex(words, index);
  const key = verseKey(words[i]!);
  let n = i + 1;
  while (n < words.length && verseKey(words[n]!) === key) n += 1;
  return n >= words.length ? i : n;
}
