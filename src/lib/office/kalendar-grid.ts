import { devotionalOn, type KalendarDay } from "../../data/sanctorale.ts";
import { addDays, isoDate } from "../utils.ts";
import { liturgicalDay } from "./calendar.ts";
import type { LiturgicalDay, PrayerBookId, Season } from "./types.ts";

export type LiturgicalColor = LiturgicalDay["color"];

export const YEAR_MIN = 1900;
export const YEAR_MAX = 2100;

export type LiturgicalColorEntry = {
  readonly id: LiturgicalColor;
  readonly label: string;
  readonly meaning: string;
};

export const LITURGICAL_COLORS: readonly LiturgicalColorEntry[] = [
  { id: "white", label: "White", meaning: "Christmas, Epiphany, Easter, Trinity & joyful feasts" },
  { id: "red", label: "Red", meaning: "Whitsuntide, Apostles & Martyrs" },
  { id: "violet", label: "Violet", meaning: "Advent, Pre-Lent, Lent, Ember & Rogation days" },
  { id: "green", label: "Green", meaning: "After the Epiphany & Trinitytide" },
  { id: "rose", label: "Rose", meaning: "Advent III (Gaudete) & Lent IV (Laetare)" },
  { id: "black", label: "Black", meaning: "Good Friday" },
] as const;

const LITURGICAL_COLORS_1662: readonly LiturgicalColorEntry[] = LITURGICAL_COLORS.map((entry) =>
  entry.id === "violet"
    ? { ...entry, meaning: "Advent, Pre-Lent, Lent, Ember, Rogation & Whitsun Eve" }
    : entry,
);

export function liturgicalColorsFor(
  prayerBook: PrayerBookId = "1928",
): readonly LiturgicalColorEntry[] {
  return prayerBook === "1662" ? LITURGICAL_COLORS_1662 : LITURGICAL_COLORS;
}

const COLOR_LABELS: Record<LiturgicalColor, string> = {
  white: "White",
  red: "Red",
  violet: "Violet",
  green: "Green",
  rose: "Rose",
  black: "Black",
};

export function liturgicalColorLabel(color: LiturgicalColor): string {
  return COLOR_LABELS[color];
}

export type KalendarObservance = "Ember Day" | "Rogation Day" | "Fast" | null;

export type KalendarCell = {
  date: Date;
  iso: string;
  day: number;
  inMonth: boolean;
  liturgical: LiturgicalDay;
  devotion: KalendarDay | null;
  isToday: boolean;
  isSelected: boolean;
  isRedLetter: boolean;
  observance: KalendarObservance;
  title: string;
};

export type YearMonthDay = {
  date: Date;
  iso: string;
  day: number;
  color: LiturgicalColor;
  isRedLetter: boolean;
  isSunday: boolean;
  isToday: boolean;
  isSelected: boolean;
};

export type YearMonthOverview = {
  year: number;
  month: number;
  name: string;
  shortName: string;
  leadingBlanks: number;
  days: YearMonthDay[];
};

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const MONTH_ABBR = [
  "Jan.",
  "Feb.",
  "Mar.",
  "Apr.",
  "May",
  "June",
  "July",
  "Aug.",
  "Sept.",
  "Oct.",
  "Nov.",
  "Dec.",
] as const;

export function notableMonthLabel(month: number): string {
  return MONTH_ABBR[month] ?? "";
}

const WEEKDAY_SEASON_TITLE: Record<Season, string> = {
  advent: "Weekday in Advent",
  christmas: "Weekday in Christmastide",
  epiphany: "Weekday after the Epiphany",
  "pre-lent": "Weekday in Pre-Lent",
  lent: "Weekday in Lent",
  "holy-week": "Weekday in Holy Week",
  easter: "Weekday in Eastertide",
  whitsun: "Weekday in Whitsun Week",
  trinity: "Weekday after Trinity",
};

export function observanceForDay(day: LiturgicalDay): KalendarObservance {
  if (day.isEmberDay) return "Ember Day";
  if (day.isRogationDay) return "Rogation Day";
  return day.isFast ? "Fast" : null;
}

