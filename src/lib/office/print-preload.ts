import { loadLesson, loadPsalms, type LoadedVerse } from "./bible.ts";
import { collectAsyncNeeds, type PrintDocumentSpec } from "./print-plan.ts";
import { loadReading, type Reading } from "./readings.ts";

export type PsalmGroup = {
  heading: string;
  verses: LoadedVerse[];
  latin?: string;
};

export type PreloadedOfficeContent = {
  psalms: ReadonlyMap<string, PsalmGroup[]>;
  lessons: ReadonlyMap<string, LoadedVerse[]>;
  readings: ReadonlyMap<string, Reading | null>;
  failedPsalms: ReadonlySet<string>;
  failedLessons: ReadonlySet<string>;
  failedReadings: ReadonlySet<string>;
  missingCount: number;
  totalCount: number;
};

export type PreloadDeps = {
  loadPsalms: typeof loadPsalms;
  loadLesson: typeof loadLesson;
  loadReading: typeof loadReading;
};

export type PreloadProgress = {
  done: number;
  total: number;
};

/**
 * Concurrently load all deduplicated psalms, lessons, and readings required by
 * `docs`, tracking progress and distinguishing offline/network failures from
 * fulfilled-but-missing texts so print components can render synchronously.
 */
export async function preloadOfficeContent(
  docs: readonly PrintDocumentSpec[],
  deps?: Partial<PreloadDeps>,
  onProgress?: (progress: PreloadProgress) => void,
): Promise<PreloadedOfficeContent> {
  const needs = collectAsyncNeeds(docs);
  const total = needs.psalms.length + needs.lessons.length + needs.readings.length;

  const psalms = new Map<string, PsalmGroup[]>();
  const lessons = new Map<string, LoadedVerse[]>();
  const readings = new Map<string, Reading | null>();
  const failedPsalms = new Set<string>();
  const failedLessons = new Set<string>();
  const failedReadings = new Set<string>();

  if (total === 0) {
    onProgress?.({ done: 0, total: 0 });
    return {
      psalms,
      lessons,
      readings,
      failedPsalms,
      failedLessons,
      failedReadings,
      missingCount: 0,
      totalCount: 0,
    };
  }

  const activeDeps: PreloadDeps = {
    loadPsalms: deps?.loadPsalms ?? loadPsalms,
    loadLesson: deps?.loadLesson ?? loadLesson,
    loadReading: deps?.loadReading ?? loadReading,
  };

  let done = 0;
  let missingCount = 0;
  onProgress?.({ done: 0, total });

  const tasks: Promise<void>[] = [
    ...needs.psalms.map(async (need) => {
      try {
        const groups = await activeDeps.loadPsalms(
          need.psalms,
          need.translation,
          need.psalmText,
        );
        psalms.set(need.key, groups);
        if (groups.length === 0 || groups.some((group) => group.verses.length === 0)) {
          missingCount += 1;
        }
      } catch {
        failedPsalms.add(need.key);
        missingCount += 1;
      } finally {
        done += 1;
        onProgress?.({ done, total });
      }
    }),
    ...needs.lessons.map(async (need) => {
      try {
        const verses = await activeDeps.loadLesson(need.reference, need.translation);
        lessons.set(need.key, verses);
        if (verses.length === 0) {
          missingCount += 1;
        }
      } catch {
        failedLessons.add(need.key);
        missingCount += 1;
      } finally {
        done += 1;
        onProgress?.({ done, total });
      }
    }),
    ...needs.readings.map(async (id) => {
      try {
        const reading = await activeDeps.loadReading(id);
        readings.set(id, reading);
        if (reading === null) {
          missingCount += 1;
        }
      } catch {
        failedReadings.add(id);
        missingCount += 1;
      } finally {
        done += 1;
        onProgress?.({ done, total });
      }
    }),
  ];

  await Promise.allSettled(tasks);

  return {
    psalms,
    lessons,
    readings,
    failedPsalms,
    failedLessons,
    failedReadings,
    missingCount,
    totalCount: total,
  };
}
