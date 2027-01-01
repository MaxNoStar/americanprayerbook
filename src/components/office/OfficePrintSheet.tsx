import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, Printer } from "lucide-react";
import type { PreparedPrintJob } from "./OfficePrintDocument";
import { Button } from "@/components/ui/button";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { SideSheet, SideSheetHeader } from "@/components/ui/side-sheet";
import type { OfficeChoices } from "@/lib/office/blocks";
import { longDate } from "@/lib/office/calendar";
import {
  PRINT_MAX_DAYS,
  PRINT_MIN_DAYS,
  buildPrintDocuments,
  buildPrintSlots,
  clampPrintDays,
  countPrintOccasional,
  defaultPrintOptions,
  formatLitanyDates,
  getLitanySlots,
  type PrintDocumentSpec,
  type PrintInk,
  type PrintLayout,
  type PrintOptions,
  type PrintRangeOffices,
  type PrintScope,
} from "@/lib/office/print-plan";
import {
  preloadOfficeContent,
  type PreloadProgress,
  type PreloadedOfficeContent,
} from "@/lib/office/print-preload";
import type { OfficeId, Settings } from "@/lib/office/types";
import { addDays, cn } from "@/lib/utils";

const SCOPES: readonly SegmentedOption<PrintScope>[] = [
  { id: "current", label: "Current" },
  { id: "day", label: "Full day" },
  { id: "range", label: "Multi-day" },
];

const QUICK_DAYS = [3, 7, 14] as const;

const RANGE_OFFICES: readonly SegmentedOption<PrintRangeOffices>[] = [
  { id: "both", label: "Both" },
  { id: "mp", label: "Morning" },
  { id: "ep", label: "Evening" },
];

type LitanyToggle = "off" | "on";

const LITANY_RANGE_OPTIONS: readonly SegmentedOption<LitanyToggle>[] = [
  { id: "off", label: "Off" },
  { id: "on", label: "Sun, Wed & Fri" },
];

const LITANY_DAY_OPTIONS: readonly SegmentedOption<LitanyToggle>[] = [
  { id: "off", label: "Off" },
  { id: "on", label: "Include Litany" },
];

const LAYOUTS: readonly SegmentedOption<PrintLayout>[] = [
  { id: "standard", label: "Standard" },
  { id: "compact", label: "Compact" },
  { id: "two-column", label: "Two-column" },
];

const LAYOUT_NOTE: Record<PrintLayout, string> = {
  standard: "Comfortable single-column Prayer Book type with generous margins.",
  compact: "Tighter type and narrower margins to fit more on each sheet.",
  "two-column": "Traditional two-column Prayer Book layout for compact printing or booklets.",
};

const INKS: readonly SegmentedOption<PrintInk>[] = [
  { id: "rubric", label: "Red rubrics" },
  { id: "bw", label: "Black & white" },
];

function formatShortDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatDateRange(start: Date, days: number): string {
  const end = addDays(start, days - 1);
  return `${formatShortDate(start)} – ${formatShortDate(end)}`;
}

type OfficePrintSheetProps = {
  open: boolean;
  onClose: () => void;
  date: Date;
  office: OfficeId;
  settings: Settings;
  choices: OfficeChoices;
  occasionalBySlot?: Readonly<Record<string, readonly string[]>>;
  onPrint: (job: PreparedPrintJob) => void;
};

type PreloadRecord = {
  entries: PrintDocumentSpec[];
  content: PreloadedOfficeContent;
};

type InFlightPreload = {
  entries: PrintDocumentSpec[];
  promise: Promise<PreloadedOfficeContent>;
};

export function OfficePrintSheet(props: OfficePrintSheetProps) {
  return (
    <SideSheet open={props.open} onClose={props.onClose}>
      <PrintSheetBody {...props} />
    </SideSheet>
  );
}

