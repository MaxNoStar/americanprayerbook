import type { Hymn } from "@/lib/office/hymns";
import { Rubric } from "@/components/office/Rubric";

export function HymnText({
  hymn,
  rubric,
  omitId = false,
}: {
  hymn: Hymn;
  rubric?: string | null;
  omitId?: boolean;
}) {
  return (
    <section className="my-8" id={omitId ? undefined : `hymn-${hymn.n}`}>
      <div className="print-keep-next">
        {rubric ? <Rubric>{rubric}</Rubric> : null}
        <p className="text-center font-ui text-[0.7rem] uppercase tracking-[0.16em] text-rubric">
          {hymn.section}
        </p>
        <h3 className="mt-1 text-center font-display text-xl leading-tight md:text-[1.45rem] md:tracking-tight print:text-xl print:tracking-normal">
          {hymn.n}. {hymn.title}
        </h3>
        {hymn.tune || hymn.author ? (
          <p className="mb-4 mt-1 text-center text-sm text-muted md:mb-0 print:mb-4">
            {[hymn.tune, hymn.author].filter(Boolean).join(" · ")}
          </p>
        ) : null}
        <div
          className="mx-auto mb-6 mt-3 hidden h-px w-10 bg-rule/50 md:block print:hidden"
          aria-hidden="true"
        />
      </div>
      <div className="mx-auto max-w-md">
        {hymn.verses.map((verse, i) => (
          <p key={i} className="my-4 whitespace-pre-wrap text-center leading-relaxed print-atomic">
            <span className="mb-1 block font-ui text-xs text-rubric">{i + 1}</span>
            {verse}
          </p>
        ))}
      </div>
    </section>
  );
}
