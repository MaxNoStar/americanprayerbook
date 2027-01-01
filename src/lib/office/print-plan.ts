import { occasionalCatalog } from "../../data/occasional-prayers.ts";
import { addDays, isoDate, startOfDay } from "../utils.ts";
import { occasionalSlotKey, type Block, type OfficeChoices } from "./blocks.ts";
import { liturgicalDay } from "./calendar.ts";
import { officeDocument, type OfficeDocument } from "./office-document.ts";
import type {
  AfterCollectsId,
  OfficeId,
  PrayerBookId,
  PsalmRef,
  PsalmTextId,
  Settings,
  Translation,
} from "./types.ts";

export type PrintScope = "current" | "day" | "range";
export type PrintRangeOffices = "both" | "mp" | "ep";
export type PrintLayout = "standard" | "compact" | "two-column";
export type PrintInk = "rubric" | "bw";

export type PrintOptions = {
  scope: PrintScope;
  days: number;
  rangeOffices: PrintRangeOffices;
  includeLitany: boolean;
  layout: PrintLayout;
  ink: PrintInk;
  showRubrics: boolean;
};

export type PrintSlot = {
  date: Date;
  dateIso: string;
  office: OfficeId;
};

export type PrintDocumentSpec = {
  slot: PrintSlot;
  document: OfficeDocument;
};

export type PsalmNeed = {
  key: string;
  psalms: PsalmRef[];
  translation: Translation;
  psalmText: PsalmTextId;
};

export type LessonNeed = {
  key: string;
  reference: string;
  translation: Translation;
};

export type AsyncNeeds = {
  psalms: PsalmNeed[];
  lessons: LessonNeed[];
  readings: string[];
};

