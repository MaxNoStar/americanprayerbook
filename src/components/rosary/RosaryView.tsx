import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Printer,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, RollupButton } from "@/components/ui/page-header";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { SettingsButton } from "@/components/settings/SettingsButton";
import { RosaryMobileOverlay, type LoopRect } from "./RosaryMobileOverlay";
import { MysteryCard, PrayerCard, RosaryPrayerModal } from "./RosaryPrayerModal";
import { RosaryPrintSheet } from "./RosaryPrintSheet";
import {
  activeLandmarkId,
  anglicanSteps,
  decadeLandmarks,
  fiveDecadeSteps,
  MYSTERY_SETS,
  trentSteps,
  type RosaryLandmark,
  type RosaryStep,
} from "@/data/rosary";
import { stepSpotProgress } from "@/lib/office/rosary-beads";
import { loadSavedRosaryStep, saveRosaryStep } from "@/lib/office/rosary-progress";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import type { RosaryKind, RosarySet } from "@/lib/office/types";
import { triggerPagePrint } from "@/lib/print";
import { overlayOpen } from "@/lib/ui-store";
import { useHeaderRollup } from "@/lib/use-header-rollup";
import { cn } from "@/lib/utils";

const RosaryCanvas = lazy(() => import("./RosaryCanvas"));

const KINDS: SegmentedOption<RosaryKind>[] = [
  { id: "anglican", label: "Anglican" },
  { id: "five-decade", label: "Pre-Trent" },
  { id: "trent", label: "Trent" },
];

