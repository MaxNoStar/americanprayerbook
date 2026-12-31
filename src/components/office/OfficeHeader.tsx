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
  kalendarOpen,
  onOpenKalendar,
  onOpenPrint,
  onDateChange,
  onOfficeChange,
}: {
  date: Date;
  office: OfficeId;
  heading: OfficeHeading;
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

  const officeLabel = office === "mp" ? "Morning Prayer" : "Evening Prayer";
  const officeDateLine = `${officeLabel} · ${longDate(date)}`;

  return (
    <header
      ref={headerRef}
      className="hairline-b sticky top-0 z-30 border-b-0 bg-paper/86 backdrop-blur-md md:bg-paper/82 print:static print:border-b print:border-rule/60 print:bg-transparent print:backdrop-blur-none"
    >
      <div className="mx-auto flex max-w-3xl items-start gap-2 px-4 py-3 sm:items-center md:max-w-[44rem] md:items-start md:gap-4 md:px-8 md:py-4 print:max-w-none print:px-0 print:pt-0">
        <div className="min-w-0 flex-1 text-left print:text-center">
          <p className="hidden font-ui text-xs tracking-widest uppercase text-rubric md:block print:hidden">
            {officeLabel}
          </p>
          <h1
            className={cn(
              "font-display font-medium tracking-tight text-balance print:text-2xl print:font-normal print:tracking-normal",
              rolledUp ? "text-xl md:text-2xl" : "text-2xl",
              "md:leading-tight",
            )}
          >
            {heading.day}
          </h1>
          {rolledUp ? (
            <button
              type="button"
              onClick={onOpenKalendar}
              aria-haspopup="dialog"
              aria-expanded={kalendarOpen}
              aria-label={`${longDate(date)}: open the kalendar`}
              className="-mx-1.5 mt-0.5 inline-flex max-w-full items-center gap-1.5 rounded-[var(--radius-sm)] px-1.5 py-1 text-left font-ui text-xs text-muted transition-colors duration-150 hover:bg-paper-deep/60 hover:text-ink print:hidden"
            >
              <span
                aria-hidden="true"
                data-lit-color={heading.color}
                className="lit-swatch size-2.5 shrink-0 rounded-full"
              />
              <CalendarDays className="size-3.5 shrink-0" />
              <span className="truncate">
                <span className="md:hidden">{officeLabel} · </span>
                {longDate(date)}
              </span>
            </button>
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
        <div className="inline-flex shrink-0 items-center rounded-full border border-rule/45 bg-paper/80 p-0.5 shadow-[var(--shadow-border)] md:gap-0.5 md:bg-paper/82 md:px-1 print:hidden">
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
        <div className="mx-auto max-w-3xl px-4 pb-3 md:max-w-[44rem] md:px-8 md:pb-3.5">
          <div className="flex flex-col-reverse rounded-[var(--radius-md)] border border-rule/45 bg-paper/75 p-1 shadow-[var(--shadow-border)] md:inline-flex md:max-w-full md:flex-row md:flex-wrap md:items-center md:gap-2 md:bg-paper/82 lg:flex-nowrap lg:gap-1.5">
            <div
              role="group"
              aria-label="Office"
              className="flex items-center gap-0.5 rounded-[calc(var(--radius-md)-2px)] bg-paper-deep/75 p-0.5 md:inline-flex md:shrink-0"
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

            <div className="mb-1 flex items-center justify-between gap-1 border-b border-rule/35 pb-1 md:mb-0 md:min-w-0 md:justify-start md:gap-0.5 md:border-b-0 md:pb-0">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => shift(-1)}
                className="min-h-11 min-w-11 shrink-0 rounded-full text-ink-soft transition-[color,background-color,transform] duration-150 hover:bg-paper-deep/60 hover:text-ink active:scale-[0.98]"
              >
                <ChevronLeft className="mx-auto size-5 md:size-4" />
              </button>
              <button
                type="button"
                onClick={onOpenKalendar}
                aria-haspopup="dialog"
                aria-expanded={kalendarOpen}
                aria-label={`${longDate(date)}: open the kalendar`}
                className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-[calc(var(--radius-md)-2px)] px-2 font-ui text-sm font-medium text-ink transition-colors duration-150 hover:bg-paper-deep/60 md:font-normal"
              >
                <span
                  aria-hidden="true"
                  data-lit-color={heading.color}
                  className="lit-swatch size-2.5 shrink-0 rounded-full"
                />
                <CalendarDays className="size-4 shrink-0 text-muted" />
                <span className="truncate">{longDate(date)}</span>
              </button>
              <button
                type="button"
                aria-label="Next day"
                onClick={() => shift(1)}
                className="min-h-11 min-w-11 shrink-0 rounded-full text-ink-soft transition-[color,background-color,transform] duration-150 hover:bg-paper-deep/60 hover:text-ink active:scale-[0.98]"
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
        "flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] px-2 font-ui text-sm transition-[background-color,color,box-shadow] duration-150 md:flex-none md:px-2.5 lg:px-3",
        active
          ? "bg-paper font-medium text-ink shadow-[var(--shadow-border)]"
          : "bg-transparent text-muted hover:text-ink",
      )}
    >
      <Icon className={cn("size-4 shrink-0", active && "text-rubric md:text-current")} />
      {id === "mp" ? "Morning Prayer" : "Evening Prayer"}
    </button>
  );
}
