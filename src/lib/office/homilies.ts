import { fetchJson, requireJson } from "../content.ts";
import type { Homily, HomilyMeta } from "@/data/homilies";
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

export function loadHomilyCatalog(): Promise<HomilyMeta[]> {
  return requireJson<HomilyMeta[]>("homilies/manifest.json");
}

/** Null when there is no such homily; rejects when it could not be loaded. */
export async function loadHomily(id: string): Promise<Homily | null> {
  const data = await fetchJson<Homily>(`homilies/${id}.json`);
  return data?.id && Array.isArray(data.parts) ? data : null;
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

export type DocumentPart = { n: number; title: string; paragraphs: string[] };

/**
 * A homily or a confession in sentences, for RSVP: the part stands for the
 * chapter, and each sentence for a verse. All its parts, or the one given.
 */
export function documentToVerses(
  doc: { id: string; parts: DocumentPart[] },
  partN?: number,
): LoadedVerse[] {
  const parts = partN ? doc.parts.filter((p) => p.n === partN) : doc.parts;
  return parts.flatMap((part) =>
    part.paragraphs
      .flatMap(splitSentences)
      .map((text, i) => ({ book: doc.id, chapter: part.n, verse: i + 1, text })),
  );
}

export function roman(n: number): string {
  const ones = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
  const tens = ["", "X", "XX", "XXX", "XL", "L", "LX", "LXX", "LXXX", "XC"];
  if (!Number.isInteger(n) || n < 1 || n > 99) return String(n);
  return `${tens[Math.floor(n / 10)]}${ones[n % 10]}`;
}
