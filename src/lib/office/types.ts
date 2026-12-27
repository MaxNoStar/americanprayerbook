export type PrayerBookId = "1928" | "1662";
export type StatePrayersId = "us" | "royal";
export type Translation = "kjv" | "web";
export type LectionaryId = "1662" | "1871" | "1928";
export type PsalterId = "30day" | "1928";
export type PsalmTextId = "bcp1928" | "bible";
export type ProperId = "1662" | "1928";
export type OfficeId = "mp" | "ep";

export type PsalmRef = {
  psalm: number;
  from?: number;
  to?: number;
};

export type OfficeLessons = {
  psalms: string[];
  first: string;
  second: string;
};

export type DayOffice = {
  title?: string;
  mp: OfficeLessons;
  ep: OfficeLessons;
};

export type Season =
  | "advent"
  | "christmas"
  | "epiphany"
  | "pre-lent"
  | "lent"
  | "holy-week"
  | "easter"
  | "whitsun"
  | "trinity";

export type LiturgicalDay = {
  date: string;
  weekday: number; // 0 Sun
  weekdayKey: "sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat";
  season: Season;
  weekKey: string;
  sundayName: string;
  /** A Holy Day kept today. `month` and `day` are its own date; `transferred` says it has been moved from it. */
  holyDay: { id: string; name: string; month: number; day: number; transferred: boolean } | null;
  /** 1928 “A Saint’s Day”, when the calendar names a saint. Null on other days. */
  saint: { name: string; memorial: string } | null;
  collectId: string;
  /** Every Collect the rubrics order for the day, in the order said. The first is the Collect of the day. */
  collects: string[];
  /**
   * The Collects the rubrics order after the Collect of the day (Advent, the octaves, Lent,
   * Holy Week, Easter and Whitsun Weeks), in order, even where the day's own is one of them.
   */
  seasonalCollects: string[];
  color: "violet" | "white" | "green" | "red" | "black" | "rose";
  /** A fast or day of abstinence in the 1928 Table of Fasts. */
  isFast: boolean;
  /** One of the twelve Ember Days. Also a fast. */
  isEmberDay: boolean;
  /** A Rogation Day: a Day of Solemn Supplication, and not a fast. */
  isRogationDay: boolean;
  isSunday: boolean;
  isProperDay: boolean;
};

export type ResolvedOffice = {
  calendar: LiturgicalDay;
  office: OfficeId;
  psalms: PsalmRef[];
  psalmSource: string;
  first: string;
  second: string;
  lessonSource: string;
  collectId: string;
  sentenceSeason: Season | "any";
  /** At Evening Prayer on the eve of a Feast with an Eve in the table, its title ("Eve of St. Andrew"). */
  eve: string | null;
};

export type CreedId = "apostles" | "nicene";
export type AfterCollectsId = "prayers" | "litany" | "penitential" | "both";
export type RsvpTheme = "parchment" | "night" | "lamp";
/** Page theme. "auto" follows the device. */
export type ThemeId = "auto" | "light" | "dark";

export type ArticlesPane = "articles" | "homilies" | "confessions" | "readings";
export type BiblePane = "lessons" | "browse";
/** Nothing; a time for reflection; or reflection, All Conditions and the General Thanksgiving. */
export type CompactClose = "grace" | "reflect" | "prayers";
/** Which offices have a Reading after the Creed. */
export type OfficeReadingId = "off" | "mp" | "ep" | "both";
/** Which tradition of commentaries is read after the Creed on Sundays and holy days. */
export type ReadingTraditionId = "traditional" | "anglo-catholic";
/** Whether a Reading belongs to one tradition or to both. */
export type ReadingTraditionScope = "both" | ReadingTraditionId;
/** Filter shown in the Readings library. */
export type ReadingFilter = "all" | ReadingTraditionId;
export type RosaryKind = "five-decade" | "anglican" | "trent";
export type RosarySet = "joyful" | "sorrowful" | "glorious" | "luminous";
export type RosaryViewId = "beads" | "classic";
export type RosaryColorId =
  | "blue"
  | "ivory"
  | "garnet"
  | "violet"
  | "forest"
  | "walnut"
  | "obsidian"
  | "rose";
export type RosaryFinishId = "marble" | "solid" | "wood" | "pearl";
export type RosaryMetalId = "silver" | "brass";

export type Settings = {
  /** Which Book of Common Prayer orders the Daily Office. */
  prayerBook: PrayerBookId;
  translation: Translation;
  lectionary: LectionaryId;
  psalter: PsalterId;
  psalmText: PsalmTextId;
  propers: ProperId;
  useProperPsalms: boolean;
  /** Optional East, West, and old English kalendar. Does not displace a red-letter collect. */
  devotionalKalendar: boolean;
  showRubrics: boolean;
  extraPrayers: boolean;
  /** State prayers in the 1662 office: for the President, or for the Sovereign and Royal Family. */
  statePrayers: StatePrayersId;
  /** The seasonal anthem of the Blessed Virgin, after the third collect. */
  marianAnthems: boolean;
  /** A hymn from the 1916 Hymnal, before Benedictus and before Magnificat. */
  hymns: boolean;
  /** A Reading from the Fathers, the Reformers or the English divines, after the Creed. */
  officeReading: OfficeReadingId;
  /** The tradition of homilies read on Sundays and holy days when A Reading is on. */
  readingTradition: ReadingTraditionId;
  /**
   * Said without a Priest: the Collect for pardon in place of the Absolution, and
   * "O Lord, hear our prayer" in place of "The Lord be with you".
   */
  layReader: boolean;
  /**
   * The shorter office, passing from the Sentences to the Opening Versicles,
   * keeping one psalm and one lesson with a short canticle, and ending after
   * the Collects.
   */
  compactOffice: boolean;
  /** What the shorter office says between the Collects and the Grace. */
  compactClose: CompactClose;
  /** Named in the note of the Prayer for all Conditions of Men. */
  intercessions: string[];
  /** Named in the note of the General Thanksgiving. */
  thanksgivings: string[];
  creed: CreedId;
  afterCollects: AfterCollectsId;
  theme: ThemeId;
  fontSize: "sm" | "md" | "lg";
  rsvpWpm: number;
  rsvpTheme: RsvpTheme;
  rosaryView: RosaryViewId;
  rosaryColor: RosaryColorId;
  rosaryFinish: RosaryFinishId;
  rosaryMetal: RosaryMetalId;
};