/** Mounted inside the sheet portal so print planning runs only when opened. */
function PrintSheetBody({
  open,
  date,
  office,
  settings,
  choices,
  occasionalBySlot,
  onPrint,
}: OfficePrintSheetProps) {
  const initialLitany = settings.afterCollects === "litany" || settings.afterCollects === "both";
  const [options, setOptions] = useState<PrintOptions>(() =>
    defaultPrintOptions(settings.showRubrics, initialLitany),
  );
  const [prevOpen, setPrevOpen] = useState(open);
  const [preloaded, setPreloaded] = useState<PreloadRecord | null>(null);
  const [progress, setProgress] = useState<PreloadProgress | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const optionsRef = useRef(options);
  const inFlightRef = useRef<InFlightPreload | null>(null);
  const requestIdRef = useRef(0);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setOptions(defaultPrintOptions(settings.showRubrics, initialLitany));
      setProgress(null);
      setSubmitting(false);
    }
  }

  const { scope, days, rangeOffices, includeLitany, layout, ink, showRubrics } = options;

  const slots = useMemo(
    () => buildPrintSlots(date, office, { scope, days, rangeOffices }),
    [date, office, scope, days, rangeOffices],
  );
  const litanySlots = useMemo(
    () => getLitanySlots(slots, settings.prayerBook),
    [slots, settings.prayerBook],
  );
  const entries = useMemo(
    () =>
      buildPrintDocuments(slots, settings, choices, showRubrics, includeLitany, occasionalBySlot),
    [slots, settings, choices, showRubrics, includeLitany, occasionalBySlot],
  );
  const occasionalCount = useMemo(
    () => countPrintOccasional(slots, settings, includeLitany, occasionalBySlot),
    [slots, settings, includeLitany, occasionalBySlot],
  );

  const readyContent = preloaded && preloaded.entries === entries ? preloaded.content : null;

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    if (!open) {
      requestIdRef.current += 1;
    }
  }, [open]);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
    };
  }, []);

  // Preload 1–2 offices automatically while the sheet is open; multi-day ranges
  // load on demand when Print is pressed.
  useEffect(() => {
    if (!open || scope === "range") return;
    let cancelled = false;
    const promise = preloadOfficeContent(entries, undefined, (next) => {
      if (!cancelled) setProgress(next);
    });
    inFlightRef.current = { entries, promise };

    void promise.then((content) => {
      if (inFlightRef.current?.promise === promise) {
        inFlightRef.current = null;
      }
      if (cancelled) return;
      setPreloaded({ entries, content });
      setProgress(null);
    });

    return () => {
      cancelled = true;
      if (inFlightRef.current?.promise === promise) {
        inFlightRef.current = null;
      }
    };
  }, [open, scope, entries]);

  function updateOptions(patch: Partial<PrintOptions>) {
    if (
      patch.scope !== undefined ||
      patch.days !== undefined ||
      patch.rangeOffices !== undefined ||
      patch.includeLitany !== undefined ||
      patch.showRubrics !== undefined
    ) {
      requestIdRef.current += 1;
      setSubmitting(false);
      setProgress(null);
    }
    optionsRef.current = { ...optionsRef.current, ...patch };
    setOptions((prev) => ({ ...prev, ...patch }));
  }

  async function handlePrint() {
    if (submitting) return;
    const activeEntries = entries;
    const activeOptions = options;
    const activeBook = settings.prayerBook;

    if (readyContent) {
      onPrint({
        entries: activeEntries,
        preloaded: readyContent,
        options: {
          ...activeOptions,
          layout: optionsRef.current.layout,
          ink: optionsRef.current.ink,
        },
        prayerBook: activeBook,
      });
      return;
    }

    const requestId = ++requestIdRef.current;
    setSubmitting(true);
    try {
      const existing = inFlightRef.current;
      const promise =
        existing && existing.entries === activeEntries
          ? existing.promise
          : preloadOfficeContent(activeEntries, undefined, (next) => {
              if (requestIdRef.current === requestId) setProgress(next);
            });
      const content = await promise;
      if (requestIdRef.current !== requestId) return;
      setPreloaded({ entries: activeEntries, content });
      setProgress(null);
      setSubmitting(false);
      onPrint({
        entries: activeEntries,
        preloaded: content,
        options: {
          ...activeOptions,
          layout: optionsRef.current.layout,
          ink: optionsRef.current.ink,
        },
        prayerBook: activeBook,
      });
    } catch {
      if (requestIdRef.current === requestId) {
        setProgress(null);
        setSubmitting(false);
      }
    }
  }

  const hasLitanySlots = litanySlots.length > 0;
  const litanyActive = includeLitany && hasLitanySlots;
  const litanyDatesLabel = formatLitanyDates(litanySlots);
  const litanyOfficeNoun = litanySlots[0]?.office === "ep" ? "Evening Prayer" : "Morning Prayer";
  const is1662EveningOnly =
    settings.prayerBook === "1662" &&
    ((scope === "range" && rangeOffices === "ep") || (scope === "current" && office === "ep"));
  const showLitanySection = hasLitanySlots || scope === "range" || is1662EveningOnly;
  const litanyDayWord = litanySlots.length === 1 ? "day" : "days";
  const litanyHelpText = hasLitanySlots
    ? includeLitany
      ? litanySlots.length === 1
        ? `Replaces the closing prayers at ${litanyOfficeNoun} on ${litanyDatesLabel}.`
        : `Replaces the closing prayers at ${litanyOfficeNoun} on ${litanyDatesLabel} (${litanySlots.length} offices).`
      : scope === "range"
        ? `Standard closing prayers on every day. (${litanySlots.length} Litany ${litanyDayWord} in this range: ${litanyDatesLabel}.)`
        : `Standard closing prayers. (${litanyDatesLabel} is a Litany day.)`
    : is1662EveningOnly
      ? "In the 1662 Prayer Book, the Litany is appointed after Morning Prayer only."
      : "No Sundays, Wednesdays, or Fridays fall in this date range.";

  const bookLabel =
    settings.prayerBook === "1662"
      ? "1662 Book of Common Prayer"
      : "1928 Book of Common Prayer";
  const rangeLabel = formatDateRange(date, days);
  const rangeOfficeLabel =
    rangeOffices === "both"
      ? "Morning and Evening Prayer"
      : rangeOffices === "mp"
        ? "Morning Prayer"
        : "Evening Prayer";
  const baseSummaryLine =
    scope === "current"
      ? `1 office · ${office === "mp" ? "Morning Prayer" : "Evening Prayer"} · ${longDate(date)}`
      : scope === "day"
        ? `2 offices · Morning and Evening Prayer · ${longDate(date)}`
        : `${slots.length} offices · ${rangeOfficeLabel} · ${rangeLabel}`;
  const litanySummary = litanyActive
    ? litanySlots.length === 1
      ? " · with Litany"
      : ` · Litany on ${litanySlots.length} days`
    : "";
  const occasionalSummary =
    occasionalCount > 0
      ? ` · ${occasionalCount} additional ${occasionalCount === 1 ? "prayer" : "prayers"}`
      : "";
  const summaryLine = `${baseSummaryLine}${litanySummary}${occasionalSummary}`;

  const submitLabel = submitting
    ? "Preparing…"
    : slots.length === 1
      ? "Print"
      : `Print ${slots.length} offices`;

  return (
    <>
      <SideSheetHeader
        title={
          <h2 className="font-display text-xl font-medium tracking-tight text-ink">
            Print the Office
          </h2>
        }
        closeLabel="Close print options"
      >
        <p className="mt-1 font-ui text-xs text-muted">
          {bookLabel} · {longDate(date)}
        </p>
      </SideSheetHeader>

      <div className="folio-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4 md:px-6 md:py-5">
        <section className="space-y-2.5">
          <p className="kicker">What to print</p>
          <Segmented
            look="panel"
            value={scope}
            options={SCOPES}
            onChange={(next) => updateOptions({ scope: next })}
            ariaLabel="What to print"
          />

          {scope === "range" ? (
            <div className="space-y-3 rounded-[var(--radius-md)] border border-rule/45 bg-paper-deep/35 p-3 md:p-3.5">
              <div className="space-y-2">
                <p className="font-ui text-xs font-medium text-ink">Number of days</p>
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Quick day range">
                  {QUICK_DAYS.map((n) => {
                    const active = days === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateOptions({ days: n })}
                        className={cn(
                          "min-h-11 rounded-[var(--radius-sm)] border px-2 font-ui text-sm transition-[background-color,border-color,color,box-shadow] duration-150",
                          active
                            ? "border-rubric/45 bg-paper font-medium text-ink shadow-[var(--shadow-border)]"
                            : "border-rule/40 bg-paper/65 text-ink-soft hover:bg-paper-deep/55 hover:text-ink",
                        )}
                      >
                        {n} days
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Fewer days"
                    disabled={days <= PRINT_MIN_DAYS}
                    onClick={() => updateOptions({ days: clampPrintDays(days - 1) })}
                  >
                    <Minus className="size-4" aria-hidden />
                  </Button>
                  <div className="min-w-0 text-center">
                    <p className="font-ui text-sm font-medium tabular-nums text-ink">{days} days</p>
                    <p className="font-ui text-xs text-muted">{rangeLabel}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="More days"
                    disabled={days >= PRINT_MAX_DAYS}
                    onClick={() => updateOptions({ days: clampPrintDays(days + 1) })}
                  >
                    <Plus className="size-4" aria-hidden />
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-rule/35 pt-3">
                <p className="font-ui text-xs font-medium text-ink">Offices</p>
                <Segmented
                  look="panel"
                  value={rangeOffices}
                  options={RANGE_OFFICES}
                  onChange={(next) => updateOptions({ rangeOffices: next })}
                  ariaLabel="Offices to include"
                />
              </div>
            </div>
          ) : null}
        </section>

        {showLitanySection ? (
          <section className="space-y-2 border-t border-rule/40 pt-4">
            <p className="kicker">The Litany</p>
            {hasLitanySlots ? (
              <Segmented
                look="panel"
                value={includeLitany ? "on" : "off"}
                options={scope === "range" ? LITANY_RANGE_OPTIONS : LITANY_DAY_OPTIONS}
                onChange={(next) => updateOptions({ includeLitany: next === "on" })}
                ariaLabel="Include the Litany"
              />
            ) : null}
            <p className="font-ui text-xs leading-snug text-muted">{litanyHelpText}</p>
          </section>
        ) : null}

        <section className="space-y-2 border-t border-rule/40 pt-4">
          <p className="kicker">Page layout</p>
          <Segmented
            look="panel"
            value={layout}
            options={LAYOUTS}
            onChange={(next) => updateOptions({ layout: next })}
            ariaLabel="Page layout"
          />
          <p className="font-ui text-xs leading-snug text-muted">{LAYOUT_NOTE[layout]}</p>
        </section>

        <section className="space-y-2 border-t border-rule/40 pt-4">
          <p className="kicker">Ink &amp; rubrics</p>
          <Segmented
            look="panel"
            value={ink}
            options={INKS}
            onChange={(next) => updateOptions({ ink: next })}
            ariaLabel="Ink color"
          />
          <label className="-mx-2 mt-1 flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] px-2 font-ui text-sm text-ink transition-colors duration-150 hover:bg-paper-deep/40">
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-rubric"
              checked={showRubrics}
              onChange={(e) => updateOptions({ showRubrics: e.target.checked })}
            />
            <span>Include rubrics</span>
          </label>
          <p className="-mt-1 pl-7 font-ui text-xs leading-snug text-muted">
            Applies only to this print job; your saved setting stays as it is.
          </p>
        </section>

        <section className="rounded-[var(--radius-md)] border border-rule/45 bg-paper-deep/35 p-3.5">
          <p className="font-ui text-sm font-medium text-ink">{summaryLine}</p>
          {progress && progress.total > 0 ? (
            <p className="mt-1.5 font-ui text-xs text-muted" aria-live="polite">
              Loading lessons and psalms… ({progress.done} of {progress.total})
            </p>
          ) : readyContent && readyContent.missingCount > 0 ? (
            <p role="status" className="mt-2 font-ui text-xs leading-snug text-rubric">
              {readyContent.missingCount === 1
                ? "1 lesson or reading couldn’t be loaded offline. Download the offline library in Settings, or print what’s available."
                : `${readyContent.missingCount} lessons or readings couldn’t be loaded offline. Download the offline library in Settings, or print what’s available.`}
            </p>
          ) : readyContent ? (
            <p className="mt-1.5 font-ui text-xs text-muted">
              All lessons, psalms, and readings are ready to print.
            </p>
          ) : (
            <p className="mt-1.5 font-ui text-xs text-muted">
              Lessons and psalms will be gathered when you select Print.
            </p>
          )}
        </section>
      </div>

      <div className="shrink-0 border-t border-rule/40 px-5 py-4 md:px-6">
        <button
          type="button"
          data-testid="office-print-submit"
          disabled={submitting}
          onClick={() => void handlePrint()}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-ink px-4 text-sm font-medium text-paper transition-colors duration-150 hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rubric disabled:pointer-events-none disabled:opacity-50"
        >
          <Printer className="size-4" aria-hidden />
          {submitLabel}
        </button>
        <p className="mt-2.5 font-ui text-xs leading-snug text-muted">
          Tip: Choose “Save as PDF” in your browser’s print dialog to keep a printable file, and
          turn off “Headers and footers” for clean Prayer Book pages.
        </p>
      </div>
    </>
  );
}
