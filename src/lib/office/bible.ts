import { asset } from "../base-path.ts";
import type { PsalmTextId, Translation } from "./types";
import { bookFallbacks, cleanVerseText, parseLesson, type VerseRef } from "./scripture";
import type { BibleBookMeta } from "./bible-catalog";

export type { BibleBookMeta, Testament } from "./bible-catalog";
export { adjacentChapter, groupBooks, resolvePlace, testamentOf } from "./bible-catalog";

export type LoadedVerse = {
  book: string;
  chapter: number;
  verse: number;
  text: string;
};

type BibleId = Translation | "bcp1928";
type ChapterMap = Record<string, Record<string, string>>;

const cache = new Map<string, ChapterMap>();

async function loadBook(translation: BibleId, book: string): Promise<ChapterMap | null> {
  for (const id of bookFallbacks(book)) {
    const key = `${translation}:${id}`;
    const hit = cache.get(key);
    if (hit) return hit;
    try {
      const res = await fetch(asset(`bible/${translation}/${id}.json`));
      if (!res.ok) continue;
      const data = (await res.json()) as ChapterMap;
      cache.set(key, data);
      return data;
    } catch {
      continue;
    }
  }
  return null;
}

export async function loadRanges(
  refs: VerseRef[],
  translation: BibleId,
): Promise<LoadedVerse[]> {
  const verses: LoadedVerse[] = [];
  for (const ref of refs) {
    const book = await loadBook(translation, ref.book);
    if (!book) continue;
    const chapter = book[String(ref.chapter)];
    if (!chapter) continue;
    const numbers = Object.keys(chapter)
      .map(Number)
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);
    for (const n of numbers) {
      if (n < ref.from) continue;
      if (n > ref.to) break;
      verses.push({
        book: ref.book,
        chapter: ref.chapter,
        verse: n,
        text: cleanVerseText(ref.chapter, n, chapter[String(n)] ?? ""),
      });
    }
  }
  return verses;
}

export async function loadLesson(
  reference: string,
  translation: Translation,
): Promise<LoadedVerse[]> {
  return loadRanges(parseLesson(reference), translation);
}

export async function loadPsalms(
  psalms: { psalm: number; from?: number; to?: number }[],
  translation: Translation,
  psalmText: PsalmTextId = "bible",
): Promise<{ heading: string; verses: LoadedVerse[]; latin?: string }[]> {
  const source: BibleId = psalmText === "bcp1928" ? "bcp1928" : translation;
  const titles = source === "bcp1928" ? await loadCoverdaleTitles() : {};
  const out: { heading: string; verses: LoadedVerse[]; latin?: string }[] = [];
  for (const p of psalms) {
    const refs: VerseRef[] = [
      { book: "psa", chapter: p.psalm, from: p.from ?? 1, to: p.to ?? 999 },
    ];
    const verses = await loadRanges(refs, source);
    const latin = titles[String(p.psalm)];
    const heading =
      p.from && p.to ? `Psalm ${p.psalm}:${p.from}–${p.to}` : `Psalm ${p.psalm}`;
    out.push({ heading, verses, latin });
  }
  return out;
}

async function loadCoverdaleTitles(): Promise<Record<string, string>> {
  const book = await loadBook("bcp1928", "psa");
  if (!book) return {};
  const raw = book["_titles"] as unknown as Record<string, string> | undefined;
  return raw ?? {};
}

export function prefetchBooks(translation: Translation, books: string[]) {
  for (const b of books) void loadBook(translation, b);
}

const manifestCache = new Map<Translation, BibleBookMeta[]>();

export async function loadManifest(translation: Translation): Promise<BibleBookMeta[]> {
  const hit = manifestCache.get(translation);
  if (hit) return hit;
  const res = await fetch(asset(`bible/${translation}/manifest.json`));
  if (!res.ok) return [];
  const data = (await res.json()) as BibleBookMeta[];
  manifestCache.set(translation, data);
  return data;
}

export async function loadChapter(
  translation: Translation,
  book: string,
  chapter: number,
): Promise<LoadedVerse[]> {
  return loadRanges([{ book, chapter, from: 1, to: 999 }], translation);
}
