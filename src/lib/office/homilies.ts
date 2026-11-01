import { asset } from "../base-path.ts";
import type { Homily, HomilyMeta, HomilyPart } from "@/data/homilies";
import type { LoadedVerse } from "./bible";

const ABBREV = new Set(
  [
    "st",
    "s",
    "mr",
    "dr",
    "gen",
    "exod",
    "lev",
    "num",
    "deut",
    "josh",
    "judg",
    "sam",
    "kgs",
    "chron",
    "ezr",
    "neh",
    "esth",
    "ps",
    "prov",
    "eccl",
    "cant",
    "isa",
    "jer",
    "lam",
    "ezek",
    "dan",
    "hos",
    "joel",
    "amos",
    "obad",
    "jon",
    "mic",
    "nah",
    "hab",
    "zeph",
    "hag",
    "zech",
    "mal",
    "wisd",
    "ecclus",
    "bar",
    "tob",
    "jdt",
    "macc",
    "matt",
    "matth",
    "mark",
    "luke",
    "luc",
    "john",
    "joh",
    "act",
    "acts",
    "rom",
    "cor",
    "gal",
    "eph",
    "phil",
    "col",
    "thes",
    "thess",
    "tim",
    "tit",
    "philem",
    "heb",
    "jam",
    "jas",
    "pet",
    "rev",
    "apoc",
    "chap",
    "cap",
    "viz",
    "etc",
    "vol",
    "ms",
    "mss",
  ].map((w) => w.toLowerCase()),
);

let catalogCache: HomilyMeta[] | null = null;
const homilyCache = new Map<string, Homily>();

export async function loadHomilyCatalog(): Promise<HomilyMeta[]> {
  if (catalogCache) return catalogCache;
  const res = await fetch(asset("homilies/manifest.json"));
  if (!res.ok) return [];
  const data = (await res.json()) as HomilyMeta[];
  catalogCache = data;
  return data;
}

export async function loadHomily(id: string): Promise<Homily | null> {
  const hit = homilyCache.get(id);
  if (hit) return hit;
  try {
    const res = await fetch(asset(`homilies/${id}.json`));
    if (!res.ok) return null;
    const data = (await res.json()) as Homily;
    if (!data?.id || !Array.isArray(data.parts)) return null;
    homilyCache.set(id, data);
    return data;
  } catch {
    return null;
  }
}

/** Split homily prose into sentence-sized RSVP units, leaving common abbreviations intact. */
export function splitSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const out: string[] = [];
  let start = 0;
  const re = /[.!?]["”’']?(?:\s+|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(trimmed))) {
    const end = m.index + m[0].length;
    const piece = trimmed.slice(start, end);
    const last = (piece.trim().split(/\s+/).pop() ?? "").replace(/["”’']+$/g, "");
    const bare = last.replace(/[.!?]+$/g, "");
    const next = trimmed.slice(end).trimStart();
    const nextStarts = next.length === 0 || /^[A-Z“"‘]/.test(next);
    if (nextStarts && !ABBREV.has(bare.toLowerCase())) {
      const t = piece.trim();
      if (t) out.push(t);
      start = end;
    }
  }
  const rest = trimmed.slice(start).trim();
  if (rest) out.push(rest);
  return out.length ? out : [trimmed];
}

export function partParagraphs(part: HomilyPart): string[] {
  return part.paragraphs;
}

export function partTitle(part: HomilyPart): string {
  return part.title;
}

export function homilyToVerses(homily: Homily, partN?: number): LoadedVerse[] {
  const parts = partN ? homily.parts.filter((p) => p.n === partN) : homily.parts;
  const verses: LoadedVerse[] = [];
  for (const part of parts) {
    let verse = 1;
    for (const para of partParagraphs(part)) {
      for (const sentence of splitSentences(para)) {
        verses.push({
          book: homily.id,
          chapter: part.n,
          verse,
          text: sentence,
        });
        verse += 1;
      }
    }
  }
  return verses;
}

export function roman(n: number): string {
  const ones = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
  const tens = ["", "X", "XX", "XXX", "XL", "L", "LX", "LXX", "LXXX", "XC"];
  if (!Number.isInteger(n) || n < 1 || n > 99) return String(n);
  return `${tens[Math.floor(n / 10)]}${ones[n % 10]}`;
}
