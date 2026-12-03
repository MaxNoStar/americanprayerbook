import * as Lit from "../../data/litany.ts";
import * as L from "../../data/liturgy.ts";
import { prayer, type Block, type OfficeChoices, type PrintRubric } from "./blocks.ts";
import { namesPhrase } from "./compact-office.ts";
import type { OfficeId, Settings } from "./types";

type AfterCollectsSettings = Pick<Settings, "afterCollects" | "intercessions" | "thanksgivings" | "showRubrics">;

const bidding: Block = { kind: "bidding", text: L.LET_US_PRAY };
const apart = (text: string): Block => ({ kind: "said", text, space: "apart" });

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

/** The Prayer for all Conditions of Men and the General Thanksgiving. */
export function conditionsAndThanksgiving(
  settings: Pick<Settings, "intercessions" | "thanksgivings" | "showRubrics">,
): Block[] {
  const { intercessions, thanksgivings, showRubrics } = settings;
  return [
    bracketed("A Prayer for all Conditions of Men", L.PRAYER_ALL_CONDITIONS, intercessions, showRubrics),
    bracketed("A General Thanksgiving", L.GENERAL_THANKSGIVING, thanksgivings, showRubrics),
  ];
}

const chrysostom = prayer("A Prayer of St. Chrysostom", L.CHRYSOSTOM);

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
      ...rubric(Lit.LITANY_END_RUBRIC),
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

/** What follows the third Collect: the Prayers, the Litany, the Penitential Office, or both of these. */
export function afterCollects(
  office: OfficeId,
  settings: AfterCollectsSettings,
  president: OfficeChoices["president"],
  rubric: PrintRubric,
): Block {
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
    blocks.push(
      presidentPrayer(office, president),
      prayer("A Prayer for the Clergy and People", L.PRAYER_CLERGY),
      ...conditionsAndThanksgiving(settings),
      chrysostom,
    );
  }
  if (said === "litany" || said === "both") blocks.push(litany(rubric));
  if (said === "penitential" || said === "both") blocks.push(penitentialOffice(rubric, said === "both"));
  if (said === "litany") blocks.push(chrysostom);
  return { kind: "section", blocks };
}
