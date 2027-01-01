import { OccasionalPicker } from "./OccasionalPicker";
import { OfficeReading } from "./OfficeReading";
import { PsalmSection } from "./PsalmSection";
import { Rubric } from "./Rubric";
import { ScriptureLesson } from "./ScriptureLesson";
import { HymnText } from "@/components/hymnal/HymnText";
import { Segmented } from "@/components/ui/segmented";
import { GLORIA_PATRI } from "@/data/liturgy";
import type { Block, ChoiceName } from "@/lib/office/blocks";
import type { PreloadedOfficeContent } from "@/lib/office/print-preload";
import { cn } from "@/lib/utils";

export type Choose = (name: ChoiceName, value: string) => void;

const HEADING = {
  plain: "mb-3 text-center font-display text-lg print-keep-next",
  saint: "mb-4 text-center font-display text-xl print-keep-next",
  service:
    "mb-2 text-center font-display text-lg tracking-wide print-keep-next litany-service-heading",
} as const;

const SPACE = { apart: "my-4", wide: "my-8" } as const;

/** How a choice looks: in one row, unless its names are too long for that. */
const CHOICE_LOOK: { [N in ChoiceName]?: "pill-loose" } = {
  president: "pill-loose",
};

/** Major structural shifts that receive a quiet centered hairline. */
const DIVIDED_SECTIONS = new Set(["reading", "saint", "marian-anthem"]);

/**
 * What a block is known by from one drawing to the next. The places in the page
 * and the choices keep theirs when blocks before them come or go, so a lesson is
 * not fetched again and a button keeps the focus.
 */
function blockKey(block: Block, index: number): string | number {
  switch (block.kind) {
    case "psalms":
    case "reading":
      return block.kind;
    case "lesson":
      return block.id;
    case "section":
      return block.id ?? index;
    case "choice":
      return block.name;
    case "occasional-picker":
      return `occasional-picker:${block.slot}`;
    default:
      return index;
  }
}

/** The office, drawn. */
export function OfficeBlocks({
  blocks,
  onChoose,
  onToggleOccasional,
  onClearOccasional,
  preloaded,
  printMode = false,
}: {
  blocks: readonly Block[];
  onChoose: Choose;
  onToggleOccasional?: (id: string) => void;
  onClearOccasional?: (ids: readonly string[]) => void;
  preloaded?: PreloadedOfficeContent;
  printMode?: boolean;
}) {
  return blocks.map((block, i) => (
    <OfficeBlock
      key={blockKey(block, i)}
      block={block}
      onChoose={onChoose}
      onToggleOccasional={onToggleOccasional}
      onClearOccasional={onClearOccasional}
      preloaded={preloaded}
      printMode={printMode}
    />
  ));
}

