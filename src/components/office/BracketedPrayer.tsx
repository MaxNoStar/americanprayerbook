import type { BracketedPrayer as Prayer } from "@/data/liturgy";
import { namesPhrase } from "@/lib/office/compact-office";
import { useOfficeStore } from "@/lib/office/settings";

/**
 * A 1928 prayer with its bracketed clause and asterisked note. When the reader
 * has named people or things in Settings, that list is said within the brackets
 * in place of the printed words, and the note, which says when those words may
 * be used, is not printed.
 */
export function BracketedPrayer({ title, prayer, names }: { title: string; prayer: Prayer; names: string[] }) {
  const showRubrics = useOfficeStore((s) => s.showRubrics);
  const list = namesPhrase(names);
  return (
    <section className="my-8">
      <h3 className="mb-3 text-center font-display text-lg">{title}</h3>
      <p className="drop">
        {prayer.before}{" "}
        {list ? (
          <>
            [{prayer.lead} <em>{list}</em>
            {prayer.clause.slice(-1)}]
          </>
        ) : (
          `[*${prayer.clause}]`
        )}{" "}
        {prayer.after}
      </p>
      {!list && showRubrics ? <p className="rubric mt-3">*{prayer.note}</p> : null}
    </section>
  );
}
