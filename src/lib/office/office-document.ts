import { hymnFor } from "../../data/hymnal.ts";
import * as L from "../../data/liturgy.ts";
import { MARIAN_ANTHEM_OMITTED, marianAnthem } from "../../data/marian.ts";
import { devotionalOn, type KalendarDay } from "../../data/sanctorale.ts";
import { afterCollects, conditionsAndThanksgiving } from "./after-collects.ts";
import { prayer, rubricPrinter, type Block, type OfficeChoices, type PrintRubric } from "./blocks.ts";
import { officeParts, officePsalms, type OfficeParts } from "./compact-office.ts";
import { resolveOffice } from "./lectionary.ts";
import { blocks1662, isAthanasianCreedDay, isBenedictusExcluded } from "./office-1662.ts";
import { collectsAt } from "./proper-saint.ts";
import { officeReading } from "./readings.ts";
import { isEasterDay, mayOmitVenite, sentenceOccasion, veniteAntiphon } from "./seasonal.ts";
import type { LiturgicalDay, OfficeId, ResolvedOffice, Settings } from "./types";

export { isAthanasianCreedDay, isBenedictusExcluded };

/**
 * The office as it is said on a day: what comes, and in what order, under these
 * settings and choices. It is data and nothing else. `OfficeView` draws it, and
 * the tests read it.
 */
export type OfficeDocument = { heading: OfficeHeading; blocks: Block[] };

/** What the day is called, at the head of the page. */
export type OfficeHeading = {
  day: string;
  eve: string | null;
  saint: string | null;
  observance: string | null;
};

type Context = {
  date: Date;
  office: OfficeId;
  settings: Settings;
  choices: OfficeChoices;
  resolved: ResolvedOffice;
  day: LiturgicalDay;
  parts: OfficeParts;
  /** The saint in the devotional kalendar, if it is kept. */
  devotion: KalendarDay | null;
  rubric: PrintRubric;
};

export function officeDocument(
  date: Date,
  office: OfficeId,
  settings: Settings,
  choices: OfficeChoices,
): OfficeDocument {
  const resolved = resolveOffice(date, office, settings);
  const day = resolved.calendar;
  const devotion = settings.devotionalKalendar ? devotionalOn(date.getMonth() + 1, date.getDate()) : null;
  const context: Context = {
    date,
    office,
    settings,
    choices,
    resolved,
    day,
    parts: officeParts(office, settings),
    devotion,
    rubric: rubricPrinter(settings.showRubrics),
  };
  return {
    heading: {
      day: day.sundayName,
      eve: resolved.eve,
      saint: devotion?.name ?? null,
      observance: observance(day),
    },
    blocks:
      settings.prayerBook === "1662"
        ? blocks1662(context)
        : [
            ...opening(context),
            ...(office === "mp" ? invitatory(context) : []),
            ...psalms(context),
            ...lessons(context),
            ...creed(context),
            ...reading(context),
            ...prayers(context),
            ...collects(context),
            ...close(context),
          ],
  };
}

/**
 * The 1928 Table of Fasts, named. Ember and Rogation Days are the more
 * particular observance, so they are what the day is called when it is one;
 * Ember Days are fasts too, which the name itself carries.
 */
function observance(day: LiturgicalDay): string | null {
  if (day.isEmberDay) return "Ember Day";
  if (day.isRogationDay) return "Rogation Day";
  return day.isFast ? "Fast" : null;
}

const letUsPray: Block = { kind: "bidding", text: L.LET_US_PRAY };

function salutation({ settings }: Context): Block {
  return { kind: "dialogue", rows: [settings.layReader ? L.LAY_SALUTATION : L.SALUTATION] };
}

/** From the Sentences to the versicles after the Lord's Prayer. */
function opening(context: Context): Block[] {
  const { office, settings, day, parts, rubric } = context;
  const sentences = L.sentencesFor(office, sentenceOccasion(day));
  const sentence = sentences[L.rotateIndex(`${day.date}:${office}`, sentences.length)] ?? sentences[0]!;

  const blocks: Block[] = [
    { kind: "title", text: office === "mp" ? "Daily Morning Prayer" : "Daily Evening Prayer" },
    ...rubric(L.RUBRICS.sentences[office]),
    { kind: "said", text: sentence.text },
    { kind: "source", text: sentence.ref },
  ];
  if (parts.penitence) {
    blocks.push(
      ...rubric(L.RUBRICS.ministerShallSay),
      { kind: "said", text: parts.longExhortation ? L.EXHORTATION : L.SHORT_EXHORTATION },
      ...rubric(L.RUBRICS.confession),
      { kind: "said", text: L.CONFESSION },
      ...rubric(settings.layReader ? L.LAY_COLLECT_RUBRIC : L.RUBRICS.absolution),
      { kind: "said", text: settings.layReader ? L.LAY_COLLECT : L.ABSOLUTION, asSet: true },
    );
  }
  if (parts.passToVersicles) {
    blocks.push(...rubric(L.PASS_TO_VERSICLES_RUBRIC[office]));
  }
  if (parts.openingLordsPrayer) {
    blocks.push(...rubric(L.RUBRICS.lordsPrayer[office]), { kind: "said", text: L.LORDS_PRAYER });
  }
  blocks.push({ kind: "dialogue", rows: L.OPENING_VERSICLES });
  return blocks;
}

