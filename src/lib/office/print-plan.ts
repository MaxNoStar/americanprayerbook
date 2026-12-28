import { addDays, isoDate, startOfDay } from "../utils.ts";
import type { Block, OfficeChoices } from "./blocks.ts";
import { officeDocument, type OfficeDocument } from "./office-document.ts";
import type { OfficeId, PsalmRef, PsalmTextId, Settings, Translation } from "./types.ts";

export type PrintScope = "current" | "day" | "range";
export type PrintRangeOffices = "both" | "mp" | "ep";
export type PrintLayout = "standard" | "compact" | "two-column";
export type PrintInk = "rubric" | "bw";

export type PrintOptions = {
  scope: PrintScope;
  days: number;
  rangeOffices: PrintRangeOffices;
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

/** Round a finite day count into [PRINT_MIN_DAYS, PRINT_MAX_DAYS], or fall back to 7. */
export function clampPrintDays(days: number): number {
  if (!Number.isFinite(days)) return PRINT_DEFAULT_DAYS;
  return Math.min(PRINT_MAX_DAYS, Math.max(PRINT_MIN_DAYS, Math.round(days)));
}

export function defaultPrintOptions(showRubrics: boolean): PrintOptions {
  return {
    scope: "current",
    days: PRINT_DEFAULT_DAYS,
    rangeOffices: "both",
    layout: "standard",
    ink: "rubric",
    showRubrics,
  };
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

/** Compose pure OfficeDocuments for each print slot with the requested rubric visibility. */
export function buildPrintDocuments(
  slots: readonly PrintSlot[],
  settings: Settings,
  choices: OfficeChoices,
  showRubrics: boolean,
): PrintDocumentSpec[] {
  const printSettings: Settings = { ...settings, showRubrics };
  return slots.map((slot) => ({
    slot,
    document: officeDocument(slot.date, slot.office, printSettings, choices),
  }));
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
