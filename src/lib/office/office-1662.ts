import { hymnFor } from "../../data/hymnal.ts";
import * as L from "../../data/liturgy.ts";
import * as L1662 from "../../data/liturgy-1662.ts";
import { MARIAN_ANTHEM_OMITTED, marianAnthem } from "../../data/marian.ts";
import type { KalendarDay } from "../../data/sanctorale.ts";
import { afterCollects } from "./after-collects.ts";
import { prayer, type Block, type OfficeChoices, type PrintRubric } from "./blocks.ts";
import type { OfficeParts } from "./compact-office.ts";
import { collectsAt } from "./proper-saint.ts";
import { officeReading } from "./readings.ts";
import { parseLesson } from "./scripture.ts";
import { isEasterDay } from "./seasonal.ts";
import type { LiturgicalDay, OfficeId, ResolvedOffice, Settings } from "./types.ts";

export type Office1662Context = {
  date: Date;
  office: OfficeId;
  settings: Settings;
  choices: OfficeChoices;
  resolved: ResolvedOffice;
  day: LiturgicalDay;
  parts: OfficeParts;
  devotion: KalendarDay | null;
  rubric: PrintRubric;
};

/** 1662 BCP rubric at the head of the Collects, Epistles, and Gospels. */
const COLLECT_OF_THE_EVE_1662 =
  "Note, that the Collect appointed for every Sunday, or for any Holy-day that hath a Vigil or Eve, shall be said at the Evening Service next before.";

/** The nine fixed feasts on which the 1662 BCP appoints the Athanasian Creed at Morning Prayer. */
const ATHANASIAN_FIXED_FEASTS = new Set([
  "christmas",
  "epiphany",
  "matthias",
  "baptist",
  "james",
  "bartholomew",
  "matthew",
  "simon-jude",
  "andrew",
]);

/**
 * Whether the 1662 Book of Common Prayer appoints the Creed of Saint Athanasius
 * (Quicunque Vult) at Morning Prayer on `day`: nine fixed feasts plus Easter Day,
 * Ascension Day, Whitsunday, and Trinity Sunday (thirteen days in all).
 */
export function isAthanasianCreedDay(day: LiturgicalDay): boolean {
  if (day.holyDay && ATHANASIAN_FIXED_FEASTS.has(day.holyDay.id)) return true;
  if (isEasterDay(day)) return true;
  if (day.collectId === "ascension" && day.weekday === 4) return true;
  if (day.collectId === "whitsunday" && day.isSunday) return true;
  if (day.collectId === "trinity" && day.isSunday) return true;
  return false;
}

/**
 * Whether Benedictus (Luke 1:68–79) is omitted at 1662 Morning Prayer:
 * on Saint John Baptist’s Day (when it is read for the Gospel) or whenever
 * the Second Lesson reads Luke 1:68–79.
 */
export function isBenedictusExcluded(day: LiturgicalDay, secondLesson: string): boolean {
  if (day.holyDay?.id === "baptist") return true;
  return parseLesson(secondLesson).some(
    (ref) => ref.book === "luk" && ref.chapter === 1 && ref.from <= 79 && ref.to >= 68,
  );
}

const letUsPray: Block = { kind: "bidding", text: L.LET_US_PRAY };

/** Assemble the full 1662 Book of Common Prayer Morning or Evening Prayer. */
export function blocks1662(context: Office1662Context): Block[] {
  return [
    ...opening1662(context),
    ...(context.office === "mp" ? invitatory1662(context) : []),
    ...psalms1662(context),
    ...lessons1662(context),
    ...creed1662(context),
    ...reading1662(context),
    ...prayers1662(context),
    ...collects1662(context),
    ...close1662(context),
  ];
}

function opening1662({ office, settings, day, rubric }: Office1662Context): Block[] {
  const sentence =
    L1662.SENTENCES_1662[L.rotateIndex(`${day.date}:${office}`, L1662.SENTENCES_1662.length)] ??
    L1662.SENTENCES_1662[0]!;

  return [
    { kind: "title", text: L1662.OFFICE_TITLES_1662[office] },
    ...rubric(L1662.RUBRICS_1662.sentences[office]),
    { kind: "said", text: sentence.text },
    { kind: "source", text: sentence.ref },
    ...rubric(L1662.RUBRICS_1662.exhortation),
    { kind: "said", text: L1662.EXHORTATION_1662 },
    ...rubric(L1662.RUBRICS_1662.confession),
    { kind: "said", text: L1662.CONFESSION_1662 },
    ...rubric(settings.layReader ? L.LAY_COLLECT_RUBRIC : L1662.RUBRICS_1662.absolution),
    { kind: "said", text: settings.layReader ? L.LAY_COLLECT : L1662.ABSOLUTION_1662, asSet: true },
    ...(settings.layReader ? [] : rubric(L1662.RUBRICS_1662.postAbsolutionAmen)),
    ...rubric(L1662.RUBRICS_1662.lordsPrayer[office]),
    { kind: "said", text: L1662.LORDS_PRAYER_1662_DOXOLOGY },
    ...rubric(L1662.RUBRICS_1662.precesKneeling),
    { kind: "dialogue", rows: L1662.PRECES_1662_KNEELING },
    ...rubric(L1662.RUBRICS_1662.precesStanding),
    { kind: "dialogue", rows: L1662.PRECES_1662_STANDING },
  ];
}

