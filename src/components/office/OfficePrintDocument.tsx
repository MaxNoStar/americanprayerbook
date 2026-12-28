import { OfficeBlocks, type Choose } from "./OfficeBlocks";
import { longDate } from "@/lib/office/calendar";
import type { PrintDocumentSpec, PrintOptions } from "@/lib/office/print-plan";
import type { PreloadedOfficeContent } from "@/lib/office/print-preload";
import type { PrayerBookId } from "@/lib/office/types";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import { cn } from "@/lib/utils";

export type PreparedPrintJob = {
  entries: PrintDocumentSpec[];
  preloaded: PreloadedOfficeContent;
  options: PrintOptions;
  prayerBook: PrayerBookId;
};

const noop: Choose = () => {};

/**
 * Dedicated multi-office print renderer. Hidden on screen and shown only during
 * an active custom print job (`data-print-job="active"` on `<html>`), preserving
 * the single-`<main>` invariant and emitting zero duplicate DOM `id`s.
 */
export function OfficePrintDocument({ job }: { job: PreparedPrintJob }) {
  const fs = useFontSizeClass();
  const bookLabel =
    job.prayerBook === "1662"
      ? "1662 Book of Common Prayer"
      : "1928 Book of Common Prayer";

  return (
    <div
      className="office-print-document"
      data-testid="office-print-document"
      aria-hidden="true"
    >
      {job.entries.map((entry, i) => {
        const officeLabel = entry.slot.office === "mp" ? "Morning Prayer" : "Evening Prayer";
        const { heading } = entry.document;
        return (
          <article
            key={`${entry.slot.dateIso}-${entry.slot.office}`}
            className={cn("office-print-entry", i > 0 && "print-page-break")}
          >
            <header className="office-print-masthead mb-5 border-b border-rule/70 pb-3 text-center">
              <p className="kicker mb-1">
                {bookLabel} · {officeLabel}
              </p>
              <h2 className="font-display text-2xl leading-tight text-ink">{heading.day}</h2>
              <p className="mt-1 font-ui text-xs text-muted">{longDate(entry.slot.date)}</p>
              {heading.eve ? (
                <p className="mt-0.5 font-display text-sm italic leading-tight text-rubric">
                  {heading.eve}
                </p>
              ) : null}
              {heading.saint ? (
                <p className="mt-0.5 font-display text-sm italic leading-tight text-rubric">
                  {heading.saint}
                </p>
              ) : null}
              {heading.observance ? (
                <p className="mt-0.5 font-ui text-[0.65rem] uppercase leading-tight tracking-[0.16em] text-rubric">
                  {heading.observance}
                </p>
              ) : null}
            </header>
            <div
              className={cn(
                "office-prose office-print-body",
                job.options.layout === "standard" && fs,
              )}
            >
              <OfficeBlocks
                blocks={entry.document.blocks}
                onChoose={noop}
                preloaded={job.preloaded}
                printMode
              />
            </div>
          </article>
        );
      })}
    </div>
  );
}
