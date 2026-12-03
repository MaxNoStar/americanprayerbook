import { CalendarDays, ChevronLeft, ChevronRight, Settings2, Sunrise, Sunset } from "lucide-react";
import { longDate } from "@/lib/office/calendar";
import type { OfficeHeading } from "@/lib/office/office-document";
import type { OfficeId } from "@/lib/office/types";
import { useUiStore } from "@/lib/ui-store";
import { addDays, cn, isoDate } from "@/lib/utils";

export function OfficeHeader({
  date,
  office,
  heading,
  kalendar,
  kalendarOpen,
  onOpenKalendar,
  onDateChange,
  onOfficeChange,
}: {
  date: Date;
  office: OfficeId;
  heading: OfficeHeading;
  /** Whether the kalendar of saints is kept, and so may be opened. */
  kalendar: boolean;
  kalendarOpen: boolean;
  onOpenKalendar: () => void;
  onDateChange: (iso: string) => void;
  onOfficeChange: (office: OfficeId) => void;
}) {
  const openSettings = useUiStore((s) => s.openSettings);

  function shift(days: number) {
    onDateChange(isoDate(addDays(date, days)));
  }

  return (
    <header className="sticky top-0 z-30 border-b border-rule/80 bg-paper/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-3xl items-start gap-1 px-2 py-3">
        <button type="button" aria-label="Previous day" onClick={() => shift(-1)} className="mt-1 min-h-11 min-w-11 text-ink-soft">
          <ChevronLeft className="mx-auto size-5" />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <h1 className="font-display text-2xl leading-tight text-balance">{heading.day}</h1>
          {heading.eve ? (
            <p className="font-display text-sm italic leading-tight text-balance text-rubric">{heading.eve}</p>
          ) : null}
          {heading.saint ? (
            <p className="font-display text-sm italic leading-tight text-balance text-rubric">{heading.saint}</p>
          ) : null}
          {heading.observance ? (
            <p className="font-ui text-[0.65rem] uppercase leading-tight tracking-[0.16em] text-rubric">
              {heading.observance}
            </p>
          ) : null}
        </div>
        <button type="button" aria-label="Next day" onClick={() => shift(1)} className="mt-1 min-h-11 min-w-11 text-ink-soft">
          <ChevronRight className="mx-auto size-5" />
        </button>
        <button
          type="button"
          aria-label="Settings"
          onClick={openSettings}
          className="mt-1 min-h-11 min-w-11 text-ink-soft"
        >
          <Settings2 className="mx-auto size-5" />
        </button>
      </div>
      <div className="mx-auto flex max-w-3xl justify-center px-4 pb-3">
        <button
          type="button"
          onClick={onOpenKalendar}
          disabled={!kalendar}
          aria-haspopup="dialog"
          aria-expanded={kalendarOpen}
          aria-label={`${longDate(date)} — open the kalendar`}
          className="inline-flex items-center gap-2 font-ui text-sm text-ink-soft disabled:cursor-default disabled:opacity-100"
        >
          <CalendarDays className="size-4" />
          {longDate(date)}
        </button>
      </div>
      <div className="mx-auto flex max-w-3xl gap-2 px-4 pb-3">
        <OfficeToggle id="mp" active={office === "mp"} onClick={() => onOfficeChange("mp")} />
        <OfficeToggle id="ep" active={office === "ep"} onClick={() => onOfficeChange("ep")} />
      </div>
    </header>
  );
}

function OfficeToggle({ id, active, onClick }: { id: OfficeId; active: boolean; onClick: () => void }) {
  const Icon = id === "mp" ? Sunrise : Sunset;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] font-ui text-sm transition-colors duration-150",
        active ? "bg-ink text-paper" : "bg-paper-deep text-ink-soft",
      )}
    >
      <Icon className="size-4" />
      {id === "mp" ? "Morning Prayer" : "Evening Prayer"}
    </button>
  );
}
