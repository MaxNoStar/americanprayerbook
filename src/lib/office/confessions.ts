import { asset } from "../base-path.ts";
import type { Confession, ConfessionMeta } from "@/data/confessions";
import type { LoadedVerse } from "./bible.ts";
import { splitSentences } from "./homilies.ts";

let catalogCache: ConfessionMeta[] | null = null;
const confessionCache = new Map<string, Confession>();

export async function loadConfessionCatalog(): Promise<ConfessionMeta[]> {
  if (catalogCache) return catalogCache;
  const res = await fetch(asset("confessions/manifest.json"));
  if (!res.ok) return [];
  const data = (await res.json()) as ConfessionMeta[];
  catalogCache = data;
  return data;
}

export async function loadConfession(id: string): Promise<Confession | null> {
  const hit = confessionCache.get(id);
  if (hit) return hit;
  try {
    const res = await fetch(asset(`confessions/${id}.json`));
    if (!res.ok) return null;
    const data = (await res.json()) as Confession;
    if (!data?.id || !Array.isArray(data.parts)) return null;
    confessionCache.set(id, data);
    return data;
  } catch {
    return null;
  }
}

export function confessionToVerses(doc: Confession, partN?: number): LoadedVerse[] {
  const parts = partN ? doc.parts.filter((p) => p.n === partN) : doc.parts;
  const verses: LoadedVerse[] = [];
  for (const part of parts) {
    let verse = 1;
    for (const para of part.paragraphs) {
      for (const sentence of splitSentences(para)) {
        verses.push({
          book: doc.id,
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
