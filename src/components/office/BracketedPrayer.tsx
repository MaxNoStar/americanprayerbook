import type { BracketedPrayer as Prayer } from "@/data/liturgy";
import { namesLine } from "@/lib/office/compact-office";
import { useOfficeStore } from "@/lib/office/settings";

/**
 * A 1928 prayer with its bracketed clause and asterisked note. When the reader
 * has named people or things in Settings, that list stands where the note was,
 * and shows even with the rubrics hidden; the prayer's words are unchanged.
 */
export function BracketedPrayer({ title, prayer, names }: { title: string; prayer: Prayer; names: string[] }) {
  const showRubrics = useOfficeStore((s) => s.showRubrics);
  const line = namesLine(names);
  return (
    <section className="my-8">
      <h3 className="mb-3 text-center font-display text-lg">{title}</h3>
      <p className="drop">
        {prayer.before} [*{prayer.clause}] {prayer.after}
      </p>
      {line ? (
        <p className="mt-3 italic text-ink-soft">*{line}</p>
      ) : showRubrics ? (
        <p className="rubric mt-3">*{prayer.note}</p>
      ) : null}
    </section>
  );
}
