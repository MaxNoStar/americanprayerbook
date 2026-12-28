import { useRef } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Sunrise, Sunset } from "lucide-react";
import { SettingsButton } from "@/components/settings/SettingsButton";
import { CollapsibleControls, RollupButton } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { longDate } from "@/lib/office/calendar";
import type { OfficeHeading } from "@/lib/office/office-document";
import type { OfficeId } from "@/lib/office/types";
import { useHeaderHeightVar, useHeaderRollup } from "@/lib/use-header-rollup";
import { addDays, cn, isoDate } from "@/lib/utils";

export function OfficeHeader({
  date,
  office,
  heading,
  kalendar,
  kalendarOpen,
  onOpenKalendar,
  onOpenPrint,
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
  onOpenPrint: () => void;
  onDateChange: (iso: string) => void;
  onOfficeChange: (office: OfficeId) => void;
}) {
  const [rolledUp, toggleRollup] = useHeaderRollup("office");
  const headerRef = useRef<HTMLElement>(null);
  useHeaderHeightVar(headerRef, true);

  function shift(days: number) {
    onDateChange(isoDate(addDays(date, days)));
  }

  const officeDateLine = `${office === "mp" ? "Morning Prayer" : "Evening Prayer"} · ${longDate(date)}`;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 border-b border-rule/80 bg-paper/90 backdrop-blur-sm print:static print:border-rule/60 print:bg-transparent print:backdrop-blur-none"
    >
      <div className="mx-auto flex max-w-3xl items-start gap-2 px-4 py-3 sm:items-center print:max-w-none print:px-0 print:pt-0">
        <div className="min-w-0 flex-1 text-left sm:pl-36 sm:text-center print:pl-0 print:text-center">
          <h1
            className={cn(
              "font-display leading-tight text-balance print:text-2xl",
              rolledUp ? "text-xl" : "text-2xl",
            )}
          >
            {heading.day}
          </h1>
          {rolledUp ? (
            <p className="truncate font-ui text-xs text-muted print:hidden">{officeDateLine}</p>
          ) : null}
          <p className="mt-1 hidden font-ui text-xs text-muted print:block">{officeDateLine}</p>
          {heading.eve ? (
            <p
              className={cn(
                "font-display text-sm italic leading-tight text-balance text-rubric",
                rolledUp && "hidden print:block",
              )}
            >
              {heading.eve}
            </p>
          ) : null}
          {heading.saint ? (
            <p
              className={cn(
                "font-display text-sm italic leading-tight text-balance text-rubric",
                rolledUp && "hidden print:block",
              )}
            >
              {heading.saint}
            </p>
          ) : null}
          {heading.observance ? (
            <p
              className={cn(
                "font-ui text-[0.65rem] uppercase leading-tight tracking-[0.16em] text-rubric",
                rolledUp && "hidden print:block",
              )}
            >
              {heading.observance}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center print:hidden">
          <PrintButton onClick={onOpenPrint} label="Print the office" />
          <RollupButton
            rolledUp={rolledUp}
            onToggle={toggleRollup}
            controlsId="office-controls"
          />
          <SettingsButton />
        </div>
      </div>

      <CollapsibleControls id="office-controls" rolledUp={rolledUp}>
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-2 pb-2">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => shift(-1)}
            className="min-h-11 min-w-11 text-ink-soft"
          >
            <ChevronLeft className="mx-auto size-5" />
          </button>
          <button
            type="button"
            onClick={onOpenKalendar}
            disabled={!kalendar}
            aria-haspopup="dialog"
            aria-expanded={kalendarOpen}
            aria-label={`${longDate(date)}: open the kalendar`}
            className="inline-flex min-h-11 items-center gap-2 font-ui text-sm text-ink-soft disabled:cursor-default disabled:opacity-100"
          >
            <CalendarDays className="size-4 shrink-0" />
            <span className="truncate">{longDate(date)}</span>
          </button>
          <button
            type="button"
            aria-label="Next day"
            onClick={() => shift(1)}
            className="min-h-11 min-w-11 text-ink-soft"
          >
            <ChevronRight className="mx-auto size-5" />
          </button>
        </div>
        <div className="mx-auto flex max-w-3xl gap-2 px-4 pb-3">
          <OfficeToggle id="mp" active={office === "mp"} onClick={() => onOfficeChange("mp")} />
          <OfficeToggle id="ep" active={office === "ep"} onClick={() => onOfficeChange("ep")} />
        </div>
      </CollapsibleControls>
    </header>
  );
}

function OfficeToggle({
  id,
  active,
  onClick,
}: {
  id: OfficeId;
  active: boolean;
  onClick: () => void;
}) {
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
