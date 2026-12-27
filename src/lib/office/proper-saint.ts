import { getCollect, saintMemorialCollect } from "../../data/collects.ts";
import { properCollectOn, THEME_HYMNS, type ProperCollect } from "../../data/proper-collects.ts";
import type { KalendarDay } from "../../data/sanctorale.ts";
import { liturgicalDay, officeCollects } from "./calendar.ts";
import type { LiturgicalDay, OfficeId, PrayerBookId } from "./types";

/** A collect as it is said: its id, its title, and its words. */
export type SaidCollect = { id: string; title: string; text: string };

/** The Collects said at an office, and what is said for the saint of the devotional kalendar. */
export type OfficeCollects = {
  /** The Collect of the Day and the Collects said after it, in their order. */
  collects: SaidCollect[];
  /** The morrow, when this is the Evening Prayer of its eve and its Collects are said. */
  eve: LiturgicalDay | null;
  saint: {
    devotion: KalendarDay;
    proper: ProperCollect | null;
    /** The proper collect stands first, in place of the Collect of the Day. */
    leads: boolean;
    /** What is said in the saint’s own place after the Collects. Empty when it is all said already. */
    section: string[];
  } | null;
};

/**
 * Weekdays with a Collect of their own. On these, as on a Sunday, a saint’s proper
 * collect follows the day’s. Ash Wednesday, Ascension Day, Good Friday, Thanksgiving
 * Day and the Holy Days are known as proper days; the Ember and Rogation Days and
 * Independence Day by their own marks.
 */
const OWN_WEEKDAY_COLLECTS = new Set([
  "holy-monday",
  "holy-tuesday",
  "holy-wednesday",
  "maundy-thursday",
  "good-friday",
  "easter-even",
  "easter-monday",
  "easter-tuesday",
  "whit-monday",
  "whit-tuesday",
]);

/**
 * Whether a saint’s proper collect stands first on the day: on a weekday whose
 * Collect of the Day is the Sunday’s said again (or the Ash Wednesday or Ascension
 * collect carried through their week), and on a Sunday when the day is the Blessed
 * Virgin’s. A red-letter Holy Day kept on the day always stands first. Elsewhere the
 * proper follows the day’s own.
 */
export function properLeads(day: LiturgicalDay, proper: ProperCollect | null): boolean {
  if (!proper || day.holyDay) return false;
  if (day.isSunday) return proper.theme === "marian";
  const isPrivilegedWeekFeast =
    day.season === "holy-week" ||
    ((day.weekKey === "easter" || day.weekKey === "whitsun") && (day.weekday === 1 || day.weekday === 2));
  return (
    !day.isProperDay &&
    !day.isEmberDay &&
    !day.isRogationDay &&
    day.collects[0] !== "independence" &&
    !OWN_WEEKDAY_COLLECTS.has(day.collectId) &&
    !isPrivilegedWeekFeast
  );
}

function said(id: string, prayerBook: PrayerBookId): SaidCollect {
  return { id, ...getCollect(id, prayerBook) };
}

/**
 * The Collects of the day at one office, with the saint of the devotional kalendar
 * (null when it is not kept, or the day has none).
 *
 * With no proper collect, the common collect is said after the day’s, as before.
 * A proper collect that leads takes the place of the Collect of the Day; in a season
 * or octave with a repeating seasonal collect, the week’s Sunday collect and the
 * seasonal collect both follow it (and on a Sunday of the Blessed Virgin, the Sunday’s
 * own collects follow as well). At Evening Prayer on the eve of a greater day, whose
 * Collects are then said, the proper follows them. On a shared day whose collect
 * names one saint, the common collect names the others after it.
 */
export function collectsAt(
  date: Date,
  office: OfficeId,
  devotion: KalendarDay | null,
  prayerBook: PrayerBookId = "1928",
): OfficeCollects {
  const appointed = officeCollects(date, office, prayerBook);
  const toSaid = (id: string) => said(id, prayerBook);
  const plain = { collects: appointed.collects.map(toSaid), eve: appointed.eve };
  if (!devotion) return { ...plain, saint: null };

  const proper = properCollectOn(devotion.month, devotion.day);
  if (!proper) {
    return {
      ...plain,
      saint: { devotion, proper: null, leads: false, section: [saintMemorialCollect(devotion.memorial, devotion.plural)] },
    };
  }

  const day = liturgicalDay(date, prayerBook);
  const leads = !appointed.eve && properLeads(day, proper);
  const others = proper.others ? [saintMemorialCollect(proper.others.memorial, proper.others.plural)] : [];
  if (!leads) {
    return { ...plain, saint: { devotion, proper, leads, section: [proper.text, ...others] } };
  }

  const first: SaidCollect = { id: `saint-${devotion.month}-${devotion.day}`, title: proper.title ?? devotion.name, text: proper.text };
  const after = day.isSunday
    ? appointed.collects
    : day.seasonalCollects.length
      ? day.collects.map((id) =>
          id === "christmas-1" && day.seasonalCollects.includes("christmas") ? "christmas" : id,
        )
      : [];
  return {
    collects: [first, ...after.map(toSaid)],
    eve: null,
    saint: { devotion, proper, leads, section: others },
  };
}

/**
 * What the hymns need to know of the saint: a proper collect, whether it leads on
 * the day, and the hymns of its theme.
 */
export function saintForHymns(
  day: LiturgicalDay,
  devotion: KalendarDay,
): { name: string; memorial: string; proper: { leads: boolean; hymns: string[] } | null } {
  const proper = properCollectOn(devotion.month, devotion.day);
  return {
    name: devotion.name,
    memorial: devotion.memorial,
    proper: proper ? { leads: properLeads(day, proper), hymns: proper.hymns ?? THEME_HYMNS[proper.theme] } : null,
  };
}
