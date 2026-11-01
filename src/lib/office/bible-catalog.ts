export type BibleBookMeta = {
  id: string;
  name: string;
  chapters: number;
  verses: number;
  apocrypha: boolean;
};

export type Testament = "ot" | "apocrypha" | "nt";

const NT_IDS = new Set([
  "mat", "mrk", "luk", "jhn", "act", "rom", "1co", "2co", "gal", "eph", "php", "col",
  "1th", "2th", "1ti", "2ti", "tit", "phm", "heb", "jas", "1pe", "2pe", "1jn", "2jn",
  "3jn", "jud", "rev",
]);

const FALLBACK_BOOK: BibleBookMeta = {
  id: "gen",
  name: "Genesis",
  chapters: 50,
  verses: 0,
  apocrypha: false,
};

export function testamentOf(book: BibleBookMeta): Testament {
  if (NT_IDS.has(book.id)) return "nt";
  if (book.apocrypha) return "apocrypha";
  return "ot";
}

export function groupBooks(books: BibleBookMeta[]): Record<Testament, BibleBookMeta[]> {
  const groups: Record<Testament, BibleBookMeta[]> = { ot: [], apocrypha: [], nt: [] };
  for (const book of books) groups[testamentOf(book)].push(book);
  return groups;
}

export function resolvePlace(
  books: BibleBookMeta[],
  bookId: string,
  chapter: number,
): { book: BibleBookMeta; chapter: number } {
  const book = books.find((b) => b.id === bookId) ?? books[0] ?? FALLBACK_BOOK;
  const ch = Math.min(Math.max(1, chapter), Math.max(1, book.chapters));
  return { book, chapter: ch };
}

export function adjacentChapter(
  books: BibleBookMeta[],
  bookId: string,
  chapter: number,
  delta: -1 | 1,
): { book: string; chapter: number } | null {
  const i = books.findIndex((b) => b.id === bookId);
  if (i < 0) return null;
  const book = books[i]!;
  const next = chapter + delta;
  if (next >= 1 && next <= book.chapters) return { book: book.id, chapter: next };
  const neighbor = books[i + delta];
  if (!neighbor) return null;
  return { book: neighbor.id, chapter: delta === 1 ? 1 : neighbor.chapters };
}
