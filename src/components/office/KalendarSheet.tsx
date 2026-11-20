import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { devotionalOn } from "@/data/sanctorale";
import { liturgicalDay } from "@/lib/office/calendar";
import { cn } from "@/lib/utils";

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The Holy Day kept on this date, which the Tables of Precedence may have moved here. */
function holyOn(date: Date) {
  return liturgicalDay(date).holyDay;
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
  const [view, setView] = useState(() => new Date(date.getFullYear(), date.getMonth(), 1));
  const year = view.getFullYear();
  const month = view.getMonth();
  const dim = new Date(year, month + 1, 0).getDate();
  const monthLabel = view.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const wasOpen = useRef(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      setView(new Date(date.getFullYear(), date.getMonth(), 1));
    }
    wasOpen.current = open;
  }, [open, date]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    const id = window.setTimeout(() => {
      document.getElementById("kalendar-selected")?.scrollIntoView({ block: "center" });
    }, 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(id);
    };
  }, [open, year, month]);

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-50 bg-ink/30 transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={cn(
          "fixed top-0 right-0 z-50 flex h-full w-full max-w-md flex-col bg-paper shadow-[var(--shadow-border)] transition-transform duration-200 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
        role="dialog"
        aria-label="Devotional kalendar"
        aria-hidden={!open}
        inert={!open ? true : undefined}
      >
        <header className="border-b border-rule px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="font-ui text-[0.65rem] uppercase tracking-[0.16em] text-rubric">Kalendar</p>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close kalendar">
              <X className="size-5" />
            </Button>
          </div>
          <div className="mt-1 flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous month"
              onClick={() => setView(new Date(year, month - 1, 1))}
            >
              <ChevronLeft className="size-5" />
            </Button>
            <h2 className="flex-1 text-center font-display text-2xl text-ink">{monthLabel}</h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next month"
              onClick={() => setView(new Date(year, month + 1, 1))}
            >
              <ChevronRight className="size-5" />
            </Button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto">
          {Array.from({ length: dim }, (_, i) => i + 1).map((day) => {
            const cell = new Date(year, month, day);
            const holy = holyOn(cell);
            const devotion = devotionalOn(month + 1, day);
            const selected =
              date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
            return (
              <button
                key={day}
                id={selected ? "kalendar-selected" : undefined}
                type="button"
                onClick={() => onPick(cell)}
                className={cn(
                  "flex w-full gap-3 border-b border-rule/60 px-5 py-3 text-left",
                  selected ? "bg-paper-deep" : "hover:bg-paper-deep/50",
                )}
              >
                <span className="w-8 shrink-0 pt-0.5 font-display text-lg leading-none text-ink">{day}</span>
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
      </aside>
    </>
  );
}