function invitatory1662({ date, settings, resolved, day, rubric }: Office1662Context): Block[] {
  if (isEasterDay(day)) {
    return [
      ...rubric(L1662.RUBRICS_1662.easterAnthems),
      { kind: "canticle", title: "Easter Anthems", lines: L1662.EASTER_ANTHEMS_1662, gloria: true },
    ];
  }
  if (
    settings.psalter === "30day" &&
    date.getDate() === 19 &&
    resolved.psalms.some((p) => p.psalm === 95)
  ) {
    return rubric(L1662.RUBRICS_1662.venite19th);
  }
  return [
    ...rubric(L1662.RUBRICS_1662.venite),
    { kind: "canticle", title: "Venite, exultemus Domino", lines: L1662.VENITE_1662, gloria: true },
  ];
}

function psalms1662({ settings, resolved, rubric }: Office1662Context): Block[] {
  return [
    ...rubric(L1662.RUBRICS_1662.psalms),
    {
      kind: "psalms",
      psalms: resolved.psalms,
      translation: settings.translation,
      psalmText: settings.psalmText,
    },
  ];
}

function canticleBlock(c: L1662.Canticle): Block {
  return { kind: "canticle", title: c.title, lines: c.lines, gloria: c.gloria };
}

function canticleChoice1662<Id extends L1662.Canticle1662Id>(
  name: "mpCanticle" | "mpGospelCanticle" | "epCanticle" | "epGospelCanticle",
  value: Id,
  ids: readonly Id[],
): Block[] {
  return [
    {
      kind: "choice",
      name,
      value,
      options: ids.map((id) => ({ id, label: L1662.CANTICLES_1662[id].label })),
    },
    canticleBlock(L1662.CANTICLES_1662[value]),
  ];
}

function hymn1662({ date, office, settings, day, parts, devotion }: Office1662Context): Block[] {
  const appointed = parts.hymns ? hymnFor(date, office, day, devotion) : null;
  if (!appointed) return [];
  return [{ kind: "hymn", hymn: appointed, rubric: settings.showRubrics ? L.HYMN_RUBRIC[office] : null }];
}

function lessons1662(context: Office1662Context): Block[] {
  const { date, office, settings, choices, resolved, day, rubric } = context;
  const first: Block = {
    kind: "lesson",
    id: "first-lesson",
    heading: "The First Lesson",
    reference: resolved.first,
    translation: settings.translation,
  };
  const second: Block = {
    kind: "lesson",
    id: "second-lesson",
    heading: "The Second Lesson",
    reference: resolved.second,
    translation: settings.translation,
  };

  if (office === "ep") {
    const cantateExcluded =
      settings.psalter === "30day" &&
      date.getDate() === 19 &&
      resolved.psalms.some((p) => p.psalm === 98);
    const ep1: Block[] = cantateExcluded
      ? [...rubric(L1662.RUBRICS_1662.cantateExcluded), canticleBlock(L1662.CANTICLES_1662.magnificat)]
      : canticleChoice1662(
          "epCanticle",
          choices.epCanticle === "cantate" ? "cantate" : "magnificat",
          ["magnificat", "cantate"],
        );

    const deusExcluded =
      settings.psalter === "30day" &&
      date.getDate() === 12 &&
      resolved.psalms.some((p) => p.psalm === 67);
    const ep2: Block[] = deusExcluded
      ? [...rubric(L1662.RUBRICS_1662.deusExcluded), canticleBlock(L1662.CANTICLES_1662.nunc)]
      : canticleChoice1662(
          "epGospelCanticle",
          choices.epGospelCanticle === "deus" ? "deus" : "nunc",
          ["nunc", "deus"],
        );

    return [
      ...rubric(L1662.RUBRICS_1662.lessons),
      first,
      ...hymn1662(context),
      ...ep1,
      second,
      ...ep2,
    ];
  }

  const mp1 = canticleChoice1662(
    "mpCanticle",
    choices.mpCanticle === "benedicite" ? "benedicite" : "te-deum",
    ["te-deum", "benedicite"],
  );
  const mp2: Block[] = isBenedictusExcluded(day, resolved.second)
    ? [...rubric(L1662.RUBRICS_1662.benedictusExcluded), canticleBlock(L1662.CANTICLES_1662.jubilate)]
    : canticleChoice1662("mpGospelCanticle", choices.mpGospelCanticle, ["benedictus", "jubilate"]);

  return [
    ...rubric(L1662.RUBRICS_1662.lessons),
    first,
    ...mp1,
    second,
    ...hymn1662(context),
    ...mp2,
  ];
}

