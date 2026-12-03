import { fetchJson, requireJson } from "../content.ts";
import type { Confession, ConfessionMeta } from "@/data/confessions";
import type { LoadedVerse } from "./bible.ts";
import { splitSentences } from "./homilies.ts";

export function loadConfessionCatalog(): Promise<ConfessionMeta[]> {
  return requireJson<ConfessionMeta[]>("confessions/manifest.json");
}

/** Null when there is no such confession; rejects when it could not be loaded. */
export async function loadConfession(id: string): Promise<Confession | null> {
  const data = await fetchJson<Confession>(`confessions/${id}.json`);
  return data?.id && Array.isArray(data.parts) ? data : null;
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
