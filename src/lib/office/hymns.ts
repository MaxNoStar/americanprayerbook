import type { LiturgicalDay, OfficeId } from "./types";

export type Hymn = {
  n: string;
  title: string;
  section: string;
  tune: string;
  author: string;
  verses: string[];
};

/** Longer than this, a hymn stays in the book and is not read at the office. */
const OFFICE_VERSES = 9;

const FEAST_SECTION: Record<string, string> = {
  christmas: "Christmas",
  stephen: "St. Stephen",
  john: "St. John the Evangelist",
  innocents: "Holy Innocents",
  circumcision: "Circumcision",
  epiphany: "Epiphany",
  purification: "The Presentation of Christ, or Purification of St. Mary",
  annunciation: "The Annunciation",
  paul: "Conversion of St. Paul",
  matthias: "St. Matthias",
  mark: "St. Mark",
  "philip-james": "St. Philip and St. James",
  barnabas: "St. Barnabas",
  baptist: "St. John Baptist",
  peter: "St. Peter",
  james: "St. James",
  transfiguration: "The Transfiguration",
  bartholomew: "St. Bartholomew",
  matthew: "St. Matthew",
  michael: "St. Michael and All Angels",
  luke: "St. Luke",
  "simon-jude": "St. Simon and St. Jude",
  andrew: "St. Andrew",
  thomas: "St. Thomas",
  "all-saints": "All Saints",
};

function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.round((date.getTime() - start.getTime()) / 86400000);
}

/** A day that has its own hymns. A season is not one of these: Lent still yields to a memorial. */
function occasionSections(day: LiturgicalDay): string[] | null {
  const feast = day.holyDay ? FEAST_SECTION[day.holyDay.id] : undefined;
  if (feast) return [feast];
  if (day.sundayName === "Thanksgiving Day" || day.collectId === "thanksgiving") return ["Thanksgiving Day"];
  if (day.collectId === "ascension") return ["Ascension Day"];
  if (day.collectId === "ash-wednesday") return ["Ash Wednesday and Lent"];
  if (day.collectId === "good-friday" || day.collectId === "maundy-thursday") return ["Holy Week"];
  if (day.collectId === "easter-even") return ["Easter Even"];
  if (day.isSunday && day.weekKey === "easter") return ["Easter Day"];
  if (day.isSunday && day.season === "holy-week") return ["Holy Week"];
  if (day.isSunday && day.weekKey === "whitsun") return ["Whitsunday"];
  if (day.isSunday && day.weekKey === "trinity" && day.collectId === "trinity") return ["Trinity Sunday"];
  return null;
}

function memorialSections(name: string, memorial: string): string[] {
  const s = `${name} ${memorial}`.toLowerCase();
  if (/mary the virgin|blessed virgin|our lady|theotokos/.test(s)) return ["The Annunciation"];
  if (/john baptist|the forerunner|beheading of st\.? john/.test(s)) return ["St. John Baptist"];
  if (/\b(saint|st\.?) paul\b/.test(s)) return ["Conversion of St. Paul"];
  if (/latin gate|john the evangelist/.test(s)) return ["St. John the Evangelist"];
  if (/archangel|\b(michael|gabriel|raphael|uriel)\b|\bangel/.test(s)) return ["St. Michael and All Angels"];
  if (/martyr/.test(s)) return ["St. Stephen", "All Saints"];
  return ["All Saints"];
}

