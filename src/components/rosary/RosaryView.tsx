import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingsPanel } from "@/components/office/SettingsPanel";
import {
  activeLandmarkId,
  anglicanSteps,
  decadeLandmarks,
  fiveDecadeSteps,
  pachomiusLandmarks,
  pachomiusSteps,
  trentSteps,
  type RosaryLandmark,
  type RosaryStep,
} from "@/data/rosary";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import type { RosaryKind, RosarySet } from "@/lib/office/types";
import { cn } from "@/lib/utils";

export function RosaryView({
  kind,
  set,
  onKindChange,
  onSetChange,
}: {
  kind: RosaryKind;
  set: RosarySet;
  onKindChange: (kind: RosaryKind) => void;
  onSetChange: (set: RosarySet) => void;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [step, setStep] = useState(0);



  const steps = useMemo(() => {
    if (kind === "anglican") return anglicanSteps();
    if (kind === "pachomius") return pachomiusSteps();
    if (kind === "trent") return trentSteps(set);
    return fiveDecadeSteps(set);
  }, [kind, set]);
  const landmarks = useMemo(
    () => (kind === "anglican" ? [] : kind === "pachomius" ? pachomiusLandmarks(steps) : decadeLandmarks(steps)),
    [kind, steps],
  );

  useEffect(() => {
    setStep(0);
    setJumpOpen(false);
  }, [kind, set]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
      // A dialog owns the keyboard while it is open.
      if (settingsOpen || jumpOpen) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setStep((s) => Math.min(steps.length - 1, s + 1));
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setStep((s) => Math.max(0, s - 1));
      }
      if (e.key === "Home") {
        e.preventDefault();
        setStep(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [steps.length, settingsOpen, jumpOpen]);

  const current = steps[step] ?? steps[0]!;
  const atEnd = step >= steps.length - 1;
  const atStart = step === 0;
  const fs = useFontSizeClass();
  const showRubrics = useOfficeStore((s) => s.showRubrics);
  const activeMark = landmarks.length ? activeLandmarkId(step, landmarks) : "";

  function jumpTo(index: number) {
    setStep(index);
    setJumpOpen(false);
  }

  return (
    <div className="rosary-page text-ink">
      <header className="shrink-0 z-30 border-b border-rule/80 bg-paper">
        <div className="mx-auto max-w-3xl px-4 py-3 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-ui text-xs tracking-widest uppercase text-rubric">
              {kind === "anglican" ? "Thirty-three beads" : kind === "pachomius" ? "The angelic rule" : "Five decades"}
            </p>
            <h1 className="font-display text-xl text-ink leading-tight">
              {kind === "anglican"
                ? "The Anglican Rosary"
                : kind === "trent"
                  ? "The Rosary of Trent"
                  : kind === "pachomius"
                    ? "The Rule of St. Pachomius"
                    : "The Pre-Trent Rosary"}
            </h1>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setStep(0);
              setJumpOpen(false);
            }}
            disabled={atStart}
            aria-label="Start the rosary from the beginning"
            title="Start over"
          >
            <RotateCcw className="size-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setSettingsOpen(true)} aria-label="Settings">
            <Settings2 className="size-5" />
          </Button>
        </div>
        <div className="mx-auto max-w-3xl px-4 pb-3">
          <KindToggle value={kind} onChange={onKindChange} />
          {kind !== "anglican" ? (
            <>
              {kind === "pachomius" ? null : (
                <SetToggle
                  value={set}
                  sets={["joyful", "sorrowful", "glorious", "luminous"]}
                  onChange={onSetChange}
                />
              )}
              <JumpMenu
                open={jumpOpen}
                onToggle={() => setJumpOpen((v) => !v)}
                landmarks={landmarks}
                activeId={activeMark}
                onJump={jumpTo}
              />
            </>
          ) : null}
        </div>
      </header>

      <main className={cn("flex-1 min-h-0 overflow-y-auto office-prose mx-auto w-full max-w-2xl px-5 py-6", fs)}>
        {atStart ? (
          <p className="mb-8 font-ui text-xs text-muted leading-snug text-center">
            {kind === "anglican"
              ? "The Cross, an invitatory bead, four cruciforms, and four weeks of seven: the Jesus Prayer and the Trisagion."
              : kind === "trent"
                ? "The Hail Mary is the full form fixed by the time of Trent. The Glorious mysteries close with the Assumption and the Coronation, and the Luminous mysteries may also be said. The Fatima prayer follows each Glory be. Hail, holy Queen follows the decades."
                : kind === "pachomius"
                  ? "The rule an angel gave to Saint Pachomius: the Trisagion, the Lord’s Prayer, the fiftieth Psalm, the Creed, and one hundred times the Jesus Prayer."
                  : "The Pre-Trent rosary. The Hail Mary ends at the Holy Name. The last Glorious mysteries are the Communion of Saints and the coming of the new heaven and the new earth."}
          </p>
        ) : null}
        {current.mystery ? (
          <div className="mb-6 text-center">
            <p className="font-ui text-xs tracking-widest uppercase text-rubric mb-1">
              {current.decade ? `${ordinal(current.decade)} Mystery` : ""}
            </p>
            <h2 className="font-display text-2xl text-balance">{current.mystery.title}</h2>
            <p className="mt-1 font-ui text-xs tracking-wide text-muted">Fruit: {current.mystery.fruit}</p>
            <p className="mt-3 text-ink-soft italic">{current.mystery.verse}</p>
            <p className="mt-1 font-ui text-xs text-muted">{current.mystery.ref}</p>
          </div>
        ) : null}

        {kind === "anglican" ? (
          <AnglicanBeads steps={steps} index={step} />
        ) : kind === "pachomius" ? (
          <PachomiusBeads step={current} />
        ) : (
          <DecadeBeads step={current} />
        )}

        <section className="mt-8" aria-live="polite">
          <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-2 text-center">
            {current.label}
          </p>
          {current.rubric && showRubrics ? <p className="rubric mb-4 text-center">{current.rubric}</p> : null}
          <p className={cn("whitespace-pre-wrap", current.prayer.length > 200 ? "text-left" : "text-center")}>{current.prayer}</p>
          {current.response ? (
            <p className="mt-3 italic text-ink-soft text-center">{current.response}</p>
          ) : null}
        </section>
      </main>

      <div className="rosary-dock">
        <div className="mx-auto max-w-2xl px-4 h-full flex items-center gap-2">
          <Button
            variant="ghost"
            className="min-h-11 px-4"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={atStart}
            aria-label="Previous bead"
          >
            <ChevronLeft className="size-5" />
            Prev
          </Button>
          <p className="flex-1 text-center font-ui text-sm text-muted tabular-nums">
            {step + 1} of {steps.length}
          </p>
          {atEnd ? (
            <Button className="min-h-11 px-4" onClick={() => setStep(0)}>
              Begin again
            </Button>
          ) : (
            <Button
              className="min-h-11 px-4"
              onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
              aria-label="Next bead"
            >
              Next
              <ChevronRight className="size-5" />
            </Button>
          )}
        </div>
      </div>

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

function KindToggle({
  value,
  onChange,
}: {
  value: RosaryKind;
  onChange: (v: RosaryKind) => void;
}) {
  return (
    <div className="flex rounded-[var(--radius-md)] bg-paper-deep p-1 gap-1">
      {(
        [
          ["anglican", "Anglican"],
          ["five-decade", "Pre-Trent"],
          ["trent", "Trent"],
          ["pachomius", "Pachomius"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={cn(
            "flex-1 min-h-11 px-1 text-[0.7rem] sm:text-sm leading-tight rounded-[var(--radius-sm)] font-ui",
            value === id ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function SetToggle({
  value,
  sets,
  onChange,
}: {
  value: RosarySet;
  sets: RosarySet[];
  onChange: (v: RosarySet) => void;
}) {
  return (
    <div className={cn("grid gap-1 mt-2", sets.length === 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4")}>
      {sets.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={cn(
            "flex-1 min-h-11 px-2 text-xs rounded-[var(--radius-sm)] font-ui capitalize",
            value === id ? "bg-ink text-paper" : "bg-paper-deep text-muted",
          )}
        >
          {id}
        </button>
      ))}
    </div>
  );
}

function JumpMenu({
  open,
  onToggle,
  landmarks,
  activeId,
  onJump,
}: {
  open: boolean;
  onToggle: () => void;
  landmarks: RosaryLandmark[];
  activeId: string;
  onJump: (index: number) => void;
}) {
  const current = landmarks.find((m) => m.id === activeId);
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="rosary-jump"
        aria-label={current ? `Go to, currently ${current.roman ? `${current.roman}. ${current.label}` : current.label}` : "Go to a part of the rosary"}
        className="w-full min-h-11 px-3 rounded-[var(--radius-sm)] font-ui text-sm text-left bg-paper-deep text-ink flex items-center gap-2"
      >
        <span className="text-muted">Go to</span>
        <span className="flex-1 truncate">
          {current?.roman ? `${current.roman}. ${current.label}` : current?.label ?? "…"}
        </span>
        <ChevronDown className={cn("size-4 text-muted shrink-0 transition-transform duration-150", open ? "rotate-180" : "")} />
      </button>
      {open ? (
        <ul id="rosary-jump" className="mt-1 rounded-[var(--radius-md)] bg-paper-deep p-1">
          {landmarks.map((m) => {
            const active = m.id === activeId;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => onJump(m.index)}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "w-full min-h-11 px-3 rounded-[var(--radius-sm)] font-ui text-sm text-left",
                    active ? "bg-ink text-paper" : "text-ink-soft",
                  )}
                >
                  {m.roman ? `${m.roman}. ${m.label}` : m.label}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function CrossMark({ active }: { active: boolean }) {
  return (
    <span className="relative block size-4" aria-hidden>
      <span
        className={cn(
          "absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 rounded-full",
          active ? "bg-rubric" : "bg-rule",
        )}
      />
      <span
        className={cn(
          "absolute top-1 left-0 h-0.5 w-full rounded-full",
          active ? "bg-rubric" : "bg-rule",
        )}
      />
    </span>
  );
}

function DecadeBeads({ step }: { step: RosaryStep }) {
  const decade = step.decade ?? 0;
  const introHails = !step.decade && !!step.hailIndex;

  return (
    <div className="flex flex-col items-center gap-4 my-5" aria-hidden>
      <CrossMark active={step.bead === "cross"} />
      <div className="flex items-center gap-3">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={cn(
              "size-3 rounded-full transition-colors duration-150",
              decade === n ? "bg-rubric scale-125" : decade > n ? "bg-ink" : "bg-rule",
            )}
          />
        ))}
      </div>
      {step.hailIndex ? (
        <div className="flex justify-center gap-1.5">
          {Array.from({ length: introHails ? 3 : 10 }, (_, i) => (
            <span
              key={i}
              className={cn(
                "size-2.5 rounded-full transition-transform duration-150",
                i + 1 === step.hailIndex
                  ? "bg-rubric scale-125"
                  : i + 1 < (step.hailIndex ?? 0)
                    ? "bg-ink"
                    : "bg-rule",
              )}
            />
          ))}
        </div>
      ) : (
        <span
          className={cn(
            "size-3 rounded-full",
            step.bead === "large" ? "bg-rubric" : "bg-rule",
          )}
        />
      )}
    </div>
  );
}

function PachomiusBeads({ step }: { step: RosaryStep }) {
  const n = step.id.startsWith("p-jesus-") ? (step.hailIndex ?? 0) : 0;
  if (!n) {
    return <p className="my-5 text-center font-ui text-xs tracking-wide text-muted">{step.label}</p>;
  }
  const group = Math.ceil(n / 10);
  const within = ((n - 1) % 10) + 1;
  return (
    <div className="flex flex-col items-center gap-3 my-5" aria-hidden>
      <div className="flex items-center gap-2">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "size-2.5 rounded-full",
              group === i + 1 ? "bg-rubric scale-125" : group > i + 1 ? "bg-ink" : "bg-rule",
            )}
          />
        ))}
      </div>
      <div className="flex justify-center gap-1.5">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "size-2 rounded-full",
              within === i + 1 ? "bg-rubric scale-125" : within > i + 1 ? "bg-ink" : "bg-rule",
            )}
          />
        ))}
      </div>
      <p className="font-ui text-xs text-muted tabular-nums">{n} of 100</p>
    </div>
  );
}

