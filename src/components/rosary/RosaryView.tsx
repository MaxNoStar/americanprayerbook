import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { SettingsButton } from "@/components/settings/SettingsButton";
import {
  activeLandmarkId,
  anglicanSteps,
  decadeLandmarks,
  fiveDecadeSteps,
  trentSteps,
  type RosaryLandmark,
  type RosaryStep,
} from "@/data/rosary";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import type { RosaryKind, RosarySet } from "@/lib/office/types";
import { overlayOpen } from "@/lib/ui-store";
import { cn } from "@/lib/utils";

const RosaryCanvas = lazy(() => import("./RosaryCanvas"));

const KINDS: SegmentedOption<RosaryKind>[] = [
  { id: "anglican", label: "Anglican" },
  { id: "five-decade", label: "Pre-Trent" },
  { id: "trent", label: "Trent" },
];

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
  const [jumpOpen, setJumpOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);

  const steps = useMemo(() => {
    if (kind === "anglican") return anglicanSteps();
    if (kind === "trent") return trentSteps(set);
    return fiveDecadeSteps(set);
  }, [kind, set]);
  const landmarks = useMemo(
    () => (kind === "anglican" ? [] : decadeLandmarks(steps)),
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
      if (jumpOpen || overlayOpen()) return;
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
  }, [steps.length, jumpOpen]);

  const current = steps[step] ?? steps[0]!;
  const atEnd = step >= steps.length - 1;
  const atStart = step === 0;
  const fs = useFontSizeClass();
  const showRubrics = useOfficeStore((s) => s.showRubrics);
  const rosaryView = useOfficeStore((s) => s.rosaryView);
  const rosaryColor = useOfficeStore((s) => s.rosaryColor);
  const rosaryFinish = useOfficeStore((s) => s.rosaryFinish);
  const rosaryMetal = useOfficeStore((s) => s.rosaryMetal);
  const activeMark = landmarks.length ? activeLandmarkId(step, landmarks) : "";
  const show3d = rosaryView === "beads" && !webglFailed;

  const jumpTo = useCallback((index: number) => {
    setStep(index);
    setJumpOpen(false);
  }, []);

  const handleFallback = useCallback(() => {
    setWebglFailed(true);
  }, []);

  return (
    <div className="rosary-page text-ink">
      <PageHeader
        kicker={kind === "anglican" ? "Thirty-three beads" : "Five decades"}
        title={
          kind === "anglican"
            ? "The Anglican Rosary"
            : kind === "trent"
              ? "The Rosary of Trent"
              : "The Pre-Trent Rosary"
        }
        sticky={false}
        actions={
          <>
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
            <SettingsButton />
          </>
        }
      >
        <div className="mx-auto max-w-3xl px-4 pb-3">
          <Segmented look="bar-small" value={kind} options={KINDS} onChange={onKindChange} />
          {kind !== "anglican" ? (
            <>
              <SetToggle
                value={set}
                sets={["joyful", "sorrowful", "glorious", "luminous"]}
                onChange={onSetChange}
              />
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
      </PageHeader>

      {show3d ? (
        <main className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          <div className="h-[44%] md:h-full md:w-[54%] shrink-0 border-b border-rule/50 md:border-b-0 md:border-r">
            <Suspense fallback={<div className="h-full w-full" aria-hidden />}>
              <RosaryCanvas
                kind={kind}
                steps={steps}
                stepIndex={step}
                color={rosaryColor}
                finish={rosaryFinish}
                metal={rosaryMetal}
                onSelectStep={jumpTo}
                onFallback={handleFallback}
              />
            </Suspense>
          </div>
          <div className={cn("flex-1 min-h-0 md:w-[46%] overflow-y-auto office-prose", fs)}>
            <div className="flex flex-col min-h-full mx-auto w-full max-w-xl px-5 py-5 md:px-8 md:py-8">
              <div className="my-auto">
                <IntroNote atStart={atStart} kind={kind} className="mb-6" />
                <MysteryCard current={current} />
                <PrayerCard current={current} showRubrics={showRubrics} />
              </div>
            </div>
          </div>
        </main>
      ) : (
        <main className={cn("flex-1 min-h-0 overflow-y-auto office-prose mx-auto w-full max-w-2xl px-5 py-6", fs)}>
          <IntroNote atStart={atStart} kind={kind} className="mb-8" />
          <MysteryCard current={current} />

          {kind === "anglican" ? (
            <AnglicanBeads steps={steps} index={step} />
          ) : (
            <DecadeBeads step={current} />
          )}

          <PrayerCard current={current} showRubrics={showRubrics} className="mt-8" />
        </main>
      )}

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

function IntroNote({
  atStart,
  kind,
  className,
}: {
  atStart: boolean;
  kind: RosaryKind;
  className?: string;
}) {
  if (!atStart) return null;
  return (
    <p className={cn("font-ui text-xs text-muted leading-snug text-center", className)}>
      {kind === "anglican"
        ? "The beads are the Cross, an invitatory bead, four cruciforms and four weeks of seven. The Trisagion is said on the cruciforms, and the Jesus Prayer on the weeks."
        : kind === "trent"
          ? "The Hail Mary is the full form fixed by the time of Trent. The Glorious mysteries close with the Assumption and the Coronation, and the Luminous mysteries may also be said. The Fatima prayer follows each Glory be. Hail, holy Queen follows the decades."
          : "In the Pre-Trent rosary the Hail Mary ends at the Holy Name, and the last Glorious mysteries are the Communion of Saints and the coming of the new heaven and the new earth."}
    </p>
  );
}

function MysteryCard({ current }: { current: RosaryStep }) {
  if (!current.mystery) return null;
  return (
    <div className="mb-6 text-center">
      <p className="font-ui text-xs tracking-widest uppercase text-rubric mb-1">
        {current.decade ? `${ordinal(current.decade)} Mystery` : ""}
      </p>
      <h2 className="font-display text-2xl text-balance">{current.mystery.title}</h2>
      <p className="mt-1 font-ui text-xs tracking-wide text-muted">Fruit: {current.mystery.fruit}</p>
      <p className="mt-3 text-ink-soft italic">{current.mystery.verse}</p>
      <p className="mt-1 font-ui text-xs text-muted">{current.mystery.ref}</p>
    </div>
  );
}

function PrayerCard({
  current,
  showRubrics,
  className,
}: {
  current: RosaryStep;
  showRubrics: boolean;
  className?: string;
}) {
  return (
    <section className={className} aria-live="polite">
      <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-2 text-center">
        {current.label}
      </p>
      {current.rubric && showRubrics ? <p className="rubric mb-4 text-center">{current.rubric}</p> : null}
      <div className={cn("space-y-3", current.prayer.length > 200 ? "text-left" : "text-center")}>
        {current.prayer.split("\n\n").map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
      {current.response ? (
        <p className="mt-3 italic text-ink-soft text-center">{current.response}</p>
      ) : null}
    </section>
  );
}

function ordinal(n: number): string {
  return ["", "First", "Second", "Third", "Fourth", "Fifth"][n] ?? String(n);
}
