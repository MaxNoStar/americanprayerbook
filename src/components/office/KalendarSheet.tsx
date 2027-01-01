import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SideSheet, SideSheetHeader } from "@/components/ui/side-sheet";
import { longDate } from "@/lib/office/calendar";
import {
  MONTH_NAMES,
  YEAR_MAX,
  YEAR_MIN,
  buildMonthGrid,
  buildYearOverview,
  liturgicalColorLabel,
  liturgicalColorsFor,
  notableDaysInMonth,
  notableMonthLabel,
  type KalendarCell,
} from "@/lib/office/kalendar-grid";
import { useOfficeStore } from "@/lib/office/settings";
import { todayIso } from "@/lib/office/today";
import type { PrayerBookId } from "@/lib/office/types";
import { addDays, cn, isoDate, parseIsoDate } from "@/lib/utils";

const SELECTED = "kalendar-selected";

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const WEEKDAY_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"] as const;

const YEARS = Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MIN + i);

type KalendarMode = "month" | "year";

function clampYear(year: number): number {
  return Math.min(YEAR_MAX, Math.max(YEAR_MIN, year));
}

function clampCalendarDate(d: Date): Date {
  if (d.getFullYear() < YEAR_MIN) return new Date(YEAR_MIN, 0, 1);
  if (d.getFullYear() > YEAR_MAX) return new Date(YEAR_MAX, 11, 31);
  return d;
}

function shiftMonths(d: Date, deltaMonths: number): Date {
  const totalMonths = d.getFullYear() * 12 + d.getMonth() + deltaMonths;
  const minMonths = YEAR_MIN * 12;
  const maxMonths = YEAR_MAX * 12 + 11;
  const clamped = Math.min(maxMonths, Math.max(minMonths, totalMonths));
  const y = Math.floor(clamped / 12);
  const m = clamped % 12;
  const maxDay = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(d.getDate(), maxDay));
}

function cellAriaLabel(cell: KalendarCell): string {
  const parts = [longDate(cell.date), cell.title];
  if (cell.liturgical.holyDay?.transferred) parts.push("Transferred");
  parts.push(liturgicalColorLabel(cell.liturgical.color));
  if (cell.observance) parts.push(cell.observance);
  if (cell.devotion) parts.push(cell.devotion.name);
  return parts.join(", ");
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
      <KalendarBody date={date} onPick={onPick} />
    </SideSheet>
  );
}