function seasonSections(day: LiturgicalDay, office: OfficeId): string[] {
  switch (day.season) {
    case "advent":
      return ["Advent"];
    case "christmas":
      return ["Christmas"];
    case "epiphany":
      return day.weekKey === "epiphany-1" ? ["Epiphany"] : ["Sundays after Epiphany"];
    case "pre-lent":
      return ["Septuagesima"];
    case "lent":
      return ["Ash Wednesday and Lent"];
    case "holy-week":
      return day.weekday === 6 ? ["Easter Even"] : ["Holy Week"];
    case "easter":
      // The Friday and Saturday after Ascension Day belong to the fifth week after Easter
      // by their Sunday, but say the Ascension Collect: their hymns are the Ascension's too.
      return day.weekKey === "ascension-week" || day.collects.includes("ascension") ? ["Ascension Day"] : ["Easter Day"];
    case "whitsun":
      return ["Whitsunday"];
    default:
      if (day.weekKey === "trinity") return ["Trinity Sunday"];
      if (day.isSunday) return ["The Lord's Day"];
      if (day.weekday === 5) return ["Friday"];
      return office === "mp" ? ["Morning", "Through the Week"] : ["Evening"];
  }
}

function poolOf(hymns: Hymn[], sections: string[]): Hymn[] {
  const inSection = hymns.filter((h) => sections.includes(h.section) && h.verses.length > 0);
  const short = inSection.filter((h) => h.verses.length <= OFFICE_VERSES);
  const list = short.length ? short : inSection;
  const fallback = list.length
    ? list
    : hymns.filter((h) => h.section === "Morning" && h.verses.length <= OFFICE_VERSES);
  // Every list can come back empty if the hymnal is filtered down to nothing;
  // dividing by zero here used to hand `undefined` to a caller that reads .verses.
  return fallback.length ? fallback : hymns.filter((h) => h.verses.length > 0);
}

/**
 * Where Evening Prayer turns when the day's section has the one hymn, and Morning
 * Prayer has it. Friday keeps its hymn in the morning and has an Evening hymn. A
 * saint's day has one of the hymns for All Saints, but keeps the season's in
 * Christmastide, and from Septuagesima, when no Alleluia is said, as some of those do.
 */
function companionSections(day: LiturgicalDay, sections: string[]): string[] {
  if (sections.includes("Friday")) return ["Evening"];
  const seasonal = ["christmas", "pre-lent", "lent", "holy-week"].includes(day.season);
  return seasonal ? seasonSections(day, "ep") : ["All Saints"];
}

/**
 * At Evening Prayer on the eve of a greater Feast, whose Collect is then said, the
 * Feast's own hymns, or its season's when the season turns with it, as on the eve of
 * Advent Sunday. An ordinary Saturday keeps the Evening hymns.
 */
function eveSections(day: LiturgicalDay, eve: LiturgicalDay | null): string[] | null {
  if (!eve) return null;
  return occasionSections(eve) ?? (eve.season !== day.season ? seasonSections(eve, "ep") : null);
}

/**
 * The hymn appointed before Benedictus or Magnificat. Red-letter days win, then
 * memorials, then the season. Evening Prayer never repeats the morning's hymn: it
 * reads from the other half of the same section, or from a companion section.
 */
export function appointedHymn(
  hymns: Hymn[],
  date: Date,
  office: OfficeId,
  day: LiturgicalDay,
  devotion: { name: string; memorial: string } | null,
  eve: LiturgicalDay | null = null,
): Hymn | null {
  const ofDay = (which: OfficeId) =>
    occasionSections(day) ??
    (devotion ? memorialSections(devotion.name, devotion.memorial) : seasonSections(day, which));
  const salt = dayOfYear(date) + date.getFullYear();
  const at = (pool: Hymn[], index: number): Hymn | null => (pool.length ? pool[index % pool.length]! : null);
  const morning = at(poolOf(hymns, ofDay("mp")), salt);
  if (office === "mp") return morning;

  const sections = eveSections(day, eve) ?? ofDay("ep");
  let pool = poolOf(hymns, sections);
  if (pool.length === 1 && pool[0]!.n === morning?.n) pool = poolOf(hymns, companionSections(day, sections));
  const index = salt + Math.floor(pool.length / 2);
  const evening = at(pool, index);
  return evening && evening.n === morning?.n ? at(pool, index + 1) : evening;
}
