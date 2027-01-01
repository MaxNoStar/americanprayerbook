import type { Petition } from "../../data/litany";
import type { BracketedPrayer, Suffrage } from "../../data/liturgy";
import type { Hymn } from "./hymns";
import type { ReadingWhy } from "./readings.ts";
import type {
  OfficeId,
  PrayerBookId,
  PsalmRef,
  PsalmTextId,
  Settings,
  Translation,
} from "./types.ts";

/** What the reader chooses as the office goes, where the book offers more than one. Not saved. */
export type OfficeChoices = {
  mpCanticle: "te-deum" | "benedictus-es" | "benedicite";
  mpGospelCanticle: "benedictus" | "jubilate";
  epCanticle: "magnificat" | "cantate" | "bonum";
  epGospelCanticle: "nunc" | "deus" | "benedic";
  president: "ruler" | "governor";
  creed1662: "athanasian" | "apostles";
};

/** The choices before any is made: what the book prints first. */
export const FIRST_CHOICES: OfficeChoices = {
  mpCanticle: "te-deum",
  mpGospelCanticle: "benedictus",
  epCanticle: "magnificat",
  epGospelCanticle: "nunc",
  president: "ruler",
  creed1662: "athanasian",
};

/** Two of the choices in the office are settings, and are kept with them. */
export type SavedChoice = keyof Pick<Settings, "creed" | "afterCollects">;
export type ChoiceName = keyof OfficeChoices | SavedChoice;

/** One checkable prayer or thanksgiving inside an in-office occasional picker. */
export type OccasionalPickerOption = {
  id: string;
  label: string;
  hint?: string;
  includedToday?: true;
};

/** Ephemeral per-office key for checked occasional prayers and thanksgivings. */
export function occasionalSlotKey(
  prayerBook: PrayerBookId,
  dateIso: string,
  office: OfficeId,
): string {
  return `${prayerBook}:${dateIso}:${office}`;
}

/**
 * One piece of the office, in the order it is said. A block says what a piece
 * is, and the view decides how it looks.
 */
export type Block =
  /** The name of the office, at its head. */
  | { kind: "title"; text: string }
  /** Blocks that belong together. With an id, a place in the page. */
  | { kind: "section"; id?: string; blocks: Block[] }
  /** `rank` is for a saint's name, or the name of a service within the office. */
  | { kind: "heading"; text: string; rank?: "saint" | "service" }
  | { kind: "subheading"; text: string }
  /** A line above a heading. */
  | { kind: "overline"; text: string }
  /** A line under a service's heading. */
  | { kind: "subtitle"; text: string }
  /** A direction, with its paragraph mark. `closing` keeps a closing rubric with what precedes it in print. */
  | { kind: "rubric"; text: string; closing?: true }
  /** The note to which a prayer's asterisk points. */
  | { kind: "note"; text: string }
  /** Where a Sentence is found. */
  | { kind: "source"; text: string }
  /**
   * Said in full, with a large first letter. `space` is the room about it, if more than its heading's. `asSet`
   * keeps the text's own line ends, and the space after a first word of one letter. `paragraphs` splits the
   * text on blank lines so later paragraphs clear a floated drop capital.
   */
  | { kind: "said"; text: string; space?: "apart" | "wide"; asSet?: true; paragraphs?: true }
  /** A bidding, such as “Let us pray.” */
  | { kind: "bidding"; text: string }
  | { kind: "antiphon"; text: string }
  /** Versicle and response. */
  | { kind: "dialogue"; rows: readonly Suffrage[] }
  /** The petitions of the Litany. */
  | { kind: "petitions"; rows: readonly Petition[] }
  /** Said line by line, by turns. */
  | { kind: "turns"; lines: readonly string[] }
  /** A psalm printed in a prayer, with the Gloria Patri. */
  | { kind: "verses"; lines: readonly string[] }
  | { kind: "canticle"; title: string; lines: readonly string[]; gloria: boolean }
  /** The Collects of the day, each under its title. */
  | { kind: "collects"; collects: { id: string; title: string; text: string }[] }
  /** A prayer with a bracketed clause; `names` is the reader's own list, or empty. */
  | { kind: "bracketed"; prayer: BracketedPrayer; names: string }
  | { kind: "hymn"; hymn: Hymn; rubric: string | null }
  | { kind: "choice"; name: ChoiceName; value: string; options: { id: string; label: string }[] }
  /** Collapsible in-office checklist for occasional Prayers or Thanksgivings (hidden in print). */
  | {
      kind: "occasional-picker";
      slot: "prayers" | "thanksgivings";
      title: string;
      selected: readonly string[];
      options: readonly OccasionalPickerOption[];
    }
  /** The words of these three are fetched when they are drawn. */
  | { kind: "psalms"; psalms: PsalmRef[]; translation: Translation; psalmText: PsalmTextId }
  | { kind: "lesson"; id: string; heading: string; reference: string; translation: Translation }
  /** The Reading after the Creed: a homily on the day, eve, appointed lesson, or psalm. */
  | { kind: "reading"; id: string; why: ReadingWhy; connection?: string }
  /** The last line. */
  | { kind: "end"; text: string };

/** A rubric, if the reader has them shown. */
export type PrintRubric = (text: string) => Block[];

export function rubricPrinter(show: boolean): PrintRubric {
  return (text) => (show ? [{ kind: "rubric", text }] : []);
}

/** A prayer under its title. */
export function prayer(title: string, text: string): Block {
  return {
    kind: "section",
    blocks: [
      { kind: "heading", text: title },
      { kind: "said", text },
    ],
  };
}