/** At Morning Prayer: the Venite, or what is said in its place. */
function invitatory({ day, parts, rubric }: Context): Block[] {
  if (mayOmitVenite(day)) return rubric(L.RUBRICS.veniteOmitted);
  if (day.collectId === "thanksgiving") {
    return [
      ...rubric(L.RUBRICS.thanksgivingCanticle),
      { kind: "canticle", title: "O praise the Lord", lines: L.THANKSGIVING_CANTICLE, gloria: true },
    ];
  }
  if (isEasterDay(day)) {
    return [
      ...rubric(L.RUBRICS.paschaNostrum),
      { kind: "canticle", title: "Christ our Passover", lines: L.PASCHA_NOSTRUM, gloria: true },
    ];
  }
  const antiphon = parts.antiphon ? veniteAntiphon(day) : null;
  return [
    ...(antiphon
      ? [...rubric(antiphon.occasion), { kind: "antiphon", text: antiphon.text } satisfies Block]
      : []),
    ...rubric(L.RUBRICS.venite),
    { kind: "canticle", title: "Venite, exultemus Domino", lines: L.VENITE, gloria: true },
    // And again after the Gloria Patri, so that it begins and ends the psalm.
    ...(antiphon ? [{ kind: "antiphon", text: antiphon.text } satisfies Block] : []),
  ];
}

function psalms({ office, settings, resolved, parts, rubric }: Context): Block[] {
  const blocks: Block[] = [
    {
      kind: "psalms",
      psalms: officePsalms(resolved.psalms, parts),
      translation: settings.translation,
      psalmText: settings.psalmText,
    },
  ];
  if (office === "ep" && parts.gloriaInExcelsis) {
    blocks.push(...rubric(L.RUBRICS.gloriaInExcelsis), {
      kind: "canticle",
      title: "Gloria in excelsis",
      lines: L.GLORIA_IN_EXCELSIS,
      gloria: false,
    });
  }
  return blocks;
}

type CanticleChoice = Exclude<
  keyof OfficeChoices,
  "president" | "compactMpLesson" | "compactEpLesson" | "creed1662"
>;

/** The Canticles that may be said at one place, and the one chosen. */
const CANTICLE_CHOICES: { [N in CanticleChoice]: OfficeChoices[N][] } = {
  mpCanticle: ["te-deum", "benedictus-es", "benedicite"],
  mpGospelCanticle: ["benedictus", "jubilate"],
  epCanticle: ["magnificat", "cantate", "bonum"],
  epGospelCanticle: ["nunc", "deus", "benedic"],
  compactMpCanticle: ["benedictus-es", "jubilate", "benedictus"],
  compactEpCanticle: ["nunc", "magnificat", "bonum"],
};

function canticle(name: CanticleChoice, choices: OfficeChoices): Block[] {
  const { title, lines, gloria } = L.CANTICLES[choices[name]];
  return [
    {
      kind: "choice",
      name,
      value: choices[name],
      options: CANTICLE_CHOICES[name].map((id) => ({ id, label: L.CANTICLES[id].label })),
    },
    { kind: "canticle", title, lines, gloria },
  ];
}

function hymn({ date, office, settings, day, parts, devotion }: Context): Block[] {
  const appointed = parts.hymns ? hymnFor(date, office, day, devotion) : null;
  if (!appointed) return [];
  return [{ kind: "hymn", hymn: appointed, rubric: settings.showRubrics ? L.HYMN_RUBRIC[office] : null }];
}

/** The Lessons, and the Canticles after them. */
function lessons(context: Context): Block[] {
  const { office, settings, choices, resolved, parts, rubric } = context;
  const { translation } = settings;
  const first: Block = {
    kind: "lesson",
    id: "first-lesson",
    heading: "The First Lesson",
    reference: resolved.first,
    translation,
  };
  const second: Block = {
    kind: "lesson",
    id: "second-lesson",
    heading: "The Second Lesson",
    reference: resolved.second,
    translation,
  };
  if (parts.singleLesson) {
    const name = office === "mp" ? "compactMpLesson" : "compactEpLesson";
    const chosen = choices[name];
    return [
      ...(office === "ep" ? rubric(L.OMIT_LESSON_RUBRIC_EP) : []),
      {
        kind: "choice",
        name,
        value: chosen,
        options: [
          { id: "first", label: "First Lesson" },
          { id: "second", label: "Second Lesson" },
        ],
      },
      chosen === "first" ? first : second,
      ...canticle(office === "mp" ? "compactMpCanticle" : "compactEpCanticle", choices),
    ];
  }
  if (office === "ep") {
    return [
      first,
      ...hymn(context),
      ...canticle("epCanticle", choices),
      second,
      ...canticle("epGospelCanticle", choices),
    ];
  }
  return [
    first,
    ...canticle("mpCanticle", choices),
    second,
    ...hymn(context),
    ...canticle("mpGospelCanticle", choices),
  ];
}