/** Mounted afresh each time the sheet opens, starting at the month of `date`. */
function KalendarBody({ date, onPick }: { date: Date; onPick: (next: Date) => void }) {
  const prayerBook = useOfficeStore((s) => s.prayerBook);
  const showDevotional = useOfficeStore((s) => s.devotionalKalendar);

  const selectedIso = isoDate(date);
  const todayKey = useMemo(() => todayIso(), []);
  const today = useMemo(() => parseIsoDate(todayKey), [todayKey]);

  const [mode, setMode] = useState<KalendarMode>("month");
  const [viewYear, setViewYear] = useState(() => clampYear(date.getFullYear()));
  const [viewMonth, setViewMonth] = useState(() => date.getMonth());
  const [focusedIso, setFocusedIso] = useState(selectedIso);
  const [pendingFocusIso, setPendingFocusIso] = useState<string | null>(null);
  const [previewIso, setPreviewIso] = useState<string | null>(null);

  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const cells = useMemo(
    () =>
      mode === "month"
        ? buildMonthGrid({
            year: viewYear,
            month: viewMonth,
            selectedIso,
            todayIso: todayKey,
            prayerBook,
            showDevotional,
          })
        : [],
    [mode, viewYear, viewMonth, selectedIso, todayKey, prayerBook, showDevotional],
  );

  const weeks = useMemo(() => {
    const out: KalendarCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      out.push(cells.slice(i, i + 7));
    }
    return out;
  }, [cells]);

  const notable = useMemo(
    () =>
      mode === "month"
        ? notableDaysInMonth({
            year: viewYear,
            month: viewMonth,
            selectedIso,
            todayIso: todayKey,
            prayerBook,
            showDevotional,
          })
        : [],
    [mode, viewYear, viewMonth, selectedIso, todayKey, prayerBook, showDevotional],
  );

  const yearOverview = useMemo(
    () =>
      mode === "year"
        ? buildYearOverview({
            year: viewYear,
            selectedIso,
            todayIso: todayKey,
            prayerBook,
          })
        : [],
    [mode, viewYear, selectedIso, todayKey, prayerBook],
  );

  useEffect(() => {
    if (!pendingFocusIso || mode !== "month") return;
    cellRefs.current.get(pendingFocusIso)?.focus();
    setPendingFocusIso(null);
  }, [pendingFocusIso, mode]);

  const rovingIso = useMemo(() => {
    if (cells.length === 0) return selectedIso;
    if (cells.some((c) => c.inMonth && c.iso === focusedIso)) return focusedIso;
    if (cells.some((c) => c.inMonth && c.iso === selectedIso)) return selectedIso;
    if (cells.some((c) => c.inMonth && c.iso === todayKey)) return todayKey;
    return cells.find((c) => c.inMonth)?.iso ?? cells[0].iso;
  }, [cells, focusedIso, selectedIso, todayKey]);

  const activeCell = useMemo(() => {
    if (cells.length === 0) return null;
    const wanted = previewIso ?? rovingIso;
    return cells.find((c) => c.iso === wanted) ?? cells.find((c) => c.inMonth) ?? cells[0];
  }, [cells, previewIso, rovingIso]);

  const showToday =
    viewYear !== today.getFullYear() ||
    viewMonth !== today.getMonth() ||
    selectedIso !== todayKey;

  const canPrevMonth = viewYear > YEAR_MIN || viewMonth > 0;
  const canNextMonth = viewYear < YEAR_MAX || viewMonth < 11;
  const canPrevYear = viewYear > YEAR_MIN;
  const canNextYear = viewYear < YEAR_MAX;

  function goPrevMonth() {
    if (viewMonth === 0) {
      if (viewYear <= YEAR_MIN) return;
      setViewYear(viewYear - 1);
      setViewMonth(11);
    } else {
      setViewMonth(viewMonth - 1);
    }
    setPreviewIso(null);
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      if (viewYear >= YEAR_MAX) return;
      setViewYear(viewYear + 1);
      setViewMonth(0);
    } else {
      setViewMonth(viewMonth + 1);
    }
    setPreviewIso(null);
  }

  function goPrevYear() {
    if (viewYear <= YEAR_MIN) return;
    setViewYear(viewYear - 1);
    setPreviewIso(null);
  }

  function goNextYear() {
    if (viewYear >= YEAR_MAX) return;
    setViewYear(viewYear + 1);
    setPreviewIso(null);
  }

  function moveFocus(currentIso: string, targetDate: Date) {
    const clamped = clampCalendarDate(targetDate);
    const nextIso = isoDate(clamped);
    if (nextIso === currentIso) return;
    setFocusedIso(nextIso);
    setPendingFocusIso(nextIso);
    setPreviewIso(nextIso);
    if (clamped.getFullYear() !== viewYear) setViewYear(clamped.getFullYear());
    if (clamped.getMonth() !== viewMonth) setViewMonth(clamped.getMonth());
  }

  function handleCellKeyDown(e: KeyboardEvent<HTMLButtonElement>, cell: KalendarCell) {
    let target: Date | null = null;
    switch (e.key) {
      case "ArrowLeft":
        target = addDays(cell.date, -1);
        break;
      case "ArrowRight":
        target = addDays(cell.date, 1);
        break;
      case "ArrowUp":
        target = addDays(cell.date, -7);
        break;
      case "ArrowDown":
        target = addDays(cell.date, 7);
        break;
      case "Home":
        target = addDays(cell.date, -cell.date.getDay());
        break;
      case "End":
        target = addDays(cell.date, 6 - cell.date.getDay());
        break;
      case "PageUp":
        target = shiftMonths(cell.date, e.shiftKey ? -12 : -1);
        break;
      case "PageDown":
        target = shiftMonths(cell.date, e.shiftKey ? 12 : 1);
        break;
      default:
        return;
    }
    e.preventDefault();
    moveFocus(cell.iso, target);
  }

  function openMonthFromYear(month: number) {
    const selectedDate = parseIsoDate(selectedIso);
    const nextFocusIso =
      selectedDate.getFullYear() === viewYear && selectedDate.getMonth() === month
        ? selectedIso
        : today.getFullYear() === viewYear && today.getMonth() === month
          ? todayKey
          : isoDate(new Date(viewYear, month, 1));
    setFocusedIso(nextFocusIso);
    setPendingFocusIso(nextFocusIso);
    setViewMonth(month);
    setPreviewIso(null);
    setMode("month");
  }

  return (
    <>
      <SideSheetHeader
        title={
          <p className="font-ui text-[0.65rem] uppercase tracking-[0.16em] text-rubric">
            Kalendar · {prayerBook === "1662" ? "1662 BCP" : "1928 BCP"}
          </p>
        }
        closeLabel="Close kalendar"
      >
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Kalendar view"
            className="inline-flex items-center gap-0.5 rounded-[var(--radius-sm)] bg-paper-deep/75 p-0.5"
          >
            {(
              [
                { id: "month", label: "Month" },
                { id: "year", label: "Year" },
              ] as const
            ).map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setMode(opt.id);
                    setPreviewIso(null);
                  }}
                  className={cn(
                    "min-h-11 min-w-16 rounded-[var(--radius-sm)] px-3 font-ui text-xs transition-[background-color,color,box-shadow] duration-150 md:min-h-9",
                    active
                      ? "bg-paper font-medium text-ink shadow-[var(--shadow-border)]"
                      : "text-muted hover:text-ink",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {showToday ? (
            <button
              type="button"
              onClick={() => onPick(parseIsoDate(todayKey))}
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-rule/50 bg-paper/75 px-3.5 font-ui text-xs font-medium text-ink transition-colors duration-150 hover:border-rule/75 hover:bg-paper-deep/60 md:min-h-9"
            >
              Today
            </button>
          ) : null}
        </div>

        <div className="mt-2 flex items-center gap-1">
          {mode === "month" ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                aria-label="Previous month"
                disabled={!canPrevMonth}
                onClick={goPrevMonth}
              >
                <ChevronLeft className="size-5" />
              </Button>
              <select
                aria-label="Month"
                className="bible-select min-w-0 flex-1 px-2.5! text-sm!"
                value={viewMonth}
                onChange={(e) => {
                  setViewMonth(Number(e.target.value));
                  setPreviewIso(null);
                }}
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Year"
                className="bible-select shrink-0 px-2.5! text-sm! tabular-nums"
                value={viewYear}
                onChange={(e) => {
                  setViewYear(Number(e.target.value));
                  setPreviewIso(null);
                }}
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                aria-label="Next month"
                disabled={!canNextMonth}
                onClick={goNextMonth}
              >
                <ChevronRight className="size-5" />
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                aria-label="Previous year"
                disabled={!canPrevYear}
                onClick={goPrevYear}
              >
                <ChevronLeft className="size-5" />
              </Button>
              <select
                aria-label="Year"
                className="bible-select min-w-0 flex-1 text-center text-sm! tabular-nums"
                value={viewYear}
                onChange={(e) => {
                  setViewYear(Number(e.target.value));
                  setPreviewIso(null);
                }}
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                aria-label="Next year"
                disabled={!canNextYear}
                onClick={goNextYear}
              >
                <ChevronRight className="size-5" />
              </Button>
            </>
          )}
        </div>
      </SideSheetHeader>

      <div className="folio-scroll min-h-0 flex-1 overflow-y-auto">
        {mode === "month" ? (
          <>
            <div
              role="grid"
              aria-label={`${MONTH_NAMES[viewMonth]} ${viewYear}`}
              className="px-3.5 pt-3.5 pb-2.5 sm:px-5 md:px-6"
              onMouseLeave={() => setPreviewIso(null)}
            >
              <div role="row" className="mb-1.5 grid grid-cols-7 gap-1">
                {WEEKDAY_SHORT.map((label, idx) => (
                  <div
                    key={label}
                    role="columnheader"
                    aria-label={WEEKDAY_LONG[idx]}
                    className="text-center font-ui text-[0.65rem] uppercase tracking-[0.12em] text-muted"
                  >
                    {label}
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                {weeks.map((week) => (
                  <div key={week[0].iso} role="row" className="grid grid-cols-7 gap-1">
                    {week.map((cell) => {
                      const isTabStop = cell.iso === rovingIso;
                      return (
                        <div
                          key={cell.iso}
                          role="gridcell"
                          aria-selected={cell.isSelected}
                          className="min-w-0"
                        >
                          <button
                            ref={(el) => {
                              if (el) cellRefs.current.set(cell.iso, el);
                              else cellRefs.current.delete(cell.iso);
                            }}
                            id={cell.isSelected ? SELECTED : undefined}
                            type="button"
                            tabIndex={isTabStop ? 0 : -1}
                            data-lit-color={cell.inMonth ? cell.liturgical.color : undefined}
                            aria-current={cell.isToday ? "date" : undefined}
                            aria-label={cellAriaLabel(cell)}
                            onClick={() => onPick(cell.date)}
                            onMouseEnter={() => setPreviewIso(cell.iso)}
                            onFocus={() => {
                              setFocusedIso(cell.iso);
                              setPreviewIso(cell.iso);
                            }}
                            onKeyDown={(e) => handleCellKeyDown(e, cell)}
                            className={cn(
                              "relative flex min-h-11 w-full flex-col items-center justify-center rounded-[var(--radius-sm)] px-0.5 py-1 transition-[box-shadow,background-color,transform] duration-150 active:scale-[0.97]",
                              cell.inMonth
                                ? "lit-tile text-ink"
                                : "border border-transparent text-muted/60 hover:bg-paper-deep/45 hover:text-ink-soft",
                              cell.inMonth && !cell.isSelected && "hover:ring-1 hover:ring-ink/40",
                              cell.isSelected &&
                                "font-semibold ring-2 ring-ink ring-offset-1 ring-offset-paper",
                            )}
                          >
                            <span
                              className={cn(
                                "font-ui text-sm leading-none tabular-nums",
                                cell.inMonth &&
                                  (cell.liturgical.isSunday ||
                                    cell.isRedLetter ||
                                    cell.isSelected)
                                  ? "font-semibold"
                                  : "font-normal",
                              )}
                            >
                              {cell.day}
                            </span>
                            <span
                              aria-hidden="true"
                              className="mt-1 flex h-1.5 items-center justify-center"
                            >
                              {cell.inMonth && cell.isRedLetter ? (
                                <span className="size-[5px] rounded-full bg-rubric" />
                              ) : cell.inMonth && cell.devotion && !cell.isRedLetter ? (
                                <span className="size-[4.5px] rounded-full border border-ink-soft/75" />
                              ) : null}
                            </span>
                            {cell.isToday ? (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-2.5 bottom-0.5 h-[2px] rounded-full bg-rubric"
                              />
                            ) : null}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {activeCell ? (
              <div className="mx-3.5 mb-3 rounded-[var(--radius-md)] border border-rule/45 bg-paper-deep/45 px-3.5 py-2.5 sm:mx-5 md:mx-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    data-lit-color={activeCell.liturgical.color}
                    className="lit-badge inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-ui text-[0.7rem] font-medium leading-tight"
                  >
                    <span aria-hidden="true" className="lit-dot size-2 shrink-0 rounded-full" />
                    {liturgicalColorLabel(activeCell.liturgical.color)}
                  </span>
                  {activeCell.observance ? (
                    <span className="font-ui text-[0.65rem] font-medium uppercase tracking-[0.14em] text-rubric">
                      {activeCell.observance}
                    </span>
                  ) : null}
                  {activeCell.isToday ? (
                    <span className="ml-auto font-ui text-[0.65rem] font-medium uppercase tracking-[0.14em] text-rubric">
                      Today
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 font-ui text-xs text-ink-soft">
                  {longDate(activeCell.date)}
                </p>
                <p
                  className={cn(
                    "mt-0.5 font-display text-lg leading-snug",
                    activeCell.isRedLetter ? "text-rubric" : "text-ink",
                  )}
                >
                  {activeCell.title}
                  {activeCell.liturgical.holyDay?.transferred ? (
                    <span className="font-ui text-xs text-ink-soft"> · Transferred</span>
                  ) : null}
                </p>
                {activeCell.devotion ? (
                  <p className="mt-0.5 font-display text-sm italic leading-snug text-ink-soft">
                    {activeCell.devotion.name}
                  </p>
                ) : null}
              </div>
            ) : null}

            <ColorKey prayerBook={prayerBook} className="mx-3.5 mb-3 sm:mx-5 md:mx-6" />

            {notable.length > 0 ? (
              <section
                aria-labelledby="kalendar-notable-heading"
                className="hairline-t pt-3 pb-5"
              >
                <h3
                  id="kalendar-notable-heading"
                  className="px-4 pb-2 font-ui text-[0.68rem] uppercase tracking-[0.14em] text-muted sm:px-5 md:px-6"
                >
                  Notable days
                </h3>
                <div>
                  {notable.map((item) => (
                    <button
                      key={item.iso}
                      type="button"
                      aria-label={cellAriaLabel(item)}
                      aria-current={item.isToday ? "date" : undefined}
                      onClick={() => onPick(item.date)}
                      className={cn(
                        "flex w-full items-start gap-3 border-b border-b-rule/25 border-l-2 px-4 py-2.5 text-left transition-colors duration-150 last:border-b-0 sm:px-5 md:px-6",
                        item.isSelected
                          ? "border-l-rubric bg-paper-deep/65 md:bg-paper-deep/55"
                          : "border-l-transparent hover:bg-paper-deep/45",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="flex w-10 shrink-0 flex-col items-center pt-0.5 text-center"
                      >
                        <span className="font-ui text-[0.65rem] font-medium leading-tight tracking-[0.04em] text-ink-soft">
                          {notableMonthLabel(item.date.getMonth())}
                        </span>
                        <span className="mt-0.5 font-display text-lg font-medium leading-none tabular-nums text-ink">
                          {item.day}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        data-lit-color={item.liturgical.color}
                        className="lit-swatch mt-3 size-2.5 shrink-0 rounded-full"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span
                            className={cn(
                              "font-ui text-[0.65rem] uppercase tracking-[0.12em]",
                              item.isSelected ? "text-ink-soft" : "text-muted",
                            )}
                          >
                            {WEEKDAY_LONG[item.date.getDay()]}
                          </span>
                          {item.observance ? (
                            <span className="font-ui text-[0.62rem] font-medium uppercase tracking-[0.12em] text-rubric">
                              {item.observance}
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            "block font-display text-base leading-snug",
                            item.isRedLetter ? "text-rubric" : "text-ink",
                          )}
                        >
                          {item.title}
                          {item.liturgical.holyDay?.transferred ? (
                            <span className="font-ui text-xs text-ink-soft"> · Transferred</span>
                          ) : null}
                        </span>
                        {item.devotion ? (
                          <span className="block font-display text-sm italic leading-snug text-ink-soft">
                            {item.devotion.name}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        ) : (
          <>
            <ColorKey prayerBook={prayerBook} className="mx-3.5 mt-3.5 mb-3 sm:mx-5 md:mx-6" />
            <div className="grid grid-cols-2 gap-2.5 px-3.5 pb-6 sm:grid-cols-3 sm:px-5 md:px-6">
              {yearOverview.map((m) => {
                const isCurrentView = m.month === viewMonth;
                const hasSelected = m.days.some((d) => d.isSelected);
                return (
                  <button
                    key={m.month}
                    type="button"
                    aria-label={`${m.name} ${m.year}: view month`}
                    aria-current={isCurrentView ? "true" : undefined}
                    onClick={() => openMonthFromYear(m.month)}
                    className={cn(
                      "flex flex-col rounded-[var(--radius-md)] border bg-paper-deep/30 p-2 text-left transition-colors duration-150 hover:border-rule/80 hover:bg-paper-deep/55",
                      isCurrentView || hasSelected ? "border-rubric/60" : "border-rule/40",
                    )}
                  >
                    <div className="mb-1 flex items-baseline justify-between gap-1">
                      <span className="font-display text-sm font-medium leading-none text-ink">
                        {m.shortName}
                      </span>
                      {hasSelected ? (
                        <span className="font-ui text-[0.55rem] uppercase tracking-[0.12em] text-rubric">
                          Selected
                        </span>
                      ) : null}
                    </div>
                    <div
                      aria-hidden="true"
                      className="mb-1 grid grid-cols-7 gap-[2px] text-center font-ui text-[0.5rem] leading-none text-muted"
                    >
                      {WEEKDAY_INITIALS.map((ch, idx) => (
                        <span key={idx}>{ch}</span>
                      ))}
                    </div>
                    <div aria-hidden="true" className="grid grid-cols-7 gap-[2px]">
                      {Array.from({ length: m.leadingBlanks }, (_, idx) => (
                        <span key={`blank-${idx}`} className="aspect-square" />
                      ))}
                      {m.days.map((d) => (
                        <span
                          key={d.iso}
                          data-lit-color={d.color}
                          className={cn(
                            "lit-tile relative flex aspect-square items-center justify-center rounded-[2px]",
                            d.isSelected && "z-10 ring-1 ring-ink",
                          )}
                        >
                          {d.isToday ? (
                            <span className="size-1 rounded-full bg-rubric" />
                          ) : null}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </>
  );
}

function ColorKey({ prayerBook, className }: { prayerBook: PrayerBookId; className?: string }) {
  return (
    <section
      aria-labelledby="kalendar-color-key-heading"
      className={cn(
        "rounded-[var(--radius-md)] border border-rule/45 bg-paper-deep/30 px-3.5 py-2.5",
        className,
      )}
    >
      <h3
        id="kalendar-color-key-heading"
        className="mb-2 font-ui text-[0.65rem] uppercase tracking-[0.14em] text-ink-soft"
      >
        Liturgical color key
      </h3>
      <dl className="space-y-1.5">
        {liturgicalColorsFor(prayerBook).map((c) => (
          <div key={c.id} className="grid grid-cols-[auto_3.25rem_1fr] items-start gap-x-2">
            <span
              aria-hidden="true"
              data-lit-color={c.id}
              className="lit-swatch mt-[3px] size-3 shrink-0 rounded-[3px]"
            />
            <dt className="font-ui text-xs font-medium leading-snug text-ink">{c.label}</dt>
            <dd className="font-ui text-xs leading-snug text-ink-soft">{c.meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
