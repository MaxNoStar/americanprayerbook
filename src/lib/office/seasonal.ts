import { VENITE_ANTIPHONS, type SentenceOccasion, type VeniteAntiphon } from "../../data/liturgy.ts";
import { addDays, parseIsoDate, startOfDay } from "../utils.ts";
import { easterSunday } from "./calendar.ts";
import type { LiturgicalDay } from "./types";

function onOrAfter(date: Date, other: Date): boolean {
  return startOfDay(date).getTime() >= startOfDay(other).getTime();
}

function before(date: Date, other: Date): boolean {
  return startOfDay(date).getTime() < startOfDay(other).getTime();
}

function sameCalendarDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function movableFeasts(date: Date) {
  const easter = easterSunday(date.getFullYear());
  return {
    easter,
    ascension: addDays(easter, 39),
    pentecost: addDays(easter, 49),
    trinity: addDays(easter, 56),
  };
}

export function isEasterDay(cal: LiturgicalDay): boolean {
  const date = parseIsoDate(cal.date);
  return sameCalendarDay(date, easterSunday(date.getFullYear()));
}

export function mayOmitVenite(cal: LiturgicalDay): boolean {
  return cal.collectId === "ash-wednesday" || cal.collectId === "good-friday";
}

export function sentenceOccasion(cal: LiturgicalDay): SentenceOccasion {
  if (cal.collectId === "thanksgiving") return "thanksgiving";
  if (cal.collectId === "good-friday") return "good-friday";

  const date = parseIsoDate(cal.date);
  const { easter, ascension, pentecost, trinity } = movableFeasts(date);

  if (cal.season === "advent") return "advent";
  if (cal.season === "christmas") return "christmas";
  if (cal.season === "epiphany") return "epiphany";
  if (cal.season === "lent" || cal.season === "holy-week" || cal.season === "pre-lent") {
    return cal.season === "pre-lent" ? "any" : "lent";
  }
  if (cal.season === "easter") {
    if (onOrAfter(date, ascension)) return "ascension";
    return "easter";
  }
  if (cal.season === "whitsun") return "whitsun";
  if (sameCalendarDay(date, trinity) || (cal.weekKey === "trinity" && cal.isSunday)) return "trinity";
  // Keep Easter-week / Ascension / Whitsun covered even if season tagging drifts
  if (onOrAfter(date, easter) && before(date, ascension)) return "easter";
  if (onOrAfter(date, ascension) && before(date, pentecost)) return "ascension";
  if (onOrAfter(date, pentecost) && before(date, trinity)) return "whitsun";
  return "any";
}

export function veniteAntiphon(cal: LiturgicalDay): VeniteAntiphon | null {
  const date = parseIsoDate(cal.date);
  const { easter, ascension, pentecost, trinity } = movableFeasts(date);
  const holyId = cal.holyDay?.id ?? "";

  if (cal.season === "advent" && cal.isSunday) return VENITE_ANTIPHONS.advent!;
  if (cal.season === "christmas") return VENITE_ANTIPHONS.christmas!;

  const epiphanyOctave = date.getMonth() === 0 && date.getDate() >= 6 && date.getDate() <= 13;
  if (epiphanyOctave || holyId === "transfiguration") return VENITE_ANTIPHONS.epiphany!;

  // Easter Day uses Christ our Passover, not the Venite
  if (onOrAfter(date, addDays(easter, 1)) && before(date, ascension)) return VENITE_ANTIPHONS.easter!;
  if (onOrAfter(date, ascension) && before(date, pentecost)) return VENITE_ANTIPHONS.ascension!;
  if (onOrAfter(date, pentecost) && before(date, addDays(pentecost, 7))) return VENITE_ANTIPHONS.whitsun!;
  if (sameCalendarDay(date, trinity)) return VENITE_ANTIPHONS.trinity!;
  if (holyId === "purification" || holyId === "annunciation") return VENITE_ANTIPHONS.incarnation!;
  if (cal.holyDay) return VENITE_ANTIPHONS.saints!;
  return null;
}
