import type { LiturgicalDay, OfficeId, PsalmRef, Settings } from "./types.ts";

/**
 * What a given office says, part by part. The full office is the book as it
 * stands. The shorter office is built only from what the 1928 rubrics allow:
 *
 * - Morning Prayer: "On any day, save a Day of Fasting or Abstinence … the
 *   Minister may, at his discretion, pass at once from the Sentences to the
 *   Lord's Prayer, first pronouncing, The Lord be with you … Let us pray."
 *   Evening Prayer allows the same on any day.
 * - On a fast-day morning the Confession is kept, introduced by the short
 *   bidding, "Let us humbly confess our sins unto Almighty God."
 * - "The Minister may here end the Morning Prayer with such general
 *   intercessions taken out of this Book, as he shall think fit, or with the
 *   Grace", and Evening Prayer likewise.
 *
 * Within that, it keeps one psalm, the Venite without its antiphon, one
 * canticle at Morning Prayer and two at Evening Prayer, the Creed, the two
 * Morning Prayer suffrages at both offices, and the Collect of the Day. It has
 * no hymns, Marian anthem, devotional collect, or Collects for Peace, Grace and
 * Aid.
 */
export type OfficeParts = {
  compact: boolean;
  /** The bidding, the General Confession, and the Absolution or the lay collect. */
  penitence: boolean;
  /** The long Exhortation; otherwise "Let us humbly confess our sins". */
  longExhortation: boolean;
  /** The salutation and "Let us pray", passing at once from the Sentences to the Lord's Prayer. */
  openingSalutation: boolean;
  /** The seasonal invitatory before the Venite. */
  antiphon: boolean;
  /** How many of the appointed psalms are said; null for all of them. */
  psalmLimit: number | null;
  /** Gloria in excelsis after the psalms at Evening Prayer. */
  gloriaInExcelsis: boolean;
  /** A hymn before Benedictus and before Magnificat. */
  hymns: boolean;
  /** Benedictus or Jubilate after the Second Lesson at Morning Prayer. */
  mpSecondCanticle: boolean;
  /** "Here, if it hath not already been said, shall follow the Lord's Prayer." */
  lordsPrayerRubric: boolean;
  /** Whose suffrages follow the salutation after the Creed. */
  suffrages: OfficeId;
  /** The saint of the devotional kalendar: its proper collect, or the common collect. */
  devotion: boolean;
  /** The Collects for Peace and for Grace, or for Peace and for Aid against Perils. */
  fixedCollects: boolean;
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
  "compactOffice" | "compactClose" | "extraPrayers" | "hymns" | "devotionalKalendar" | "marianAnthems"
>;

export function officeParts(
  office: OfficeId,
  day: Pick<LiturgicalDay, "isFast">,
  settings: PartsSettings,
): OfficeParts {
  if (!settings.compactOffice) {
    return {
      compact: false,
      penitence: true,
      longExhortation: settings.extraPrayers,
      openingSalutation: false,
      antiphon: true,
      psalmLimit: null,
      gloriaInExcelsis: true,
      hymns: settings.hymns !== false,
      mpSecondCanticle: true,
      lordsPrayerRubric: true,
      suffrages: office,
      devotion: settings.devotionalKalendar,
      fixedCollects: true,
      marianAnthem: settings.marianAnthems,
      afterCollects: true,
      reflection: false,
      closingPrayers: false,
    };
  }
  // Morning Prayer may not pass over the Confession on a Day of Fasting.
  const fastMorning = office === "mp" && day.isFast;
  return {
    compact: true,
    penitence: fastMorning,
    longExhortation: false,
    openingSalutation: !fastMorning,
    antiphon: false,
    psalmLimit: 1,
    gloriaInExcelsis: false,
    hymns: false,
    mpSecondCanticle: false,
    lordsPrayerRubric: false,
    suffrages: "mp",
    devotion: false,
    fixedCollects: false,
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
