import type { LoadedVerse } from "@/lib/office/bible";

const LOOKS = {
  /** A chapter or a lesson, to be read. */
  reading: { verse: undefined, number: "verse-num" },
  /** A lesson in the office. */
  lesson: { verse: "my-3", number: "mr-2 font-ui text-sm text-rubric" },
  /** A psalm in the office. */
  psalm: { verse: "my-2", number: "mr-2 font-ui text-sm text-rubric" },
} as const;

/** Verses, each with its number. A lesson may be of more than one book or chapter. */
export function VerseList({ verses, look }: { verses: LoadedVerse[]; look: keyof typeof LOOKS }) {
  const { verse, number } = LOOKS[look];
  const list = verses.map((v) => (
    <p key={`${v.book}-${v.chapter}-${v.verse}`} className={verse}>
      <span className={number}>{v.verse}</span>
      {v.text}
    </p>
  ));
  return look === "reading" ? <div className="space-y-1">{list}</div> : list;
}