function OfficeBlock({
  block,
  onChoose,
  onToggleOccasional,
  onClearOccasional,
  preloaded,
  printMode,
}: {
  block: Block;
  onChoose: Choose;
  onToggleOccasional?: (id: string) => void;
  onClearOccasional?: (ids: readonly string[]) => void;
  preloaded?: PreloadedOfficeContent;
  printMode: boolean;
}) {
  switch (block.kind) {
    case "title":
      return (
        <p className="mb-6 text-center font-ui text-xs uppercase tracking-[0.16em] text-muted print-keep-next">
          {block.text}
        </p>
      );
    case "section":
      return (
        <section className="my-8 md:my-10 print:my-8" id={printMode ? undefined : block.id}>
          {!printMode && block.id && DIVIDED_SECTIONS.has(block.id) ? (
            <div className="mx-auto mb-6 h-px w-10 bg-rule/55 print:hidden" aria-hidden="true" />
          ) : null}
          <OfficeBlocks
            blocks={block.blocks}
            onChoose={onChoose}
            onToggleOccasional={onToggleOccasional}
            onClearOccasional={onClearOccasional}
            preloaded={preloaded}
            printMode={printMode}
          />
        </section>
      );
    case "heading":
      return <h3 className={HEADING[block.rank ?? "plain"]}>{block.text}</h3>;
    case "subheading":
      return (
        <h4 className="mb-3 mt-6 text-center font-display text-base print-keep-next">
          {block.text}
        </h4>
      );
    case "overline":
      return <p className="rubric mb-2 text-center print-keep-next">{block.text}</p>;
    case "subtitle":
      return (
        <p className="mb-4 text-center font-display text-sm tracking-wide text-ink-soft print-keep-next litany-subtitle">
          {block.text}
        </p>
      );
    case "rubric":
      return <Rubric closing={block.closing}>{block.text}</Rubric>;
    case "note":
      return <p className="rubric mt-3 print-keep-prev">*{block.text}</p>;
    case "source":
      return <p className="mt-1 text-sm italic text-ink-soft print-keep-prev">{block.text}</p>;
    case "said":
      if (block.paragraphs) {
        return (
          <div className={cn(block.space && SPACE[block.space], "space-y-3")}>
            {block.text.split("\n\n").map((paragraph, i) => (
              <p
                key={i}
                className={i === 0 ? "drop flow-root print-prose-flow" : "print-prose-flow"}
              >
                {paragraph}
              </p>
            ))}
          </div>
        );
      }
      return (
        <p
          className={cn(
            "drop",
            block.asSet && "whitespace-pre-wrap",
            block.space && SPACE[block.space],
            block.text.length <= 450 ? "print-atomic" : "print-prose-flow",
          )}
        >
          {block.text}
        </p>
      );
    case "bidding":
      return <p className="my-3 print-keep-next">{block.text}</p>;
    case "antiphon":
      return <p className="text-center italic print-atomic">{block.text}</p>;
    case "dialogue":
      return (
        <div className={cn("my-4 space-y-3", block.rows.length <= 3 && "print-atomic")}>
          {block.rows.map((row, i) => (
            <div key={i} className="print-atomic">
              <p>{row.min}</p>
              <p className="mt-1 italic text-ink-soft">{row.ans}</p>
            </div>
          ))}
        </div>
      );
    case "petitions":
      return <Petitions rows={block.rows} />;
    case "turns":
      return (
        <div className="my-6 space-y-2 print-atomic">
          {block.lines.map((line, i) => (
            <p key={i} className={i % 2 ? "italic text-ink-soft" : undefined}>
              {line}
            </p>
          ))}
        </div>
      );
    case "verses":
      return (
        <>
          <div className="my-4 space-y-1.5">
            <Lines lines={block.lines} />
          </div>
          <GloriaPatri />
        </>
      );
    case "canticle":
      return (
        <section className="my-8 md:my-10 print:my-8">
          <h3 className={HEADING.plain}>{block.title}</h3>
          <div className="space-y-2">
            <Lines lines={block.lines} />
          </div>
          {block.gloria ? <GloriaPatri /> : null}
        </section>
      );
    case "collects":
      return block.collects.map((collect, i) => (
        <div key={collect.id} className={cn(i ? "mt-6" : undefined, "print-atomic")}>
          <p className="mb-4 text-center font-ui text-sm text-muted print-keep-next">
            {collect.title}
          </p>
          <p className="drop whitespace-pre-wrap">{collect.text}</p>
        </div>
      ));
    case "bracketed":
      return <Bracketed prayer={block.prayer} names={block.names} />;
    case "hymn":
      return <HymnText hymn={block.hymn} rubric={block.rubric} omitId={printMode} />;
    case "choice":
      return printMode ? null : <Choice block={block} onChoose={onChoose} />;
    case "occasional-picker":
      return printMode ? null : (
        <OccasionalPicker
          slot={block.slot}
          title={block.title}
          selected={block.selected}
          options={block.options}
          onToggle={onToggleOccasional}
          onClear={onClearOccasional}
        />
      );
    case "psalms":
      return (
        <PsalmSection
          psalms={block.psalms}
          translation={block.translation}
          psalmText={block.psalmText}
          preloaded={preloaded}
          printMode={printMode}
        />
      );
    case "lesson":
      return (
        <ScriptureLesson
          id={block.id}
          heading={block.heading}
          reference={block.reference}
          translation={block.translation}
          preloaded={preloaded}
          printMode={printMode}
        />
      );
    case "reading":
      return (
        <OfficeReading
          id={block.id}
          why={block.why}
          connection={block.connection}
          preloaded={preloaded}
          printMode={printMode}
        />
      );
    case "end":
      return (
        <>
          {printMode ? null : (
            <div
              className="mx-auto mb-5 mt-10 h-px w-10 bg-rule/55 print:hidden"
              aria-hidden="true"
            />
          )}
          <p
            className={cn(
              "rubric text-center print:mt-10 print-keep-prev",
              printMode ? "mt-10" : "mt-0",
            )}
          >
            {block.text}
          </p>
        </>
      );
  }
}

