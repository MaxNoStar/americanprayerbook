/** Books of Homilies appointed in Article XXXV, from the 1687 authorised edition (EEBO-TCP A32977, CC0). */

export type HomilyPart = {
  n: number;
  title: string;
  paragraphs: string[];
};

export type Homily = {
  id: string;
  book: 1 | 2;
  n: number;
  title: string;
  fullTitle: string;
  parts: HomilyPart[];
};

export type HomilyMeta = {
  id: string;
  book: 1 | 2;
  n: number;
  title: string;
  parts: number;
  paragraphs: number;
  words: number;
};

export const HOMILIES_PREFACE =
  "The Homilies were appointed to be read in churches, and the Thirty-fifth Article commends them. The American Prayer Book receives their doctrine, though it does not require them to be read in public worship.";

export const HOMILY_BOOKS = [
  {
    book: 1 as const,
    kicker: "The First Book · 1547",
    title: "Certain Sermons or Homilies",
    blurb: "Twelve sermons set forth in the time of Edward the Sixth, chiefly by Thomas Cranmer.",
  },
  {
    book: 2 as const,
    kicker: "The Second Book · 1563",
    title: "The Second Tome of Homilies",
    blurb: "Twenty-one sermons of the reign of Elizabeth, chiefly by John Jewel, with the Homily against Rebellion of 1571.",
  },
];
