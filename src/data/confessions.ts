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
  "Other confessions of the Reformation, in historic English, to read beside the Articles of Religion. The Augsburg Confession is from the 1921 Triglotta; the rest follow the received sixteenth- and seventeenth-century texts.";
