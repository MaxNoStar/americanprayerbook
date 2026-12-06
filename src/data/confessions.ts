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
  "These are other confessions of the Reformation, in historic English, to be read beside the Articles of Religion. The Augsburg Confession is taken from the Triglotta of 1921, and the rest follow the received texts of the sixteenth and seventeenth centuries.";
