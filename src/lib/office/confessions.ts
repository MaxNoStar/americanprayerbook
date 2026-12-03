import { fetchJson, requireJson } from "../content.ts";
import type { Confession, ConfessionMeta } from "@/data/confessions";

export function loadConfessionCatalog(): Promise<ConfessionMeta[]> {
  return requireJson<ConfessionMeta[]>("confessions/manifest.json");
}

/** Null when there is no such confession; rejects when it could not be loaded. */
export async function loadConfession(id: string): Promise<Confession | null> {
  const data = await fetchJson<Confession>(`confessions/${id}.json`);
  return data?.id && Array.isArray(data.parts) ? data : null;
}
