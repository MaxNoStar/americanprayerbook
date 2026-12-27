import type { OfficeId, PsalmRef, Settings } from "./types.ts";

/**
 * What a given office says, part by part. The full office is the book as it
 * stands. The shorter office is a briefer daily form drawn from the 1928
 * office:
 *
 * - Passing from the Sentences to the Opening Versicles and deferring the
 *   Lord's Prayer to the Prayers after the Creed (pp. 5, 21), reading one
 *   psalm (p. vii), omitting one lesson at Evening Prayer with one canticle
 *   (p. 26), and ending before the closing prayers (pp. 17, 31) follow the
 *   1928 rubrics.
 * - Omitting the fast-day morning Confession, omitting one lesson at Morning
 *   Prayer, omitting the Collect for Peace, and using the two Morning Prayer
 *   suffrages at Evening Prayer are abridgments of this book.
 *
 * Within that, it keeps the Sentence, the opening versicles, the Venite in
 * the morning without its antiphon, one psalm, one lesson (first in the
 * morning, second in the evening, switchable) with one short canticle, the
 * Creed, the Lord's Prayer, two suffrages, the Collect of the Day with the
 * Collect for Grace or for Aid against Perils, and the Grace. It omits the
 * Reading, the devotional kalendar's collect, the hymns and the Marian anthem.
 */
export type OfficeParts = {
  compact: boolean;
  /** The bidding, the General Confession, and the Absolution or the lay collect. */
  penitence: boolean;
  /** The long Exhortation; otherwise "Let us humbly confess our sins". */
  longExhortation: boolean;
  /** Passing from the Sentences directly to the Opening Versicles. */
  passToVersicles: boolean;
  /** The Lord's Prayer before the Opening Versicles. */
  openingLordsPrayer: boolean;
  /** The deferred Lord's Prayer after the Creed and salutation. */
  prayersLordsPrayer: boolean;
  /** The seasonal invitatory before the Venite. */
  antiphon: boolean;
  /** How many of the appointed psalms are said; null for all of them. */
  psalmLimit: number | null;
  /** Gloria in excelsis after the psalms at Evening Prayer. */
  gloriaInExcelsis: boolean;
  /** One lesson and one short canticle, with a choice between First and Second Lesson. */
  singleLesson: boolean;
  /** A hymn before Benedictus and before Magnificat. */
  hymns: boolean;
  /** A Reading after the Creed, when turned on in Settings. */
  reading: boolean;
  /** Whose suffrages follow the salutation after the Creed. */
  suffrages: OfficeId;
  /** The saint of the devotional kalendar: its proper collect, or the common collect. */
  devotion: boolean;
  /** All fixed collects (Peace + Grace/Aid), or only the office's own (Grace/Aid). */
  fixedCollects: "all" | "office";
  marianAnthem: boolean;
  /** The Prayers, the Litany, or the Penitential Office. */
  afterCollects: boolean;
  /** A time of silence before the Grace. */
  reflection: boolean;
  /** The Prayer for all Conditions of Men and the General Thanksgiving. */
  closingPrayers: boolean;
};

type PartsSettings = Pick<
  Settings,
  | "prayerBook"
  | "compactOffice"
  | "compactClose"
  | "extraPrayers"
  | "hymns"
  | "devotionalKalendar"
  | "marianAnthems"
>;

export function officeParts(office: OfficeId, settings: PartsSettings): OfficeParts {
  if (settings.prayerBook === "1662") {
    return {
      compact: false,
      penitence: true,
      longExhortation: true,
      passToVersicles: false,
      openingLordsPrayer: true,
      prayersLordsPrayer: true,
      antiphon: false,
      psalmLimit: null,
      gloriaInExcelsis: false,
      singleLesson: false,
      hymns: settings.hymns !== false,
      reading: true,
      suffrages: office,
      devotion: settings.devotionalKalendar,
      fixedCollects: "all",
      marianAnthem: settings.marianAnthems,
      afterCollects: true,
      reflection: false,
      closingPrayers: false,
    };
  }
  if (!settings.compactOffice) {
    return {
      compact: false,
      penitence: true,
      longExhortation: settings.extraPrayers,
      passToVersicles: false,
      openingLordsPrayer: true,
      prayersLordsPrayer: false,
      antiphon: true,
      psalmLimit: null,
      gloriaInExcelsis: true,
      singleLesson: false,
      hymns: settings.hymns !== false,
      reading: true,
      suffrages: office,
      devotion: settings.devotionalKalendar,
      fixedCollects: "all",
      marianAnthem: settings.marianAnthems,
      afterCollects: true,
      reflection: false,
      closingPrayers: false,
    };
  }
  return {
    compact: true,
    penitence: false,
    longExhortation: false,
    passToVersicles: true,
    openingLordsPrayer: false,
    prayersLordsPrayer: true,
    antiphon: false,
    psalmLimit: 1,
    gloriaInExcelsis: false,
    singleLesson: true,
    hymns: false,
    reading: false,
    suffrages: "mp",
    devotion: false,
    fixedCollects: "office",
    marianAnthem: false,
    afterCollects: false,
    reflection: settings.compactClose !== "grace",
    closingPrayers: settings.compactClose === "prayers",
  };
}

/** The appointed psalms, cut to the office's limit. A Psalm 119 section is one psalm. */
export function officePsalms(psalms: PsalmRef[], parts: Pick<OfficeParts, "psalmLimit">): PsalmRef[] {
  return parts.psalmLimit === null ? psalms : psalms.slice(0, parts.psalmLimit);
}

/**
 * A prayer list as it is said within the brackets: "Anna, John, and the harvest".
 * Each entry loses the stop it may have been typed with, since the prayer runs on
 * after it. Entries that hold a comma of their own are parted by semicolons.
 */
export function namesPhrase(names: string[]): string {
  const said = names.map((name) => name.replace(/[\s.,;:!?]+$/, "")).filter(Boolean);
  if (said.length < 2) return said[0] ?? "";
  const mark = said.some((name) => /[,;]/.test(name)) ? ";" : ",";
  const last = said[said.length - 1];
  if (said.length === 2 && mark === ",") return `${said[0]} and ${last}`;
  return `${said.slice(0, -1).join(`${mark} `)}${mark} and ${last}`;
}
