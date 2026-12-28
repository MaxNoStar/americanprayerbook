import { useEffect, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReturnFocus } from "@/components/ui/use-return-focus";
import type { RosaryStep } from "@/data/rosary";
import type { RosarySpotProgress } from "@/lib/office/rosary-beads";
import type { RosaryKind } from "@/lib/office/types";
import { cn } from "@/lib/utils";

// eslint-disable-next-line react-refresh/only-export-components
export function mysteryOrdinal(n: number): string {
  return ["", "First", "Second", "Third", "Fourth", "Fifth"][n] ?? String(n);
}

/** Strips a leading mystery title when the mystery is already shown above the prayer. */
// eslint-disable-next-line react-refresh/only-export-components
export function compactRubric(step: RosaryStep): string | undefined {
  if (!step.rubric) return undefined;
  if (step.mystery) {
    const prefix = `${step.mystery.title} · `;
    if (step.rubric.startsWith(prefix)) {
      return step.rubric.slice(prefix.length);
    }
  }
  return step.rubric;
}

export function IntroNote({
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

export function MysteryCard({
  current,
  compact = false,
}: {
  current: RosaryStep;
  compact?: boolean;
}) {
  if (!current.mystery) return null;
  if (compact) {
    return (
      <div className="mb-3 text-center">
        <p className="font-ui text-xs tracking-wide text-muted">
          {current.decade ? (
            <>
              <span className="tracking-widest uppercase text-rubric">
                {mysteryOrdinal(current.decade)} Mystery
              </span>
              <span className="mx-1.5 text-rule" aria-hidden="true">
                ·
              </span>
            </>
          ) : null}
          <span>Fruit: {current.mystery.fruit}</span>
        </p>
        <h2 className="mt-0.5 font-display text-xl leading-snug text-balance">
          {current.mystery.title}
        </h2>
        <p className="mt-1.5 text-ink-soft italic text-[0.94em] leading-snug">
          {current.mystery.verse}{" "}
          <span className="not-italic font-ui text-xs text-muted whitespace-nowrap">
            {current.mystery.ref}
          </span>
        </p>
      </div>
    );
  }
  return (
    <div className="mb-6 text-center">
      <p className="font-ui text-xs tracking-widest uppercase text-rubric mb-1">
        {current.decade ? `${mysteryOrdinal(current.decade)} Mystery` : ""}
      </p>
      <h2 className="font-display text-2xl text-balance">{current.mystery.title}</h2>
      <p className="mt-1 font-ui text-xs tracking-wide text-muted">
        Fruit: {current.mystery.fruit}
      </p>
      <p className="mt-3 text-ink-soft italic">{current.mystery.verse}</p>
      <p className="mt-1 font-ui text-xs text-muted">{current.mystery.ref}</p>
    </div>
  );
}

export function PrayerCard({
  current,
  showRubrics,
  spotProgress,
  compactRubric: useCompactRubric = false,
  live = true,
  className,
}: {
  current: RosaryStep;
  showRubrics: boolean;
  spotProgress?: RosarySpotProgress;
  compactRubric?: boolean;
  live?: boolean;
  className?: string;
}) {
  const rubricText = useCompactRubric ? compactRubric(current) : current.rubric;
  return (
    <section className={className} aria-live={live ? "polite" : undefined}>
      <div className="mb-2 flex items-center justify-center gap-2">
        <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric text-center">
          {current.label}
        </p>
        {spotProgress && spotProgress.total > 1 ? (
          <span
            className="inline-flex items-center gap-1"
            aria-label={`Prayer ${spotProgress.index} of ${spotProgress.total} here`}
          >
            {Array.from({ length: spotProgress.total }, (_, i) => (
              <span
                key={i}
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full transition-colors duration-150",
                  i + 1 === spotProgress.index
                    ? "bg-rubric"
                    : i + 1 < spotProgress.index
                      ? "bg-ink-soft/70"
                      : "bg-rule",
                )}
              />
            ))}
          </span>
        ) : null}
      </div>
      {rubricText && showRubrics ? (
        <p className="rubric mb-4 text-center">{rubricText}</p>
      ) : null}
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

export function RosaryPrayerModal({
  open,
  onClose,
  current,
  step,
  totalSteps,
  fs,
  showRubrics,
  spotProgress,
  onPrev,
  onNext,
  onRestart,
}: {
  open: boolean;
  onClose: () => void;
  current: RosaryStep;
  step: number;
  totalSteps: number;
  fs: string;
  showRubrics: boolean;
  spotProgress?: RosarySpotProgress;
  onPrev: () => void;
  onNext: () => void;
  onRestart: () => void;
}) {
  const { remember, restore } = useReturnFocus();
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const atStart = step === 0;
  const atEnd = step >= totalSteps - 1;

  useEffect(() => {
    if (open && bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [open, step]);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-backdrop fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px] print:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={() => {
            remember();
          }}
          onCloseAutoFocus={restore}
          className="prayer-modal z-50 flex max-h-[82dvh] w-[calc(100%-2rem)] max-w-md flex-col rounded-[var(--radius-lg)] border border-rule/45 bg-paper text-ink shadow-[var(--shadow-float)] print:hidden"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-rule/45 px-5 py-3">
            <Dialog.Title className="font-display text-lg font-medium leading-snug tracking-tight text-ink text-balance">
              {current.mystery ? current.mystery.title : current.label}
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0 rounded-full"
                aria-label="Close prayer"
              >
                <X className="size-5" />
              </Button>
            </Dialog.Close>
          </header>

          <div
            ref={bodyRef}
            className={cn(
              "folio-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 office-prose",
              fs,
            )}
          >
            <MysteryCard current={current} />
            <PrayerCard current={current} showRubrics={showRubrics} spotProgress={spotProgress} />
          </div>

          <footer className="flex shrink-0 items-center gap-2 border-t border-rule/45 px-4 py-2.5">
            <Button
              variant="ghost"
              className="min-h-11 rounded-full px-3 transition-all duration-150 active:scale-95"
              onClick={onPrev}
              disabled={atStart}
              aria-label="Previous bead"
            >
              <ChevronLeft className="size-5" />
              Prev
            </Button>
            <p className="flex-1 text-center font-ui text-sm text-muted tabular-nums">
              <span key={step} className="rosary-step-pop inline-block">
                {step + 1} of {totalSteps}
              </span>
            </p>
            {atEnd ? (
              <Button
                className="min-h-11 rounded-full px-3 transition-all duration-150 active:scale-95"
                onClick={onRestart}
              >
                Begin again
              </Button>
            ) : (
              <Button
                className="min-h-11 rounded-full px-3 transition-all duration-150 active:scale-95"
                onClick={onNext}
                aria-label="Next bead"
              >
                Next
                <ChevronRight className="size-5" />
              </Button>
            )}
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
