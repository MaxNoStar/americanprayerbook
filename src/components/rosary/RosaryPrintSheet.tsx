import { MYSTERY_SETS, type Mystery, type RosaryStep } from "@/data/rosary";
import type { RosaryKind, RosarySet } from "@/lib/office/types";
import { cn } from "@/lib/utils";

const TRENT_DAYS: Record<RosarySet, string> = {
  joyful: "Monday and Thursday",
  sorrowful: "Tuesday and Friday",
  glorious: "Wednesday, Saturday, and Sunday",
  luminous: "Thursday",
};

function ordinal(n: number): string {
  return ["", "First", "Second", "Third", "Fourth", "Fifth"][n] ?? String(n);
}

export function RosaryPrintSheet({
  kind,
  set,
  steps,
  showRubrics,
  fontClass,
}: {
  kind: RosaryKind;
  set: RosarySet;
  steps: readonly RosaryStep[];
  showRubrics: boolean;
  fontClass: string;
}) {
  return (
    <div
      className={cn("hidden print:block office-prose mx-auto max-w-2xl", fontClass)}
      data-testid="rosary-print-sheet"
    >
      {kind === "anglican" ? (
        <AnglicanPrintSheet steps={steps} showRubrics={showRubrics} />
      ) : (
        <FiveDecadePrintSheet kind={kind} set={set} steps={steps} showRubrics={showRubrics} />
      )}
    </div>
  );
}

function PrintStep({
  step,
  label,
  rubric,
  showRubrics,
}: {
  step: RosaryStep;
  label?: string;
  rubric?: string | null;
  showRubrics: boolean;
}) {
  const paragraphs = step.prayer.split("\n\n");
  const note = rubric !== undefined ? rubric : step.rubric;
  return (
    <div className={cn("my-4", paragraphs.length === 1 && "print-atomic")}>
      <div className="print-keep-next">
        <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">
          {label ?? step.label}
        </p>
        {note && showRubrics ? <p className="rubric mb-1.5">{note}</p> : null}
      </div>
      {paragraphs.map((para, i) => (
        <p key={i} className={cn("mb-2 last:mb-0", paragraphs.length > 1 && "print-prose-flow")}>
          {para}
        </p>
      ))}
      {step.response ? (
        <p className="mt-1.5 italic text-ink-soft print-keep-prev">{step.response}</p>
      ) : null}
    </div>
  );
}

function AnglicanPrintSheet({
  steps,
  showRubrics,
}: {
  steps: readonly RosaryStep[];
  showRubrics: boolean;
}) {
  const byId = new Map<string, RosaryStep>(steps.map((s) => [s.id, s]));
  const cross = byId.get("a-cross");
  const invitatory = byId.get("a-inv");
  const invGlory = byId.get("a-inv-gb");
  const cruciform = byId.get("a-cf1");
  const weekBead = byId.get("a-w1-1");
  const closeLord = byId.get("a-close-of");
  const closeGrace = byId.get("a-grace");
  const closeSign = byId.get("a-sign-close");

  return (
    <>
      <div className="mb-6 border-b border-rule/80 pb-4 text-center print-keep-next">
        <p className="font-ui text-xs tracking-widest uppercase text-rubric mb-1">
          Thirty-three beads
        </p>
        <h2 className="font-display text-2xl text-ink">The Anglican Rosary</h2>
      </div>

      <section className="mb-6">
        <h3 className="font-ui text-xs tracking-widest uppercase text-muted border-b border-rule/60 pb-1 mb-3 print-keep-next">
          The Opening
        </h3>
        {cross ? <PrintStep step={cross} showRubrics={showRubrics} /> : null}
        {invitatory ? <PrintStep step={invitatory} showRubrics={showRubrics} /> : null}
        {invGlory ? <PrintStep step={invGlory} showRubrics={showRubrics} /> : null}
      </section>

      <section className="mb-6 print-atomic">
        <div className="print-keep-next">
          <h3 className="font-ui text-xs tracking-widest uppercase text-muted border-b border-rule/60 pb-1 mb-2">
            The Four Weeks
          </h3>
          <p className="rubric mb-3">Repeat four times around the beads:</p>
        </div>
        {cruciform ? <PrintStep step={cruciform} rubric={null} showRubrics={showRubrics} /> : null}
        {weekBead ? (
          <PrintStep
            step={weekBead}
            label={`${weekBead.label} · Seven times`}
            rubric={null}
            showRubrics={showRubrics}
          />
        ) : null}
      </section>

      <section className="mb-4">
        <h3 className="font-ui text-xs tracking-widest uppercase text-muted border-b border-rule/60 pb-1 mb-3 print-keep-next">
          The Closing
        </h3>
        {closeLord ? <PrintStep step={closeLord} showRubrics={showRubrics} /> : null}
        {closeGrace ? <PrintStep step={closeGrace} showRubrics={showRubrics} /> : null}
        {closeSign ? <PrintStep step={closeSign} showRubrics={showRubrics} /> : null}
      </section>
    </>
  );
}

