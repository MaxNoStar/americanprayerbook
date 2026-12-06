import { GLORIA_PATRI } from "../../data/liturgy.ts";
import type { LoadedVerse } from "./bible";
import type { RsvpWord } from "./rsvp";

/**
 * No psalm has a verse 0, in any of the three texts, so the Gloria Patri is
 * given that number to set it apart from the psalm it follows.
 */
const GLORIA = 0;

/** What the reader is given for one psalm. The same shape as `RsvpTarget`. */
export type PsalmRsvp = {
  title: string;
  subtitle: string;
  verses: LoadedVerse[];
  placeLabel: (word: RsvpWord) => string;
};

function place(word: RsvpWord): string {
  return word.verse === GLORIA ? "Gloria Patri" : `v. ${word.verse}`;
}

/**
 * One psalm for the reader, ending with the Gloria Patri as the page does.
 * The psalms were read as one stream, and the Gloria after each was lost.
 */
export function psalmRsvp(group: { heading: string; verses: LoadedVerse[] }): PsalmRsvp {
  const last = group.verses.at(-1);
  const gloria: LoadedVerse[] = last
    ? [{ book: last.book, chapter: last.chapter, verse: GLORIA, text: GLORIA_PATRI }]
    : [];
  return {
    title: group.heading,
    subtitle: "The Psalms",
    verses: [...group.verses, ...gloria],
    placeLabel: place,
  };
}
