/** Reformation confessions in historic public-domain English. */

export type ConfessionPart = {
  n: number;
  title: string;
  paragraphs: string[];
};

export type Confession = {
  id: string;
  title: string;
  year: number;
  kicker: string;
  blurb: string;
  source: string;
  parts: ConfessionPart[];
};

export type ConfessionMeta = {
  id: string;
  title: string;
  year: number;
  kicker: string;
  blurb: string;
  parts: number;
  paragraphs: number;
  words: number;
};

export const CONFESSIONS_PREFACE =
  "Six historic Reformation confessions in public-domain English, kept here to read alongside the Articles of Religion.";
