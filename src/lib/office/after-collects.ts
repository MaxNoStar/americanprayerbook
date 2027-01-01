import * as Lit from "../../data/litany.ts";
import * as Lit1662 from "../../data/litany-1662.ts";
import * as L from "../../data/liturgy.ts";
import * as L1662 from "../../data/liturgy-1662.ts";
import {
  occasionalCatalog,
  type OccasionalKind,
  type OccasionalPrayer,
} from "../../data/occasional-prayers.ts";
import {
  prayer,
  type Block,
  type OccasionalPickerOption,
  type OfficeChoices,
  type PrintRubric,
} from "./blocks.ts";
import type { OfficeId, Settings, StatePrayersId } from "./types.ts";

type AfterCollectsSettings = Pick<
  Settings,
  "afterCollects" | "intercessions" | "thanksgivings" | "showRubrics"
> &
  Partial<Pick<Settings, "prayerBook" | "statePrayers">>;

export type AfterCollectsOptions = {
  isEmberDay?: boolean;
  isAshWednesday?: boolean;
  occasionalIds?: readonly string[];
};

const bidding: Block = { kind: "bidding", text: L.LET_US_PRAY };
const apart = (text: string): Block => ({ kind: "said", text, space: "apart" });

function closingRubric(rubric: PrintRubric, text: string): Block[] {
  return rubric(text).map((block): Block =>
    block.kind === "rubric" ? { ...block, closing: true } : block,
  );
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

/**
 * A 1928 prayer with its bracketed clause and asterisked note. When the reader
 * has named people or things in Settings, that list is said within the brackets
 * in place of the printed words, and the note, which says when those words may
 * be used, is not printed.
 */
function bracketed(title: string, text: L.BracketedPrayer, list: string[], showRubrics: boolean): Block {
  const names = namesPhrase(list);
  const note: Block[] = !names && showRubrics ? [{ kind: "note", text: text.note }] : [];
  return {
    kind: "section",
    blocks: [{ kind: "heading", text: title }, { kind: "bracketed", prayer: text, names }, ...note],
  };
}

/**
 * Emit the collapsible picker and any checked occasional prayers/thanksgivings
 * for `kind`, in canonical Prayer Book order. Unknown or cross-book IDs are
 * ignored, and 1662 Ember Week prayers are marked `includedToday` (never
 * doubled) on Ember Days.
 */
function occasionalSlot(
  kind: OccasionalKind,
  catalog: readonly OccasionalPrayer[],
  occasionalIds: readonly string[] | undefined,
  rubric: PrintRubric,
  isEmberDay: boolean,
): Block[] {
  const selectedSet = new Set(occasionalIds ?? []);
  const options: OccasionalPickerOption[] = [];
  const checked: OccasionalPrayer[] = [];

  for (const item of catalog) {
    if (item.kind !== kind) continue;
    const includedToday = isEmberDay && item.autoTag === "ember-1662";
    const option: OccasionalPickerOption = { id: item.id, label: item.label };
    if (item.hint !== undefined) option.hint = item.hint;
    if (includedToday) option.includedToday = true;
    options.push(option);
    if (!includedToday && selectedSet.has(item.id)) {
      checked.push(item);
    }
  }

  const picker: Block = {
    kind: "occasional-picker",
    slot: kind,
    title: kind === "prayers" ? "Additional Prayers" : "Additional Thanksgivings",
    selected: checked.map((p) => p.id),
    options,
  };

  if (checked.length === 0) return [picker];

  const section: Block = {
    kind: "section",
    id: kind === "prayers" ? "occasional-prayers" : "occasional-thanksgivings",
    blocks: checked.map(
      (p): Block => ({
        kind: "section",
        blocks: [
          ...(p.rubricBefore ? rubric(p.rubricBefore) : []),
          { kind: "heading", text: p.title },
          { kind: "said", text: p.text },
          ...(p.rubricAfter ? closingRubric(rubric, p.rubricAfter) : []),
        ],
      }),
    ),
  };

  return [picker, section];
}

const chrysostom = prayer("A Prayer of St. Chrysostom", L.CHRYSOSTOM);
const chrysostom1662 = prayer("A Prayer of St. Chrysostom", L1662.CHRYSOSTOM_1662);

function presidentPrayer(office: OfficeId, president: OfficeChoices["president"]): Block {
  const heading: Block = {
    kind: "heading",
    text: "A Prayer for The President of the United States, and all in Civil Authority",
  };
  if (office === "ep") {
    return { kind: "section", blocks: [heading, { kind: "said", text: L.PRAYER_PRESIDENT_EP }] };
  }
  return {
    kind: "section",
    blocks: [
      heading,
      {
        kind: "choice",
        name: "president",
        value: president,
        options: [
          { id: "ruler", label: "High and mighty Ruler" },
          { id: "governor", label: "O Lord our Governor" },
        ],
      },
      { kind: "said", text: president === "ruler" ? L.PRAYER_PRESIDENT : L.PRAYER_PRESIDENT_GOVERNOR },
    ],
  };
}

function litany(rubric: PrintRubric): Block {
  return {
    kind: "section",
    id: "litany",
    blocks: [
      { kind: "heading", text: "The Litany", rank: "service" },
      { kind: "subtitle", text: "or General Supplication" },
      ...rubric(Lit.LITANY_RUBRIC),
      { kind: "petitions", rows: Lit.LITANY_INVOCATIONS },
      { kind: "petitions", rows: [Lit.LITANY_SPARE] },
      { kind: "petitions", rows: Lit.LITANY_DELIVER },
      { kind: "petitions", rows: Lit.LITANY_INTERCESSIONS },
      { kind: "petitions", rows: Lit.LITANY_AGNUS },
      { kind: "petitions", rows: Lit.LITANY_KYRIE },
      ...rubric(Lit.LITANY_LORDS_PRAYER_RUBRIC),
      apart(Lit.LITANY_LORDS_PRAYER),
      ...rubric(Lit.LITANY_OMIT_RUBRIC),
      { kind: "petitions", rows: [Lit.LITANY_DEAL] },
      bidding,
      apart(Lit.LITANY_MERCIFUL_FATHER),
      { kind: "petitions", rows: Lit.LITANY_ARISE },
      bidding,
      apart(Lit.LITANY_HUMBLY),
      ...closingRubric(rubric, Lit.LITANY_END_RUBRIC),
    ],
  };
}

function penitentialOffice(rubric: PrintRubric, afterLitany: boolean): Block {
  return {
    kind: "section",
    id: "penitential",
    blocks: [
      { kind: "heading", text: "A Penitential Office", rank: "service" },
      { kind: "subtitle", text: "for Ash Wednesday" },
      ...rubric(Lit.PENITENTIAL_RUBRIC),
      ...rubric(Lit.PENITENTIAL_PSALM_RUBRIC),
      { kind: "subheading", text: Lit.PENITENTIAL_PSALM_TITLE },
      { kind: "verses", lines: Lit.PENITENTIAL_PSALM },
      ...(afterLitany
        ? rubric(Lit.PENITENTIAL_AFTER_LITANY_RUBRIC)
        : ([{ kind: "turns", lines: Lit.PENITENTIAL_KYRIE }, apart(Lit.LITANY_LORDS_PRAYER)] satisfies Block[])),
      { kind: "petitions", rows: Lit.PENITENTIAL_VERSICLES },
      bidding,
      apart(Lit.PENITENTIAL_SPARE),
      apart(Lit.PENITENTIAL_MIGHTY),
      ...rubric(Lit.PENITENTIAL_TURN_RUBRIC),
      apart(Lit.PENITENTIAL_TURN),
      ...rubric(L.RUBRICS.ministerShallSay),
      apart(Lit.PENITENTIAL_NATURE),
      apart(Lit.PENITENTIAL_BLESSING),
    ],
  };
}

function litany1662(rubric: PrintRubric, statePrayers: StatePrayersId): Block {
  return {
    kind: "section",
    id: "litany",
    blocks: [
      { kind: "heading", text: "The Litany", rank: "service" },
      { kind: "subtitle", text: "or General Supplication" },
      ...rubric(Lit1662.LITANY_1662_RUBRIC),
      { kind: "petitions", rows: Lit1662.LITANY_1662_INVOCATIONS },
      { kind: "petitions", rows: [Lit1662.LITANY_1662_SPARE] },
      { kind: "petitions", rows: Lit1662.LITANY_1662_DELIVER },
      { kind: "petitions", rows: Lit1662.litanyIntercessions1662(statePrayers) },
      { kind: "petitions", rows: Lit1662.LITANY_1662_AGNUS },
      { kind: "petitions", rows: Lit1662.LITANY_1662_KYRIE },
      ...rubric(Lit1662.LITANY_1662_LORDS_PRAYER_RUBRIC),
      apart(Lit1662.LITANY_1662_LORDS_PRAYER),
      { kind: "petitions", rows: [Lit1662.LITANY_1662_DEAL] },
      bidding,
      apart(Lit1662.LITANY_1662_MERCIFUL_FATHER),
      { kind: "petitions", rows: Lit1662.LITANY_1662_ARISE },
      bidding,
      apart(Lit1662.LITANY_1662_HUMBLY),
      ...closingRubric(rubric, Lit1662.LITANY_1662_END_RUBRIC),
    ],
  };
}

function emberPrayers1662(rubric: PrintRubric): Block[] {
  return [
    ...rubric(L1662.RUBRICS_1662.emberWeeks),
    ...L1662.EMBER_PRAYERS_1662.map((p) => prayer(p.title, p.text)),
  ];
}

function prayers1662(
  office: OfficeId,
  settings: AfterCollectsSettings,
  president: OfficeChoices["president"],
  rubric: PrintRubric,
  statePrayers: StatePrayersId,
  isEmberDay: boolean,
  occasionalIds?: readonly string[],
): Block[] {
  const catalog = occasionalCatalog("1662", statePrayers);
  const stateBlocks: Block[] =
    statePrayers === "royal"
      ? [
          prayer("A Prayer for the King’s Majesty", L1662.PRAYER_KING_1662),
          prayer("A Prayer for the Royal Family", L1662.PRAYER_ROYAL_FAMILY_1662),
        ]
      : [presidentPrayer(office, president)];
  return [
    ...stateBlocks,
    prayer("A Prayer for the Clergy and People", L1662.PRAYER_CLERGY_1662),
    ...(isEmberDay ? emberPrayers1662(rubric) : []),
    ...occasionalSlot("prayers", catalog, occasionalIds, rubric, isEmberDay),
    bracketed(
      "A Collect or Prayer for all Conditions of men",
      L1662.PRAYER_ALL_CONDITIONS_1662,
      settings.intercessions,
      settings.showRubrics,
    ),
    bracketed(
      "A General Thanksgiving",
      L1662.GENERAL_THANKSGIVING_1662,
      settings.thanksgivings,
      settings.showRubrics,
    ),
    ...occasionalSlot("thanksgivings", catalog, occasionalIds, rubric, isEmberDay),
    chrysostom1662,
  ];
}

function afterCollects1662(
  office: OfficeId,
  settings: AfterCollectsSettings,
  president: OfficeChoices["president"],
  rubric: PrintRubric,
  opts?: AfterCollectsOptions,
): Block {
  const statePrayers: StatePrayersId = settings.statePrayers ?? "us";
  const isEmberDay = opts?.isEmberDay === true;
  const isAshWednesday = opts?.isAshWednesday === true;

  if (office === "ep") {
    return {
      kind: "section",
      blocks: [
        ...rubric(
          statePrayers === "royal"
            ? L1662.RUBRICS_1662.afterCollectsEp
            : L1662.RUBRICS_1662.afterCollectsEpUs,
        ),
        ...prayers1662(
          office,
          settings,
          president,
          rubric,
          statePrayers,
          isEmberDay,
          opts?.occasionalIds,
        ),
      ],
    };
  }

  // Coerce 1928-only options without mutating stored settings.
  const said: "prayers" | "litany" =
    settings.afterCollects === "litany" || settings.afterCollects === "both" ? "litany" : "prayers";
  const blocks: Block[] = [
    ...rubric(
      statePrayers === "royal"
        ? L1662.RUBRICS_1662.afterCollectsMp
        : L1662.RUBRICS_1662.afterCollectsMpUs,
    ),
    {
      kind: "choice",
      name: "afterCollects",
      value: said,
      options: [
        { id: "prayers", label: "The Prayers" },
        { id: "litany", label: "The Litany" },
      ],
    },
  ];
  if (said === "prayers") {
    blocks.push(
      ...prayers1662(
        office,
        settings,
        president,
        rubric,
        statePrayers,
        isEmberDay,
        opts?.occasionalIds,
      ),
    );
  } else {
    blocks.push(
      litany1662(rubric, statePrayers),
      ...(isEmberDay ? emberPrayers1662(rubric) : []),
      chrysostom1662,
    );
  }
  if (isAshWednesday) {
    blocks.push(...rubric(L1662.RUBRICS_1662.ashWednesdayCommination));
  }
  return { kind: "section", blocks };
}

/** What follows the third Collect: the Prayers, the Litany, the Penitential Office, or both of these. */
export function afterCollects(
  office: OfficeId,
  settings: AfterCollectsSettings,
  president: OfficeChoices["president"],
  rubric: PrintRubric,
  opts?: AfterCollectsOptions,
): Block {
  if ((settings.prayerBook ?? "1928") === "1662") {
    return afterCollects1662(office, settings, president, rubric, opts);
  }
  const said = settings.afterCollects;
  const blocks: Block[] = [
    ...rubric(L.RUBRICS.afterCollects),
    {
      kind: "choice",
      name: "afterCollects",
      value: said,
      options: [
        { id: "prayers", label: "The Prayers" },
        { id: "litany", label: "The Litany" },
        { id: "penitential", label: "Penitential Office" },
        { id: "both", label: "Litany & Penitential" },
      ],
    },
  ];
  if (said === "prayers") {
    const catalog = occasionalCatalog("1928");
    blocks.push(
      presidentPrayer(office, president),
      prayer("A Prayer for the Clergy and People", L.PRAYER_CLERGY),
      ...occasionalSlot("prayers", catalog, opts?.occasionalIds, rubric, false),
      bracketed(
        "A Prayer for all Conditions of Men",
        L.PRAYER_ALL_CONDITIONS,
        settings.intercessions,
        settings.showRubrics,
      ),
      bracketed(
        "A General Thanksgiving",
        L.GENERAL_THANKSGIVING,
        settings.thanksgivings,
        settings.showRubrics,
      ),
      ...occasionalSlot("thanksgivings", catalog, opts?.occasionalIds, rubric, false),
      chrysostom,
    );
  }
  if (said === "litany" || said === "both") blocks.push(litany(rubric));
  if (said === "penitential" || said === "both") blocks.push(penitentialOffice(rubric, said === "both"));
  if (said === "litany") blocks.push(chrysostom);
  return { kind: "section", blocks };
}
