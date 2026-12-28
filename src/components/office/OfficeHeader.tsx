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
      className="hairline-b sticky top-0 z-30 border-b border-rule/80 bg-paper/90 backdrop-blur-sm md:border-b-0 md:bg-paper/82 md:backdrop-blur-md print:static print:border-b print:border-rule/60 print:bg-transparent print:backdrop-blur-none"
    >
      <div className="mx-auto flex max-w-3xl items-start gap-2 px-4 py-3 sm:items-center md:max-w-[44rem] md:gap-4 md:px-8 md:py-4 print:max-w-none print:px-0 print:pt-0">
        <div className="min-w-0 flex-1 text-left sm:pl-36 sm:text-center md:pl-0 md:text-left print:pl-0 print:text-center">
          <h1
            className={cn(
              "font-display leading-tight text-balance md:font-medium md:tracking-tight print:text-2xl print:font-normal print:tracking-normal",
              rolledUp ? "text-xl md:text-2xl" : "text-2xl md:text-[1.6rem]",
            )}
          >
            {heading.day}
          </h1>
          {rolledUp ? (
            <p className="truncate font-ui text-xs text-muted md:mt-0.5 print:hidden">
              {officeDateLine}
            </p>
          ) : null}
          <p className="mt-1 hidden font-ui text-xs text-muted print:block">{officeDateLine}</p>
          {heading.eve ? (
            <p
              className={cn(
                "font-display text-sm italic leading-tight text-balance text-rubric md:mt-0.5",
                rolledUp && "hidden print:block",
              )}
            >
              {heading.eve}
            </p>
          ) : null}
          {heading.saint ? (
            <p
              className={cn(
                "font-display text-sm italic leading-tight text-balance text-rubric md:mt-0.5",
                rolledUp && "hidden print:block",
              )}
            >
              {heading.saint}
            </p>
          ) : null}
          {heading.observance ? (
            <p
              className={cn(
                "font-ui text-[0.65rem] uppercase leading-tight tracking-[0.16em] text-rubric md:mt-0.5",
                rolledUp && "hidden print:block",
              )}
            >
              {heading.observance}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center print:hidden md:inline-flex md:gap-0.5 md:rounded-full md:border md:border-rule/45 md:bg-paper/82 md:px-1 md:py-0.5 md:shadow-[var(--shadow-border)] md:backdrop-blur-md">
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
        <div className="mx-auto max-w-3xl md:max-w-[44rem] md:px-8 md:pb-3.5">
          <div className="flex flex-col-reverse md:inline-flex md:max-w-full md:flex-row md:flex-wrap md:items-center md:gap-2 md:rounded-[var(--radius-md)] md:border md:border-rule/45 md:bg-paper/82 md:p-1 md:shadow-[var(--shadow-border)] md:backdrop-blur-md lg:flex-nowrap lg:gap-1.5">
            <div
              role="group"
              aria-label="Office"
              className="flex gap-2 px-4 pb-3 md:inline-flex md:shrink-0 md:items-center md:gap-0.5 md:rounded-[calc(var(--radius-md)-2px)] md:bg-paper-deep/75 md:p-0.5"
            >
              <OfficeToggle
                id="mp"
                active={office === "mp"}
                onClick={() => onOfficeChange("mp")}
              />
              <OfficeToggle
                id="ep"
                active={office === "ep"}
                onClick={() => onOfficeChange("ep")}
              />
            </div>

            <span
              className="hidden h-5 w-px shrink-0 bg-rule/50 lg:block"
              aria-hidden="true"
            />

            <div className="flex items-center justify-between gap-2 px-2 pb-2 md:min-w-0 md:justify-start md:gap-0.5 md:p-0">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => shift(-1)}
                className="min-h-11 min-w-11 shrink-0 text-ink-soft transition-colors duration-150 md:rounded-full md:hover:bg-paper-deep/60 md:hover:text-ink"
              >
                <ChevronLeft className="mx-auto size-5 md:size-4" />
              </button>
              <button
                type="button"
                onClick={onOpenKalendar}
                disabled={!kalendar}
                aria-haspopup="dialog"
                aria-expanded={kalendarOpen}
                aria-label={`${longDate(date)}: open the kalendar`}
                className="inline-flex min-h-11 min-w-0 items-center gap-2 font-ui text-sm text-ink-soft transition-colors duration-150 disabled:cursor-default disabled:opacity-100 md:gap-1.5 md:rounded-[calc(var(--radius-md)-2px)] md:px-2 md:text-ink md:enabled:hover:bg-paper-deep/60"
              >
                <CalendarDays className="size-4 shrink-0 md:text-muted" />
                <span className="truncate">{longDate(date)}</span>
              </button>
              <button
                type="button"
                aria-label="Next day"
                onClick={() => shift(1)}
                className="min-h-11 min-w-11 shrink-0 text-ink-soft transition-colors duration-150 md:rounded-full md:hover:bg-paper-deep/60 md:hover:text-ink"
              >
                <ChevronRight className="mx-auto size-5 md:size-4" />
              </button>
            </div>
          </div>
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
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] font-ui text-sm transition-[background-color,color,box-shadow] duration-150 md:flex-none md:gap-1.5 md:whitespace-nowrap md:rounded-[var(--radius-sm)] md:px-2.5 lg:px-3",
        active
          ? "bg-ink text-paper md:bg-paper md:font-medium md:text-ink md:shadow-[var(--shadow-border)]"
          : "bg-paper-deep text-ink-soft md:bg-transparent md:text-muted md:hover:text-ink",
      )}
    >
      <Icon className="size-4 shrink-0" />
      {id === "mp" ? "Morning Prayer" : "Evening Prayer"}
    </button>
  );
}
