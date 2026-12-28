import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SideSheet, SideSheetHeader } from "@/components/ui/side-sheet";
import { devotionalOn } from "@/data/sanctorale";
import { liturgicalDay } from "@/lib/office/calendar";
import { useOfficeStore } from "@/lib/office/settings";
import type { PrayerBookId } from "@/lib/office/types";
import { cn } from "@/lib/utils";

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SELECTED = "kalendar-selected";

/** The Holy Day kept on this date under the active Prayer Book. */
function holyOn(date: Date, prayerBook: PrayerBookId) {
  return liturgicalDay(date, prayerBook).holyDay;
}

export function KalendarSheet({
  open,
  date,
  onClose,
  onPick,
}: {
  open: boolean;
  date: Date;
  onClose: () => void;
  onPick: (next: Date) => void;
}) {
  return (
    <SideSheet
      open={open}
      onClose={onClose}
      onOpenAutoFocus={(e) => {
        const selected = document.getElementById(SELECTED);
        if (!selected) return;
        e.preventDefault();
        selected.focus({ preventScroll: true });
      }}
    >
      <Month date={date} onPick={onPick} />
    </SideSheet>
  );
}

/** One month, opening at the month of `date`. Mounted afresh each time the sheet opens. */
function Month({ date, onPick }: { date: Date; onPick: (next: Date) => void }) {
  const prayerBook = useOfficeStore((s) => s.prayerBook);
  const [view, setView] = useState(() => new Date(date.getFullYear(), date.getMonth(), 1));
  const year = view.getFullYear();
  const month = view.getMonth();
  const dim = new Date(year, month + 1, 0).getDate();
  const monthLabel = view.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  useEffect(() => {
    document.getElementById(SELECTED)?.scrollIntoView({ block: "center" });
  }, [year, month]);

  return (
    <>
      <SideSheetHeader
        title={<p className="font-ui text-[0.65rem] uppercase tracking-[0.16em] text-rubric">Kalendar</p>}
        closeLabel="Close kalendar"
      >
        <div className="mt-1 flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous month"
            onClick={() => setView(new Date(year, month - 1, 1))}
          >
            <ChevronLeft className="size-5" />
          </Button>
          <h2 className="flex-1 text-center font-display text-2xl text-ink md:font-medium md:tracking-tight">
            {monthLabel}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next month"
            onClick={() => setView(new Date(year, month + 1, 1))}
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>
      </SideSheetHeader>
      <div className="folio-scroll flex-1 overflow-y-auto">
        {Array.from({ length: dim }, (_, i) => i + 1).map((day) => {
          const cell = new Date(year, month, day);
          const holy = holyOn(cell, prayerBook);
          const devotion = devotionalOn(month + 1, day);
          const selected =
            date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
          return (
            <button
              key={day}
              id={selected ? SELECTED : undefined}
              type="button"
              onClick={() => onPick(cell)}
              className={cn(
                "flex w-full gap-3 border-b border-rule/60 px-5 py-3 text-left transition-colors duration-150 md:border-l-2 md:border-b-rule/30 md:px-6",
                selected
                  ? "bg-paper-deep md:border-l-rubric md:bg-paper-deep/55"
                  : "hover:bg-paper-deep/50 md:border-l-transparent md:hover:bg-paper-deep/45",
              )}
            >
              <span className="w-8 shrink-0 pt-0.5 font-display text-lg leading-none text-ink md:tabular-nums">
                {day}
              </span>
              <span className="min-w-0">
                <span className="block font-ui text-[0.65rem] uppercase tracking-[0.12em] text-muted">
                  {WEEK[cell.getDay()]}
                </span>
                {holy ? (
                  <span className="block font-display text-lg leading-snug text-rubric">
                    {holy.name}
                    {holy.transferred ? <span className="font-ui text-xs text-muted"> · transferred</span> : null}
                  </span>
                ) : null}
                {devotion ? (
                  <span
                    className={cn(
                      "block font-display italic leading-snug text-ink",
                      holy ? "text-base" : "text-lg not-italic",
                    )}
                  >
                    {devotion.name}
                  </span>
                ) : null}
                {!holy && !devotion ? (
                  <span className="block font-display text-base italic text-muted">Feria</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