function AnglicanBeads({ steps, index }: { steps: RosaryStep[]; index: number }) {
  const current = steps[index];
  const week = current?.decade ?? 0;
  const bead = current?.hailIndex ?? 0;
  const isCruciform = current?.bead === "cruciform";
  const onCross = current?.bead === "cross";
  return (
    <div className="flex flex-col items-center my-4" aria-hidden>
      <CrossMark active={!!onCross} />
      <div className="flex gap-6 items-start mt-4">
        {[1, 2, 3, 4].map((w) => (
          <div key={w} className="flex flex-col items-center gap-1.5">
            <span
              className={cn(
                "size-3.5 rotate-45 rounded-sm",
                isCruciform && week === w ? "bg-rubric" : week === w ? "bg-ink" : "bg-rule",
              )}
            />
            <div className="flex flex-col gap-1">
              {Array.from({ length: 7 }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "size-1.5 rounded-full",
                    week === w && bead === i + 1 ? "bg-rubric" : week === w && bead > i + 1 ? "bg-ink" : "bg-rule",
                  )}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 font-ui text-xs text-muted">
        {current?.bead === "cross"
          ? "The Cross"
          : current?.bead === "invitatory"
            ? "Invitatory"
            : isCruciform
              ? `Cruciform ${week}`
              : `Week ${week}`}
      </p>
    </div>
  );
}

function ordinal(n: number): string {
  return ["", "First", "Second", "Third", "Fourth", "Fifth"][n] ?? String(n);
}
