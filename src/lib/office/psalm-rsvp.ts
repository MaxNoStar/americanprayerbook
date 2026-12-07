import type { LoadedVerse } from "./bible";
import type { RsvpTarget } from "../ui-store";

/**
 * One psalm, for the one-word reader: its own verses and nothing else. The
 * Gloria Patri after it is said from the page, not read here.
 */
export function psalmRsvp(group: { heading: string; verses: LoadedVerse[] }): RsvpTarget {
  return { title: group.heading, subtitle: "The Psalms", verses: group.verses };
}
