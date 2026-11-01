import type { PsalmRef } from "./types";

export type VerseRef = {
  book: string;
  chapter: number;
  from: number;
  to: number;
};

/**
 * The WEB files repeat a verse’s own chapter:verse, sometimes with stray semicolons, “LXX”
 * or the “See” of a cross-reference that has lost its target.
 * The KJV file keeps a space where a marked-up LORD or GOD ended: “of the LORD , make”.
 */
export function cleanVerseText(chapter: number, verse: number, text: string): string {
  const ref = `${chapter}:${verse}`.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text
    .replace(new RegExp(`\\s*\\b${ref}\\b(?:\\s+See\\b)?(?:\\s*;)*(?:\\s+LXX)?`, "g"), " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,;:.?!])/g, "$1")
    .trim();
}

export const BOOK_NAMES: Record<string, string> = {
  gen: "Genesis", exo: "Exodus", lev: "Leviticus", num: "Numbers", deu: "Deuteronomy",
  jos: "Joshua", jdg: "Judges", rut: "Ruth", "1sa": "1 Samuel", "2sa": "2 Samuel",
  "1ki": "1 Kings", "2ki": "2 Kings", "1ch": "1 Chronicles", "2ch": "2 Chronicles",
  ezr: "Ezra", neh: "Nehemiah", est: "Esther", job: "Job", psa: "Psalms", pro: "Proverbs",
  ecc: "Ecclesiastes", sng: "Song of Songs", isa: "Isaiah", jer: "Jeremiah",
  lam: "Lamentations", ezk: "Ezekiel", dan: "Daniel", hos: "Hosea", jol: "Joel",
  amo: "Amos", oba: "Obadiah", jon: "Jonah", mic: "Micah", nam: "Nahum", hab: "Habakkuk",
  zep: "Zephaniah", hag: "Haggai", zec: "Zechariah", mal: "Malachi",
  tob: "Tobit", jdt: "Judith", esg: "Greek Esther", wis: "Wisdom", sir: "Ecclesiasticus",
  bar: "Baruch", lje: "Letter of Jeremiah", s3y: "Song of the Three", sus: "Susanna",
  bel: "Bel and the Dragon", "1ma": "1 Maccabees", "2ma": "2 Maccabees", "1es": "1 Esdras",
  man: "Prayer of Manasseh", "2es": "2 Esdras", ps2: "Psalm 151", "3ma": "3 Maccabees",
  "4ma": "4 Maccabees", dag: "Daniel (Greek)",
  mat: "Matthew", mrk: "Mark", luk: "Luke", jhn: "John", act: "Acts", rom: "Romans",
  "1co": "1 Corinthians", "2co": "2 Corinthians", gal: "Galatians", eph: "Ephesians",
  php: "Philippians", col: "Colossians", "1th": "1 Thessalonians", "2th": "2 Thessalonians",
  "1ti": "1 Timothy", "2ti": "2 Timothy", tit: "Titus", phm: "Philemon", heb: "Hebrews",
  jas: "James", "1pe": "1 Peter", "2pe": "2 Peter", "1jn": "1 John", "2jn": "2 John",
  "3jn": "3 John", jud: "Jude", rev: "Revelation",
};

const ALIASES: [string, string][] = [
  ["song of the three children", "s3y"],
  ["song of the three", "s3y"],
  ["three children", "s3y"],
  ["rest of esther", "esg"],
  ["additions to esther", "esg"],
  ["greek esther", "esg"],
  ["ecclesiasticus", "sir"],
  ["sirach", "sir"],
  ["wisdom of solomon", "wis"],
  ["wisdom", "wis"],
  ["prayer of manasseh", "man"],
  ["manasseh", "man"],
  ["bel and the dragon", "bel"],
  ["letter of jeremiah", "lje"],
  ["susanna", "sus"],
  ["baruch", "bar"],
  ["tobit", "tob"],
  ["judith", "jdt"],
  ["1 maccabees", "1ma"],
  ["2 maccabees", "2ma"],
  ["i maccabees", "1ma"],
  ["ii maccabees", "2ma"],
  ["1 esdras", "1es"],
  ["2 esdras", "2es"],
  ["i esdras", "1es"],
  ["ii esdras", "2es"],
  ["song of songs", "sng"],
  ["song of solomon", "sng"],
  ["canticles", "sng"],
  ["ecclesiastes", "ecc"],
  ["lamentations", "lam"],
  ["1 thessalonians", "1th"],
  ["2 thessalonians", "2th"],
  ["i thessalonians", "1th"],
  ["ii thessalonians", "2th"],
  ["1 timothy", "1ti"],
  ["2 timothy", "2ti"],
  ["i timothy", "1ti"],
  ["ii timothy", "2ti"],
  ["1 corinthians", "1co"],
  ["2 corinthians", "2co"],
  ["i corinthians", "1co"],
  ["ii corinthians", "2co"],
  ["1 samuel", "1sa"],
  ["2 samuel", "2sa"],
  ["i samuel", "1sa"],
  ["ii samuel", "2sa"],
  ["1 kings", "1ki"],
  ["2 kings", "2ki"],
  ["i kings", "1ki"],
  ["ii kings", "2ki"],
  ["1 chronicles", "1ch"],
  ["2 chronicles", "2ch"],
  ["i chronicles", "1ch"],
  ["ii chronicles", "2ch"],
  ["1 peter", "1pe"],
  ["2 peter", "2pe"],
  ["i peter", "1pe"],
  ["ii peter", "2pe"],
  ["1 john", "1jn"],
  ["2 john", "2jn"],
  ["3 john", "3jn"],
  ["i john", "1jn"],
  ["ii john", "2jn"],
  ["iii john", "3jn"],
  ["deuteronomy", "deu"],
  ["leviticus", "lev"],
  ["numbers", "num"],
  ["genesis", "gen"],
  ["exodus", "exo"],
  ["joshua", "jos"],
  ["judges", "jdg"],
  ["ruth", "rut"],
  ["ezra", "ezr"],
  ["nehemiah", "neh"],
  ["esther", "est"],
  ["job", "job"],
  ["psalms", "psa"],
  ["psalm", "psa"],
  ["proverbs", "pro"],
  ["isaiah", "isa"],
  ["jeremiah", "jer"],
  ["ezekiel", "ezk"],
  ["daniel", "dan"],
  ["hosea", "hos"],
  ["joel", "jol"],
  ["amos", "amo"],
  ["obadiah", "oba"],
  ["jonah", "jon"],
  ["micah", "mic"],
  ["nahum", "nam"],
  ["habakkuk", "hab"],
  ["zephaniah", "zep"],
  ["haggai", "hag"],
  ["zechariah", "zec"],
  ["malachi", "mal"],
  ["matthew", "mat"],
  ["mark", "mrk"],
  ["luke", "luk"],
  ["john", "jhn"],
  ["acts", "act"],
  ["romans", "rom"],
  ["galatians", "gal"],
  ["ephesians", "eph"],
  ["philippians", "php"],
  ["colossians", "col"],
  ["titus", "tit"],
  ["philemon", "phm"],
  ["hebrews", "heb"],
  ["james", "jas"],
  ["jude", "jud"],
  ["revelation", "rev"],
  ["st. matt", "mat"],
  ["st. mark", "mrk"],
  ["st. luke", "luk"],
  ["st. john", "jhn"],
  ["st matt", "mat"],
  ["st mark", "mrk"],
  ["st luke", "luk"],
  ["st john", "jhn"],
];

const FALLBACKS: Record<string, string[]> = {
  s3y: ["dag", "s3y"],
  lje: ["bar", "lje"],
  esg: ["esg", "est"],
};

export function bookFallbacks(id: string): string[] {
  return FALLBACKS[id] ?? [id];
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[.:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function lookupBook(raw: string): string | null {
  const n = normalize(raw);
  if (BOOK_NAMES[n]) return n;
  for (const [alias, id] of ALIASES) {
    if (n === alias || n.startsWith(alias + " ") || n.startsWith(alias + ".")) return id;
  }
  // compact forms: 1sam, 2tim, isa, matt
  const compact = n.replace(/\s+/g, "");
  const compactMap: Record<string, string> = {
    gn: "gen", ge: "gen", ex: "exo", lv: "lev", nu: "num", dt: "deu",
    jos: "jos", jg: "jdg", ru: "rut",
    "1sam": "1sa", "2sam": "2sa", "1kgs": "1ki", "2kgs": "2ki",
    "1chr": "1ch", "2chr": "2ch", ezr: "ezr", ne: "neh",
    ps: "psa", psa: "psa", pr: "pro", prv: "pro",
    ec: "ecc", ecc: "ecc", eccl: "ecc", so: "sng", ss: "sng",
    is: "isa", isa: "isa", je: "jer", jer: "jer", la: "lam",
    eze: "ezk", ezek: "ezk", da: "dan", dan: "dan",
    ho: "hos", hos: "hos", joe: "jol", am: "amo", ob: "oba", obad: "oba",
    jon: "jon", mic: "mic", na: "nam", hab: "hab",
    zep: "zep", hag: "hag", zec: "zec", mal: "mal",
    mt: "mat", matt: "mat", mk: "mrk", lk: "luk",
    jn: "jhn", ac: "act", ro: "rom",
    "1cor": "1co", "2cor": "2co", ga: "gal", eph: "eph",
    php: "php", col: "col",
    "1th": "1th", "1thess": "1th", "2th": "2th", "2thess": "2th",
    "1tim": "1ti", "2tim": "2ti", tit: "tit", phm: "phm", phlm: "phm",
    heb: "heb", jas: "jas", "1pet": "1pe", "2pet": "2pe",
    "1jn": "1jn", "2jn": "2jn", "3jn": "3jn", jude: "jud", rev: "rev",
    wis: "wis", sir: "sir", bar: "bar", tob: "tob", jdt: "jdt",
    bel: "bel", sus: "sus",
    "1mac": "1ma", "2mac": "2ma",
  };
  return compactMap[compact] ?? null;
}

const SINGLE_CHAPTER = new Set([
  "oba", "phm", "jud", "2jn", "3jn", "lje", "man", "ps2", "sus", "bel", "s3y",
]);

function parseSpec(book: string, spec: string, out: VerseRef[]): void {
  const single = SINGLE_CHAPTER.has(book);
  const tokens = spec
    .replace(/:\s+/g, ":")
    .replace(/[a-z](?=\b)/gi, "")
    .split(/[;,]/)
    .map((t) => t.trim().replace(/\s+/g, ""))
    .filter(Boolean);

  let lastChapter: number | null = null;

  const emit = (chapter: number, from: number, to: number) => {
    out.push({ book, chapter, from, to });
    lastChapter = chapter;
  };

  const emitCross = (c1: number, v1: number, c2: number, v2: number) => {
    if (c2 < c1 || (c2 === c1 && v2 < v1)) {
      emit(c1, v1, 999);
      return;
    }
    if (c1 === c2) {
      emit(c1, v1, v2);
      return;
    }
    emit(c1, v1, 999);
    for (let c = c1 + 1; c < c2; c++) emit(c, 1, 999);
    emit(c2, 1, v2);
  };

  for (const token of tokens) {
    let m: RegExpMatchArray | null;
    if ((m = token.match(/^(\d+):(\d+)-end$/i))) {
      emit(+m[1], +m[2], 999);
      continue;
    }
    if ((m = token.match(/^(\d+):(\d+):1-(\d+)$/))) {
      emit(+m[1], +m[2], +m[3]);
      continue;
    }
    if ((m = token.match(/^(\d+):(\d+)-(\d+):(\d+)$/))) {
      emitCross(+m[1], +m[2], +m[3], +m[4]);
      continue;
    }
    if ((m = token.match(/^(\d+):(\d+)-(\d+)$/))) {
      const c = +m[1], v1 = +m[2], v2 = +m[3];
      emit(c, v1, v2 < v1 ? 999 : v2);
      continue;
    }
    if ((m = token.match(/^(\d+):(\d+)$/))) {
      emit(+m[1], +m[2], +m[2]);
      continue;
    }
    if ((m = token.match(/^(\d+)-(\d+):(\d+)$/))) {
      const c1 = lastChapter ?? 1;
      emitCross(c1, +m[1], +m[2], +m[3]);
      continue;
    }
    if ((m = token.match(/^(\d+)-(\d+)$/))) {
      const a = +m[1], b = +m[2];
      if (lastChapter != null) emit(lastChapter, a, b < a ? 999 : b);
      else if (single) emit(1, a, b < a ? 999 : b);
      else for (let c = a; c <= b; c++) emit(c, 1, 999);
      continue;
    }
    if ((m = token.match(/^(\d+)$/))) {
      const n = +m[1];
      if (lastChapter != null) emit(lastChapter, n, n);
      else if (single) emit(1, n === 1 ? 1 : n, n === 1 ? 999 : n);
      else emit(n, 1, 999);
    }
  }
}

/** Parse a lectionary lesson string into verse ranges. */
export function parseLesson(ref: string): VerseRef[] {
  const cleaned = ref
    .replace(/&amp;/g, "&")
    .replace(/\u2013/g, "-")
    .replace(/\u2014/g, "-")
    .replace(/\bend\b/gi, "999")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];

  if (/^2\s*&\s*3\s*john/i.test(cleaned)) {
    return [
      { book: "2jn", chapter: 1, from: 1, to: 999 },
      { book: "3jn", chapter: 1, from: 1, to: 999 },
    ];
  }

  const chunks = cleaned.split(/\s*&\s*/);
  const out: VerseRef[] = [];
  let lastBook: string | null = null;

  for (const raw of chunks) {
    const chunk = raw.trim();
    if (!chunk) continue;
    const m = chunk.match(/^(.+?)\s+(\d.*)$/);
    if (!m) {
      const bookOnly = lookupBook(chunk.replace(/:+\s*$/, ""));
      if (bookOnly) {
        lastBook = bookOnly;
        out.push({ book: bookOnly, chapter: 1, from: 1, to: 999 });
        continue;
      }
      if (lastBook) parseSpec(lastBook, chunk, out);
      continue;
    }
    const book = lookupBook(m[1].replace(/:+$/, ""));
    if (!book) {
      if (lastBook) parseSpec(lastBook, chunk, out);
      continue;
    }
    lastBook = book;
    parseSpec(book, m[2], out);
  }
  return out;
}

export function parsePsalmStrings(list: string[]): PsalmRef[] {
  const refs: PsalmRef[] = [];
  for (const s of list) {
    const m = s.match(/(\d+)\s*:\s*(\d+)\s*-\s*(\d+)/);
    if (m) {
      refs.push({ psalm: +m[1], from: +m[2], to: +m[3] });
      continue;
    }
    const n = s.match(/(\d+)/);
    if (n) refs.push({ psalm: +n[1] });
  }
  return refs;
}

export function formatPsalmRef(p: PsalmRef): string {
  if (p.from && p.to) return `Psalm ${p.psalm}:${p.from}–${p.to}`;
  return `Psalm ${p.psalm}`;
}

export function formatLesson(ref: string): string {
  return ref.replace(/\s+/g, " ").trim();
}