function creed1662({ office, choices, day, rubric }: Office1662Context): Block[] {
  if (office === "mp" && isAthanasianCreedDay(day)) {
    const saidCreed: Block =
      choices.creed1662 === "athanasian"
        ? {
            kind: "section",
            blocks: [
              { kind: "heading", text: "The Creed of Saint Athanasius" },
              { kind: "subtitle", text: "Quicunque Vult" },
              { kind: "verses", lines: L1662.ATHANASIAN_CREED },
            ],
          }
        : { kind: "said", text: L1662.APOSTLES_CREED_1662, space: "apart", paragraphs: true };
    return [
      ...rubric(L1662.RUBRICS_1662.athanasianCreed),
      {
        kind: "choice",
        name: "creed1662",
        value: choices.creed1662,
        options: [
          { id: "athanasian", label: "Athanasian Creed" },
          { id: "apostles", label: "Apostles’ Creed" },
        ],
      },
      saidCreed,
    ];
  }
  return [
    ...rubric(office === "mp" ? L1662.RUBRICS_1662.creedMp : L1662.RUBRICS_1662.creedEp),
    { kind: "said", text: L1662.APOSTLES_CREED_1662, space: "apart", paragraphs: true },
  ];
}

function reading1662({ date, office, settings, parts }: Office1662Context): Block[] {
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

function prayers1662({ settings, rubric }: Office1662Context): Block[] {
  return [
    ...rubric(L1662.RUBRICS_1662.salutation),
    { kind: "dialogue", rows: [settings.layReader ? L.LAY_SALUTATION : L.SALUTATION] },
    letUsPray,
    { kind: "turns", lines: L1662.LESSER_LITANY_1662 },
    ...rubric(L1662.RUBRICS_1662.lordsPrayerAfterCreed),
    { kind: "said", text: L1662.LORDS_PRAYER_1662 },
    ...rubric(L1662.RUBRICS_1662.suffrages),
    { kind: "dialogue", rows: L1662.suffrages1662(settings.statePrayers) },
  ];
}

function collects1662({ date, office, parts, devotion, rubric }: Office1662Context): Block[] {
  const appointed = collectsAt(date, office, parts.devotion ? devotion : null, "1662");
  const blocks: Block[] = [
    ...rubric(office === "mp" ? L1662.RUBRICS_1662.collectsMp : L1662.RUBRICS_1662.collectsEp),
    {
      kind: "section",
      id: "prayers",
      blocks: [
        { kind: "heading", text: "The Collect of the Day" },
        ...(appointed.eve ? rubric(COLLECT_OF_THE_EVE_1662) : []),
        { kind: "collects", collects: appointed.collects },
      ],
    },
  ];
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
  blocks.push(
    ...(office === "mp"
      ? [
          prayer("The Second Collect, for Peace", L1662.COLLECT_PEACE_MP_1662),
          prayer("The Third Collect, for Grace", L1662.COLLECT_GRACE_1662),
        ]
      : [
          prayer("The Second Collect at Evening Prayer", L1662.COLLECT_PEACE_EP_1662),
          prayer("The Third Collect, for Aid against all Perils", L1662.COLLECT_AID_1662),
        ]),
    ...rubric(L1662.RUBRICS_1662.anthem),
  );
  return blocks;
}

function anthem1662({ date, office, rubric }: Office1662Context): Block[] {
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

function close1662(context: Office1662Context): Block[] {
  const { office, settings, choices, day, parts, rubric } = context;
  return [
    ...(parts.marianAnthem ? anthem1662(context) : []),
    afterCollects(office, settings, choices.president, rubric, {
      isEmberDay: day.isEmberDay,
      isAshWednesday: day.collectId === "ash-wednesday",
    }),
    prayer("2 Cor. xiii.", L1662.GRACE_1662),
    { kind: "end", text: L1662.OFFICE_ENDS_1662[office] },
  ];
}