function isNamedLiturgicalDay(day: LiturgicalDay): boolean {
  return (
    day.isSunday ||
    day.holyDay !== null ||
    day.collectId === "ash-wednesday" ||
    day.season === "holy-week" ||
    ((day.weekKey === "easter" || day.weekKey === "whitsun") &&
      (day.weekday === 1 || day.weekday === 2)) ||
    (day.collectId === "ascension" && day.weekday === 4) ||
    day.collectId === "thanksgiving" ||
    day.sundayName === "Independence Day"
  );
}

export function dayTitleForKalendar(day: LiturgicalDay): string {
  if (isNamedLiturgicalDay(day)) return day.sundayName;
  return WEEKDAY_SEASON_TITLE[day.season];
}

function buildCell(params: {
  cellDate: Date;
  inMonth: boolean;
  selectedIso: string;
  todayIso: string;
  prayerBook: PrayerBookId;
  showDevotional: boolean;
}): KalendarCell {
  const { cellDate, inMonth, selectedIso, todayIso, prayerBook, showDevotional } = params;
  const iso = isoDate(cellDate);
  const liturgical = liturgicalDay(cellDate, prayerBook);
  const devotion = showDevotional
    ? devotionalOn(cellDate.getMonth() + 1, cellDate.getDate())
    : null;
  return {
    date: cellDate,
    iso,
    day: cellDate.getDate(),
    inMonth,
    liturgical,
    devotion,
    isToday: iso === todayIso,
    isSelected: iso === selectedIso,
    isRedLetter: liturgical.holyDay !== null,
    observance: observanceForDay(liturgical),
    title: dayTitleForKalendar(liturgical),
  };
}

export function buildMonthGrid(params: {
  year: number;
  month: number;
  selectedIso: string;
  todayIso: string;
  prayerBook: PrayerBookId;
  showDevotional: boolean;
}): KalendarCell[] {
  const { year, month, selectedIso, todayIso, prayerBook, showDevotional } = params;
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leading = firstOfMonth.getDay();
  const totalCells = leading + daysInMonth <= 35 ? 35 : 42;
  const gridStart = addDays(firstOfMonth, -leading);
  const cells: KalendarCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const cellDate = addDays(gridStart, i);
    cells.push(
      buildCell({
        cellDate,
        inMonth: cellDate.getFullYear() === year && cellDate.getMonth() === month,
        selectedIso,
        todayIso,
        prayerBook,
        showDevotional,
      }),
    );
  }
  return cells;
}

export function buildYearOverview(params: {
  year: number;
  selectedIso: string;
  todayIso: string;
  prayerBook: PrayerBookId;
}): YearMonthOverview[] {
  const { year, selectedIso, todayIso, prayerBook } = params;
  const months: YearMonthOverview[] = [];
  for (let month = 0; month < 12; month += 1) {
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: YearMonthDay[] = [];
    for (let d = 1; d <= daysInMonth; d += 1) {
      const date = new Date(year, month, d);
      const iso = isoDate(date);
      const lit = liturgicalDay(date, prayerBook);
      days.push({
        date,
        iso,
        day: d,
        color: lit.color,
        isRedLetter: lit.holyDay !== null,
        isSunday: lit.isSunday,
        isToday: iso === todayIso,
        isSelected: iso === selectedIso,
      });
    }
    months.push({
      year,
      month,
      name: MONTH_NAMES[month]!,
      shortName: MONTH_SHORT_NAMES[month]!,
      leadingBlanks: first.getDay(),
      days,
    });
  }
  return months;
}

export function notableDaysInMonth(params: {
  year: number;
  month: number;
  selectedIso: string;
  todayIso: string;
  prayerBook: PrayerBookId;
  showDevotional: boolean;
}): KalendarCell[] {
  const { year, month, selectedIso, todayIso, prayerBook, showDevotional } = params;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const notable: KalendarCell[] = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const cell = buildCell({
      cellDate: new Date(year, month, d),
      inMonth: true,
      selectedIso,
      todayIso,
      prayerBook,
      showDevotional,
    });
    if (
      isNamedLiturgicalDay(cell.liturgical) ||
      cell.liturgical.isEmberDay ||
      cell.liturgical.isRogationDay ||
      cell.devotion !== null
    ) {
      notable.push(cell);
    }
  }
  return notable;
}