function triggerBeadHaptic(bead: RosaryStep["bead"]): void {
  try {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
    const pattern = bead === "small" || bead === "week" ? 12 : [18, 28, 12];
    navigator.vibrate(pattern);
  } catch {
    // Graceful no-op where vibration is unavailable or blocked.
  }
}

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
  const steps = useMemo(() => {
    if (kind === "anglican") return anglicanSteps();
    if (kind === "trent") return trentSteps(set);
    return fiveDecadeSteps(set);
  }, [kind, set]);
  const landmarks = useMemo(
    () => (kind === "anglican" ? [] : decadeLandmarks(steps)),
    [kind, steps],
  );

  const [jumpOpen, setJumpOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [rolledUp, toggleRollup] = useHeaderRollup("rosary");
  const [step, setStep] = useState(() => loadSavedRosaryStep(kind, set, steps.length));
  const [webglFailed, setWebglFailed] = useState(false);
  const [loopRect, setLoopRect] = useState<LoopRect | null>(null);
  const [mobileZoomed, setMobileZoomed] = useState(false);
  const [zoomRequestId, setZoomRequestId] = useState(0);
  const stepRef = useRef(step);
  const mountedKeyRef = useRef(`${kind}:${set}`);

  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  useEffect(() => {
    const key = `${kind}:${set}`;
    if (mountedKeyRef.current === key) return;
    mountedKeyRef.current = key;
    const restored = loadSavedRosaryStep(kind, set, steps.length);
    stepRef.current = restored;
    setStep(restored);
    setJumpOpen(false);
    setModalOpen(false);
  }, [kind, set, steps.length]);

  const commitStep = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(steps.length - 1, next));
      stepRef.current = clamped;
      setStep(clamped);
      saveRosaryStep(kind, set, clamped, steps.length);
      return clamped;
    },
    [kind, set, steps.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
      // A dialog owns the keyboard while it is open.
      if (modalOpen || jumpOpen || overlayOpen()) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        commitStep(stepRef.current + 1);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        commitStep(stepRef.current - 1);
      }
      if (e.key === "Home") {
        e.preventDefault();
        commitStep(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commitStep, jumpOpen, modalOpen]);

  const current = steps[step] ?? steps[0]!;
  const spotProgress = useMemo(() => stepSpotProgress(kind, steps, step), [kind, steps, step]);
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

  useEffect(() => {
    if (!show3d) {
      setModalOpen(false);
      setMobileZoomed(false);
    }
  }, [show3d]);

  const jumpTo = useCallback(
    (index: number) => {
      const clamped = commitStep(index);
      setJumpOpen(false);
      const dest = steps[clamped];
      if (dest) triggerBeadHaptic(dest.bead);
    },
    [commitStep, steps],
  );

  const handleAdvanceStep = useCallback(() => {
    const next = Math.min(steps.length - 1, stepRef.current + 1);
    if (next !== stepRef.current) {
      commitStep(next);
    }
    const dest = steps[next];
    if (dest) triggerBeadHaptic(dest.bead);
  }, [commitStep, steps]);

  const handlePrevStep = useCallback(() => {
    const prev = Math.max(0, stepRef.current - 1);
    if (prev === stepRef.current) return;
    commitStep(prev);
    const dest = steps[prev];
    if (dest) triggerBeadHaptic(dest.bead);
  }, [commitStep, steps]);

  const handleRestart = useCallback(() => {
    commitStep(0);
    setJumpOpen(false);
    const dest = steps[0];
    if (dest) triggerBeadHaptic(dest.bead);
  }, [commitStep, steps]);

  const handleLoopRect = useCallback((next: LoopRect) => {
    setLoopRect((prev) =>
      prev &&
      prev.left === next.left &&
      prev.top === next.top &&
      prev.width === next.width &&
      prev.height === next.height &&
      Math.round(prev.zoomProgress * 100) === Math.round(next.zoomProgress * 100)
        ? prev
        : next,
    );
  }, []);

  const handleToggleZoom = useCallback(() => {
    setMobileZoomed((z) => !z);
    setZoomRequestId((n) => n + 1);
    triggerBeadHaptic("small");
  }, []);

  const handleZoomChange = useCallback((next: boolean) => {
    setMobileZoomed(next);
  }, []);

  const handleToggleRollup = useCallback(() => {
    if (!rolledUp) setJumpOpen(false);
    toggleRollup();
  }, [rolledUp, toggleRollup]);

  const handleFallback = useCallback(() => {
    setWebglFailed(true);
  }, []);

  return (
    <div className="rosary-page text-ink">
      <PageHeader
        kicker={
          kind === "anglican"
            ? "Thirty-three beads"
            : rolledUp
              ? `Five decades · ${set[0]!.toUpperCase()}${set.slice(1)}`
              : "Five decades"
        }
        title={
          kind === "anglican"
            ? "The Anglican Rosary"
            : kind === "trent"
              ? "The Rosary of Trent"
              : "The Pre-Trent Rosary"
        }
        sticky={false}
        hideInPrint
        rolledUp={rolledUp}
        controlsId="rosary-controls"
        actions={
          <div className="flex shrink-0 items-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleRestart}
              disabled={atStart}
              aria-label="Start the rosary from the beginning"
              title="Start over"
            >
              <RotateCcw className="size-5" />
            </Button>
            <RollupButton
              rolledUp={rolledUp}
              onToggle={handleToggleRollup}
              controlsId="rosary-controls"
            />
            <SettingsButton />
          </div>
        }
      >
        <div className="mx-auto max-w-3xl px-4 pb-2 md:pb-3">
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
                onClose={() => setJumpOpen(false)}
                landmarks={landmarks}
                activeId={activeMark}
                onJump={jumpTo}
              />
            </>
          ) : null}
          <Button
            variant="outline"
            className="mt-2 min-h-11 w-full font-ui text-sm"
            onClick={() =>
              void triggerPagePrint(
                kind === "anglican"
                  ? "The Anglican Rosary"
                  : `${kind === "trent" ? "The Rosary of Trent" : "The Pre-Trent Rosary"} — ${MYSTERY_SETS[set].name}`,
              )
            }
          >
            <Printer className="size-4" />
            Print prayer sheet
          </Button>
        </div>
      </PageHeader>

      {show3d ? (
        <main className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden print:hidden">
          <div className="relative h-full w-full flex-1 min-h-0 md:flex-none md:h-full md:w-[54%] md:shrink-0 md:border-r md:border-rule/50">
            <Suspense fallback={<div className="h-full w-full" aria-hidden />}>
              <RosaryCanvas
                kind={kind}
                steps={steps}
                stepIndex={step}
                color={rosaryColor}
                finish={rosaryFinish}
                metal={rosaryMetal}
                zoomed={mobileZoomed}
                zoomRequestId={zoomRequestId}
                onSelectStep={jumpTo}
                onAdvanceStep={handleAdvanceStep}
                onLoopRect={handleLoopRect}
                onZoomChange={handleZoomChange}
                onFallback={handleFallback}
              />
            </Suspense>
            <RosaryMobileOverlay
              current={current}
              loopRect={loopRect}
              fs={fs}
              showRubrics={showRubrics}
              spotProgress={spotProgress}
              onOpenModal={() => setModalOpen(true)}
            />
            <button
              type="button"
              onClick={handleToggleZoom}
              aria-pressed={mobileZoomed}
              aria-label={mobileZoomed ? "Zoom out to the full rosary" : "Zoom in on the beads"}
              className="md:hidden absolute bottom-3 right-3 z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rule/80 bg-paper/90 px-3.5 font-ui text-xs font-medium text-ink-soft shadow-[var(--shadow-border)] backdrop-blur-[2px] transition-transform duration-150 hover:text-ink active:scale-95"
            >
              {mobileZoomed ? (
                <ZoomOut className="size-4 text-rubric" />
              ) : (
                <ZoomIn className="size-4 text-rubric" />
              )}
              <span>{mobileZoomed ? "Full view" : "Zoom in"}</span>
            </button>
          </div>
          <div className={cn("hidden md:block flex-1 min-h-0 md:w-[46%] overflow-y-auto office-prose", fs)}>
            <div className="flex flex-col min-h-full mx-auto w-full max-w-xl px-5 py-5 md:px-8 md:py-8">
              <div className="my-auto">
                <IntroNote atStart={atStart} kind={kind} className="mb-6" />
                <MysteryCard current={current} />
                <PrayerCard
                  current={current}
                  showRubrics={showRubrics}
                  spotProgress={spotProgress}
                />
              </div>
            </div>
          </div>
        </main>
      ) : (
        <main
          className={cn(
            "flex-1 min-h-0 overflow-y-auto office-prose mx-auto w-full max-w-2xl px-5 py-6 print:hidden",
            fs,
          )}
        >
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

      <RosaryPrintSheet
        kind={kind}
        set={set}
        steps={steps}
        showRubrics={showRubrics}
        fontClass={fs}
      />

      {show3d ? (
        <div className="print:hidden">
          <RosaryPrayerModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            current={current}
            step={step}
            totalSteps={steps.length}
            fs={fs}
            showRubrics={showRubrics}
            spotProgress={spotProgress}
            onPrev={handlePrevStep}
            onNext={handleAdvanceStep}
            onRestart={handleRestart}
          />
        </div>
      ) : null}

      <div className="rosary-dock print:hidden">
        <div className="mx-auto max-w-2xl px-4 h-full flex items-center gap-2">
          <Button
            variant="ghost"
            className="min-h-11 px-4 transition-all duration-150 active:scale-95"
            onClick={handlePrevStep}
            disabled={atStart}
            aria-label="Previous bead"
          >
            <ChevronLeft className="size-5" />
            Prev
          </Button>
          <p className="flex-1 text-center font-ui text-sm text-muted tabular-nums">
            <span key={step} className="rosary-step-pop inline-block">
              {step + 1} of {steps.length}
            </span>
          </p>
          {atEnd ? (
            <Button
              className="min-h-11 px-4 transition-all duration-150 active:scale-95"
              onClick={handleRestart}
            >
              Begin again
            </Button>
          ) : (
            <Button
              className="min-h-11 px-4 transition-all duration-150 active:scale-95"
              onClick={handleAdvanceStep}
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
    <div className={cn("grid gap-1 mt-1.5 sm:mt-2", sets.length === 3 ? "grid-cols-3" : "grid-cols-4")}>
      {sets.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={cn(
            "flex-1 min-h-10 sm:min-h-11 px-1.5 sm:px-2 text-[0.75rem] sm:text-xs rounded-[var(--radius-sm)] font-ui capitalize",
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
  onClose,
  landmarks,
  activeId,
  onJump,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  landmarks: RosaryLandmark[];
  activeId: string;
  onJump: (index: number) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const current = landmarks.find((m) => m.id === activeId);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <div ref={wrapRef} className="relative mt-1.5 sm:mt-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="rosary-jump"
        aria-label={current ? `Go to, currently ${current.roman ? `${current.roman}. ${current.label}` : current.label}` : "Go to a part of the rosary"}
        className="w-full min-h-10 sm:min-h-11 px-3 rounded-[var(--radius-sm)] font-ui text-sm text-left bg-paper-deep text-ink flex items-center gap-2"
      >
        <span className="text-muted">Go to</span>
        <span className="flex-1 truncate">
          {current?.roman ? `${current.roman}. ${current.label}` : current?.label ?? "…"}
        </span>
        <ChevronDown className={cn("size-4 text-muted shrink-0 transition-transform duration-150", open ? "rotate-180" : "")} />
      </button>
      {open ? (
        <ul
          id="rosary-jump"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-[60dvh] overflow-y-auto rounded-[var(--radius-md)] border border-rule bg-paper-deep p-1 shadow-lg"
        >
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
        ? "Thirty-three beads: the Cross, an invitatory bead, four cruciforms for the Trisagion, and four weeks of seven for the Jesus Prayer."
        : kind === "trent"
          ? "Five decades with the full Tridentine Hail Mary, the Fatima prayer after each Glory be, Hail, holy Queen, and the Assumption and Coronation in the Glorious mysteries."
          : "Five decades with the older Hail Mary ending at the Holy Name, and the Communion of Saints and the New Heaven and New Earth closing the Glorious mysteries."}
    </p>
  );
}