function FiveDecadePrintSheet({
  kind,
  set,
  steps,
  showRubrics,
}: {
  kind: Exclude<RosaryKind, "anglican">;
  set: RosarySet;
  steps: readonly RosaryStep[];
  showRubrics: boolean;
}) {
  const byId = new Map<string, RosaryStep>(steps.map((s) => [s.id, s]));
  const signOpen = byId.get("sign-open");
  const creed = byId.get("creed");
  const ofOpen = byId.get("of-open");
  const hmFaith = byId.get("hm-faith");
  const gbOpen = byId.get("gb-open");
  const fatima = byId.get("d1-fatima");

  const decades: Array<{ n: number; mystery: Mystery }> = [];
  for (let n = 1; n <= 5; n++) {
    const mystery = byId.get(`d${n}-of`)?.mystery;
    if (mystery) decades.push({ n, mystery });
  }

  let lastDecadeIndex = -1;
  for (let i = 0; i < steps.length; i++) {
    if (steps[i]?.decade === 5) lastDecadeIndex = i;
  }
  const closingSteps = lastDecadeIndex >= 0 ? steps.slice(lastDecadeIndex + 1) : [];

  const title = kind === "trent" ? "The Rosary of Trent" : "The Pre-Trent Rosary";
  const days = kind === "trent" ? TRENT_DAYS[set] : MYSTERY_SETS[set].days;
  const decadeDirection = fatima
    ? "Our Father · Ten Hail Marys · Glory be · Fatima Prayer"
    : "Our Father · Ten Hail Marys · Glory be";

  return (
    <>
      <div className="mb-6 border-b border-rule/80 pb-4 text-center print-keep-next">
        <p className="font-ui text-xs tracking-widest uppercase text-rubric mb-1">Five decades</p>
        <h2 className="font-display text-2xl text-ink">{title}</h2>
        <p className="mt-1 font-display text-base text-ink-soft">
          {MYSTERY_SETS[set].name} · {days}
        </p>
      </div>

      <section className="mb-6">
        <h3 className="font-ui text-xs tracking-widest uppercase text-muted border-b border-rule/60 pb-1 mb-3 print-keep-next">
          The Opening
        </h3>
        {signOpen ? <PrintStep step={signOpen} showRubrics={showRubrics} /> : null}
        {creed ? <PrintStep step={creed} showRubrics={showRubrics} /> : null}
        {ofOpen ? <PrintStep step={ofOpen} showRubrics={showRubrics} /> : null}
        {hmFaith ? (
          <PrintStep
            step={hmFaith}
            label="Three Hail Marys (for Faith, Hope, and Charity)"
            rubric={null}
            showRubrics={showRubrics}
          />
        ) : null}
        {gbOpen ? <PrintStep step={gbOpen} showRubrics={showRubrics} /> : null}
      </section>

      <section className="mb-6">
        <div className="print-keep-next">
          <h3 className="font-ui text-xs tracking-widest uppercase text-muted border-b border-rule/60 pb-1 mb-2">
            The Five Decades
          </h3>
          <p className="rubric mb-3">On each decade: {decadeDirection}.</p>
        </div>
        {decades.map(({ n, mystery }) => (
          <div key={n} className="my-4 border-l-2 border-rule/70 pl-3 print-atomic">
            <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric">
              {ordinal(n)} Mystery
            </p>
            <h4 className="font-display text-lg leading-snug text-ink">{mystery.title}</h4>
            <p className="mt-0.5 font-ui text-xs text-muted">Fruit: {mystery.fruit}</p>
            <p className="mt-1.5 italic text-ink-soft">{mystery.verse}</p>
            <p className="mt-0.5 font-ui text-xs text-muted">{mystery.ref}</p>
            <p className="mt-1.5 font-ui text-xs text-muted">{decadeDirection}</p>
          </div>
        ))}
        {fatima ? <PrintStep step={fatima} showRubrics={showRubrics} /> : null}
      </section>

      {closingSteps.length ? (
        <section className="mb-4">
          <h3 className="font-ui text-xs tracking-widest uppercase text-muted border-b border-rule/60 pb-1 mb-3 print-keep-next">
            The Closing
          </h3>
          {closingSteps.map((step) => (
            <PrintStep key={step.id} step={step} showRubrics={showRubrics} />
          ))}
        </section>
      ) : null}
    </>
  );
}
