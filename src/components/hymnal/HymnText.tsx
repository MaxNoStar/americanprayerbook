import type { Hymn } from "@/lib/office/hymns";
import { Rubric } from "@/components/office/Rubric";

export function HymnText({ hymn, rubric }: { hymn: Hymn | null; rubric?: string }) {
  if (!hymn) return null;
  return (
    <section className="my-8" id={`hymn-${hymn.n}`}>
      {rubric ? <Rubric>{rubric}</Rubric> : null}
      <p className="text-center font-ui text-[0.7rem] uppercase tracking-[0.16em] text-rubric">{hymn.section}</p>
      <h3 className="mt-1 text-center font-display text-xl leading-tight">
        {hymn.n}. {hymn.title}
      </h3>
      {hymn.tune || hymn.author ? (
        <p className="mb-4 mt-1 text-center text-sm text-muted">
          {[hymn.tune, hymn.author].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      <div className="mx-auto max-w-md">
        {hymn.verses.map((verse, i) => (
          <p key={i} className="my-4 whitespace-pre-wrap text-center leading-relaxed">
            <span className="mb-1 block font-ui text-xs text-rubric">{i + 1}</span>
            {verse}
          </p>
        ))}
      </div>
    </section>
  );
}