export const PRINT_MIN_DAYS = 2;
export const PRINT_MAX_DAYS = 14;
const PRINT_DEFAULT_DAYS = 7;

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTH_SHORT = [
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

/** Round a finite day count into [PRINT_MIN_DAYS, PRINT_MAX_DAYS], or fall back to 7. */
export function clampPrintDays(days: number): number {
  if (!Number.isFinite(days)) return PRINT_DEFAULT_DAYS;
  return Math.min(PRINT_MAX_DAYS, Math.max(PRINT_MIN_DAYS, Math.round(days)));
}

export function defaultPrintOptions(showRubrics: boolean, includeLitany = false): PrintOptions {
  return {
    scope: "current",
    days: PRINT_DEFAULT_DAYS,
    rangeOffices: "both",
    includeLitany,
    layout: "standard",
    ink: "rubric",
    showRubrics,
  };
}

/** Sundays, Wednesdays, and Fridays are the appointed Litany days. */
export function isLitanyDay(date: Date): boolean {
  const dow = date.getDay();
  return dow === 0 || dow === 3 || dow === 5;
}

/**
 * Whether `slot` carries the Litany when the Litany is enabled for `slots`:
 * - Only Sundays, Wednesdays, and Fridays.
 * - Always at Morning Prayer on those days (both 1928 and 1662).
 * - Never at 1662 Evening Prayer (1662 appoints the Litany after Morning Prayer only).
 * - At 1928 Evening Prayer only when that day's Morning Prayer is not also in `slots`.
 */
export function isLitanySlot(
  slot: PrintSlot,
  slots: readonly PrintSlot[],
  prayerBook: PrayerBookId,
): boolean {
  if (!isLitanyDay(slot.date)) return false;
  if (slot.office === "mp") return true;
  if (prayerBook === "1662") return false;
  return !slots.some((s) => s.dateIso === slot.dateIso && s.office === "mp");
}

/** Return the slots in `slots` that receive the Litany under `prayerBook`. */
export function getLitanySlots(
  slots: readonly PrintSlot[],
  prayerBook: PrayerBookId,
): PrintSlot[] {
  return slots.filter((slot) => isLitanySlot(slot, slots, prayerBook));
}

/** Format distinct Litany slot dates as "Sun Dec 27, Wed Dec 30, and Fri Jan 1". */
export function formatLitanyDates(slots: readonly PrintSlot[]): string {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const slot of slots) {
    if (seen.has(slot.dateIso)) continue;
    seen.add(slot.dateIso);
    const weekday = WEEKDAY_SHORT[slot.date.getDay()]!;
    const month = MONTH_SHORT[slot.date.getMonth()]!;
    labels.push(`${weekday} ${month} ${slot.date.getDate()}`);
  }
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0]!;
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, and ${labels[labels.length - 1]}`;
}

/**
 * Expand print options into an ordered list of calendar slots at local midnight.
 */
export function buildPrintSlots(
  startDate: Date,
  currentOffice: OfficeId,
  options: Pick<PrintOptions, "scope" | "days" | "rangeOffices">,
): PrintSlot[] {
  const base = startOfDay(startDate);

  if (options.scope === "current") {
    return [{ date: base, dateIso: isoDate(base), office: currentOffice }];
  }

  if (options.scope === "day") {
    const dateIso = isoDate(base);
    return [
      { date: addDays(base, 0), dateIso, office: "mp" },
      { date: addDays(base, 0), dateIso, office: "ep" },
    ];
  }

  const count = clampPrintDays(options.days);
  const offices: readonly OfficeId[] =
    options.rangeOffices === "both" ? ["mp", "ep"] : [options.rangeOffices];
  const slots: PrintSlot[] = [];

  for (let i = 0; i < count; i++) {
    const dayDate = addDays(base, i);
    const dateIso = isoDate(dayDate);
    for (const office of offices) {
      slots.push({ date: addDays(base, i), dateIso, office });
    }
  }

  return slots;
}

function slotAfterCollects(
  slot: PrintSlot,
  slotCount: number,
  litanyKeys: ReadonlySet<string>,
  settings: Pick<Settings, "prayerBook" | "afterCollects">,
  includeLitany: boolean,
): AfterCollectsId {
  const isLitany = litanyKeys.has(`${slot.dateIso}:${slot.office}`);
  if (includeLitany) {
    if (isLitany) {
      return slotCount === 1 && settings.prayerBook === "1928" && settings.afterCollects === "both"
        ? "both"
        : "litany";
    }
    if (slotCount === 1) return settings.afterCollects;
    return "prayers";
  }
  if (slotCount > 1) return "prayers";
  if (isLitany) {
    return settings.afterCollects === "penitential" ? "penitential" : "prayers";
  }
  return settings.afterCollects;
}

function slotUsesPrayersMode(
  prayerBook: PrayerBookId,
  office: OfficeId,
  afterCollects: AfterCollectsId,
): boolean {
  if (prayerBook === "1662") {
    if (office === "ep") return true;
    return afterCollects !== "litany" && afterCollects !== "both";
  }
  return afterCollects === "prayers";
}

/**
 * Count the total valid, non-`includedToday` checked occasional prayers and
 * thanksgivings that will actually render across `slots`.
 */
export function countPrintOccasional(
  slots: readonly PrintSlot[],
  settings: Settings,
  includeLitany: boolean,
  occasionalBySlot?: Readonly<Record<string, readonly string[]>>,
): number {
  if (!occasionalBySlot || slots.length === 0) return 0;
  const catalog = occasionalCatalog(settings.prayerBook, settings.statePrayers);
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const litanyKeys = new Set(
    getLitanySlots(slots, settings.prayerBook).map((s) => `${s.dateIso}:${s.office}`),
  );

  let total = 0;
  for (const slot of slots) {
    const ids = occasionalBySlot[occasionalSlotKey(settings.prayerBook, slot.dateIso, slot.office)];
    if (!ids || ids.length === 0) continue;
    const effective = slotAfterCollects(slot, slots.length, litanyKeys, settings, includeLitany);
    if (!slotUsesPrayersMode(settings.prayerBook, slot.office, effective)) continue;

    let isEmberDay: boolean | undefined;
    for (const id of new Set(ids)) {
      const entry = byId.get(id);
      if (!entry) continue;
      if (entry.autoTag === "ember-1662") {
        if (isEmberDay === undefined) {
          isEmberDay = liturgicalDay(slot.date, "1662").isEmberDay;
        }
        if (isEmberDay) continue;
      }
      total += 1;
    }
  }

  return total;
}

/**
 * Compose pure OfficeDocuments for each print slot with the requested rubric
 * visibility, inline Litany scheduling, and per-slot occasional prayers,
 * without mutating `settings`.
 */
export function buildPrintDocuments(
  slots: readonly PrintSlot[],
  settings: Settings,
  choices: OfficeChoices,
  showRubrics: boolean,
  includeLitany = false,
  occasionalBySlot?: Readonly<Record<string, readonly string[]>>,
): PrintDocumentSpec[] {
  const litanyKeys = new Set(
    getLitanySlots(slots, settings.prayerBook).map((s) => `${s.dateIso}:${s.office}`),
  );
  return slots.map((slot) => {
    const afterCollects = slotAfterCollects(
      slot,
      slots.length,
      litanyKeys,
      settings,
      includeLitany,
    );
    const printSettings: Settings = { ...settings, showRubrics, afterCollects };
    const slotKey = occasionalSlotKey(settings.prayerBook, slot.dateIso, slot.office);
    const occasionalIds = occasionalBySlot?.[slotKey] ?? [];
    return {
      slot,
      document: officeDocument(slot.date, slot.office, printSettings, choices, occasionalIds),
    };
  });
}

/** Stable deduplication key for a Psalm block's async fetch. */
export function psalmNeedKey(
  psalms: readonly PsalmRef[],
  translation: Translation,
  psalmText: PsalmTextId,
): string {
  const refs = psalms.map((p) => `${p.psalm}:${p.from ?? ""}-${p.to ?? ""}`).join(",");
  return `${psalmText}|${translation}|${refs}`;
}

/** Stable deduplication key for a Lesson block's async fetch. */
export function lessonNeedKey(reference: string, translation: Translation): string {
  return `${translation}|${reference.trim()}`;
}

/**
 * Walk every block (including nested section blocks) across `docs` and return
 * deduplicated async scripture, psalm, and reading requirements in encounter order.
 */
export function collectAsyncNeeds(docs: readonly PrintDocumentSpec[]): AsyncNeeds {
  const psalms: PsalmNeed[] = [];
  const lessons: LessonNeed[] = [];
  const readings: string[] = [];

  const seenPsalms = new Set<string>();
  const seenLessons = new Set<string>();
  const seenReadings = new Set<string>();

  function walk(blocks: readonly Block[]): void {
    for (const block of blocks) {
      switch (block.kind) {
        case "section":
          walk(block.blocks);
          break;
        case "psalms": {
          if (block.psalms.length === 0) break;
          const key = psalmNeedKey(block.psalms, block.translation, block.psalmText);
          if (seenPsalms.has(key)) break;
          seenPsalms.add(key);
          psalms.push({
            key,
            psalms: block.psalms.map((p) => ({ ...p })),
            translation: block.translation,
            psalmText: block.psalmText,
          });
          break;
        }
        case "lesson": {
          const reference = block.reference.trim();
          if (!reference) break;
          const key = lessonNeedKey(reference, block.translation);
          if (seenLessons.has(key)) break;
          seenLessons.add(key);
          lessons.push({
            key,
            reference,
            translation: block.translation,
          });
          break;
        }
        case "reading": {
          const id = block.id.trim();
          if (!id || seenReadings.has(id)) break;
          seenReadings.add(id);
          readings.push(id);
          break;
        }
        default:
          break;
      }
    }
  }

  for (const spec of docs) {
    walk(spec.document.blocks);
  }

  return { psalms, lessons, readings };
}

/** Suggested document title (and PDF filename) for a set of print slots. */
export function formatPrintTitle(slots: readonly PrintSlot[]): string {
  const first = slots[0];
  if (!first) return "The Daily Office";
  if (slots.length === 1) {
    const officeName = first.office === "mp" ? "Morning Prayer" : "Evening Prayer";
    return `${officeName} — ${first.dateIso}`;
  }
  const last = slots[slots.length - 1] ?? first;
  if (slots.every((slot) => slot.dateIso === first.dateIso)) {
    return `Daily Office — ${first.dateIso}`;
  }
  return `Daily Office — ${first.dateIso} to ${last.dateIso}`;
}