type BlockOf<K extends Block["kind"]> = Extract<Block, { kind: K }>;

function GloriaPatri() {
  return <p className="mt-4 italic text-ink-soft print-keep-prev">{GLORIA_PATRI}</p>;
}

function Lines({ lines }: { lines: readonly string[] }) {
  return lines.map((line, i) => (
    <p key={i} className="whitespace-pre-wrap print-atomic">
      {line}
    </p>
  ));
}

function Petitions({ rows }: Pick<BlockOf<"petitions">, "rows">) {
  const petitions = rows.map((row, i) => (
    <div key={i} className="my-3 print-atomic litany-petition">
      <p>{row.v}</p>
      {row.r ? <p className="mt-1 italic text-ink-soft litany-response">{row.r}</p> : null}
    </div>
  ));
  return rows.length > 1 ? <div className="my-4 litany-group">{petitions}</div> : petitions;
}

function Bracketed({ prayer, names }: Pick<BlockOf<"bracketed">, "prayer" | "names">) {
  return (
    <p className="drop print-prose-flow">
      {prayer.before}{" "}
      {names ? (
        <>
          [{prayer.lead} <em>{names}</em>
          {prayer.clause.slice(-1)}]
        </>
      ) : (
        `[*${prayer.clause}]`
      )}{" "}
      {prayer.after}
    </p>
  );
}

function Choice({ block, onChoose }: { block: BlockOf<"choice">; onChoose: Choose }) {
  if (block.name === "afterCollects") {
    // Two-by-two pairs on mobile, settling into a single centered pill strip on desktop.
    return (
      <div className="my-4 md:my-5 md:flex md:justify-center print:hidden">
        <div
          role="group"
          aria-label="After the Collects"
          className="grid grid-cols-2 gap-1 rounded-[var(--radius-md)] border border-rule/45 bg-paper-deep/60 p-1 md:inline-flex md:flex-wrap md:justify-center md:rounded-full md:backdrop-blur-sm"
        >
          {block.options.map((o) => {
            const active = block.value === o.id;
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChoose(block.name, o.id)}
                className={cn(
                  "min-h-11 rounded-[var(--radius-sm)] px-2 font-ui text-sm leading-tight transition-[background-color,color,box-shadow] duration-150 md:whitespace-nowrap md:rounded-full md:px-2.5 lg:px-3.5",
                  active
                    ? "bg-paper font-medium text-ink shadow-[var(--shadow-border)]"
                    : "text-muted hover:text-ink",
                )}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  const look = CHOICE_LOOK[block.name] ?? "pill";
  return (
    <div
      className={cn(
        "my-4 md:my-5 md:flex md:justify-center print:hidden",
        look === "pill-loose" && "flex justify-center",
      )}
    >
      <Segmented
        look={look}
        value={block.value}
        options={block.options}
        onChange={(value) => onChoose(block.name, value)}
      />
    </div>
  );
}