function creed({ settings, rubric }: Context): Block[] {
  return [
    ...rubric(L.RUBRICS.creed),
    {
      kind: "choice",
      name: "creed",
      value: settings.creed,
      options: [
        { id: "apostles", label: "Apostles’ Creed" },
        { id: "nicene", label: "Nicene Creed" },
      ],
    },
    {
      kind: "said",
      text: settings.creed === "nicene" ? L.NICENE_CREED : L.APOSTLES_CREED,
      space: "apart",
      paragraphs: true,
    },
  ];
}

/**
 * A Reading from the Fathers, the Reformers or the English divines, if the
 * reader has asked for one: where the Communion office has its sermon, and the
 * 1662 book appointed its Homilies to be read. The shorter office omits it.
 */
function reading({ date, office, settings, parts }: Context): Block[] {
  if (!parts.reading) return [];
  const choice = officeReading(office, date, settings);
  if (!choice) return [];
  return [
    {
      kind: "section",
      id: "reading",
      blocks: [
        { kind: "overline", text: "A Reading" },
        { kind: "reading", id: choice.id, why: choice.why, connection: choice.connection },
      ],
    },
  ];
}

/** The salutation and the suffrages. */
function prayers(context: Context): Block[] {
  const { parts, rubric } = context;
  return [
    ...rubric(L.RUBRICS.prayers),
    salutation(context),
    letUsPray,
    ...rubric(L.RUBRICS.lordsPrayerAgain),
    ...(parts.prayersLordsPrayer ? [{ kind: "said" as const, text: L.LORDS_PRAYER }] : []),
    ...rubric(L.RUBRICS.ministerShallSay),
    { kind: "dialogue", rows: parts.suffrages === "mp" ? L.SUFFRAGES_MP : L.SUFFRAGES_EP },
  ];
}

function collects({ date, office, parts, devotion, rubric }: Context): Block[] {
  const appointed = collectsAt(date, office, parts.devotion ? devotion : null);
  const blocks: Block[] = [
    {
      kind: "section",
      id: "prayers",
      blocks: [
        { kind: "heading", text: "The Collect of the Day" },
        ...(appointed.eve ? rubric(L.RUBRICS.collectOfTheEve) : []),
        { kind: "collects", collects: appointed.collects },
      ],
    },
  ];
  // The saint’s collect, when it is not already said as the Collect of the Day; or, on a
  // shared day whose proper stands first, the common collect for the others.
  const saint = appointed.saint;
  if (saint && saint.section.length) {
    blocks.push({
      kind: "section",
      id: "saint",
      blocks: [
        { kind: "overline", text: "A Saint’s Day" },
        { kind: "heading", text: saint.devotion.name, rank: "saint" },
        ...saint.section.map((text): Block => ({ kind: "said", text, asSet: true })),
      ],
    });
  }
  if (parts.fixedCollects === "all") {
    blocks.push(
      ...(office === "mp"
        ? [prayer("A Collect for Peace", L.COLLECT_PEACE_MP), prayer("A Collect for Grace", L.COLLECT_GRACE)]
        : [
            prayer("A Collect for Peace", L.COLLECT_PEACE_EP),
            prayer("A Collect for Aid against Perils", L.COLLECT_AID),
          ]),
    );
  } else {
    blocks.push(
      office === "mp"
        ? prayer("A Collect for Grace", L.COLLECT_GRACE)
        : prayer("A Collect for Aid against Perils", L.COLLECT_AID),
    );
  }
  return blocks;
}

function anthem({ date, office, rubric }: Context): Block[] {
  const appointed = marianAnthem(date, office);
  if (!appointed) return rubric(MARIAN_ANTHEM_OMITTED);
  return [
    {
      kind: "section",
      id: "marian-anthem",
      blocks: [
        ...rubric(appointed.season),
        { kind: "heading", text: appointed.title },
        { kind: "said", text: appointed.text, asSet: true },
        { kind: "dialogue", rows: [{ min: `V. ${appointed.versicle}`, ans: `R. ${appointed.response}` }] },
        letUsPray,
        { kind: "said", text: appointed.collect, asSet: true },
      ],
    },
  ];
}

/** All that follows the Collects, to the Grace. */
function close(context: Context): Block[] {
  const { office, settings, choices, parts, rubric } = context;
  return [
    ...(parts.marianAnthem ? anthem(context) : []),
    ...(parts.afterCollects ? [afterCollects(office, settings, choices.president, rubric)] : []),
    ...(parts.compact ? rubric(L.END_OFFICE_RUBRIC[office]) : []),
    ...(parts.reflection ? [reflection] : []),
    ...(parts.closingPrayers ? conditionsAndThanksgiving(settings) : []),
    { kind: "said", text: L.GRACE, space: "wide" },
    { kind: "end", text: L.OFFICE_ENDS[office] },
  ];
}

const reflection: Block = {
  kind: "section",
  id: "reflection",
  blocks: [
    { kind: "heading", text: "A Time for Reflection" },
    { kind: "direction", text: L.REFLECTION },
  ],
};
