import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RosaryStep } from "@/data/rosary";
import type { RosaryOverlayRect, RosarySpotProgress } from "@/lib/office/rosary-beads";
import { cn } from "@/lib/utils";

export type LoopRect = RosaryOverlayRect;

function ordinal(n: number): string {
  return ["", "First", "Second", "Third", "Fourth", "Fifth"][n] ?? String(n);
}

/** Strips a leading mystery title when the mystery is already shown above the prayer. */
function compactRubric(step: RosaryStep): string | undefined {
  if (!step.rubric) return undefined;
  if (step.mystery) {
    const prefix = `${step.mystery.title} · `;
    if (step.rubric.startsWith(prefix)) {
      return step.rubric.slice(prefix.length);
    }
  }
  return step.rubric;
}

function SpotDots({
  progress,
  className,
}: {
  progress?: RosarySpotProgress;
  className?: string;
}) {
  if (!progress || progress.total <= 1) return null;
  return (
    <span
      className={cn("inline-flex items-center justify-center gap-1", className)}
      aria-label={`Prayer ${progress.index} of ${progress.total} here`}
    >
      {Array.from({ length: progress.total }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            "size-1.5 rounded-full transition-colors duration-150",
            i + 1 === progress.index
              ? "bg-rubric"
              : i + 1 < progress.index
                ? "bg-ink-soft/70"
                : "bg-rule",
          )}
        />
      ))}
    </span>
  );
}

function InlinePrayerContent({
  current,
  rubricText,
  showRubrics,
  docked,
  interactive,
  spotProgress,
  onOpenModal,
}: {
  current: RosaryStep;
  rubricText: string | undefined;
  showRubrics: boolean;
  docked: boolean;
  interactive: boolean;
  spotProgress?: RosarySpotProgress;
  onOpenModal?: () => void;
}) {
  return (
    <div className="text-center">
      {current.mystery ? (
        <div className={cn("flex justify-center", docked ? "mb-0.5" : "mb-1")}>
          {interactive ? (
            <button
              type="button"
              onClick={onOpenModal}
              aria-label="Read mystery and prayer"
              className="pointer-events-auto inline-block max-w-full rounded-[var(--radius-sm)] bg-paper/70 px-2 py-0.5 font-display text-[0.78em] leading-snug text-ink-soft underline decoration-rule/80 underline-offset-4 transition-transform duration-150 hover:text-ink active:scale-[0.98]"
            >
              {current.mystery.title}
            </button>
          ) : (
            <span className="inline-block max-w-full rounded-[var(--radius-sm)] px-2 py-0.5 font-display text-[0.78em] leading-snug">
              {current.mystery.title}
            </span>
          )}
        </div>
      ) : null}
      {docked && showRubrics && rubricText ? (
        <div className="mb-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
          <p className="font-ui text-[0.68rem] uppercase tracking-[0.13em] leading-tight text-rubric">
            {current.label}
          </p>
          <p className="rubric text-[0.82em] leading-tight">{rubricText}</p>
          <SpotDots progress={spotProgress} />
        </div>
      ) : (
        <>
          <div className="mb-1 flex items-center justify-center gap-2">
            <p className="font-ui text-[0.68rem] uppercase tracking-[0.13em] leading-tight text-rubric">
              {current.label}
            </p>
            <SpotDots progress={spotProgress} />
          </div>
          {showRubrics && rubricText ? (
            <div className="mb-1.5 text-[0.88em]">
              <p className="rubric">{rubricText}</p>
            </div>
          ) : null}
        </>
      )}
      <div className={cn("space-y-2 text-[0.9em] text-ink", docked ? "leading-[1.38]" : "leading-[1.42]")}>
        {current.prayer.split("\n\n").map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
      {current.response ? (
        <p className="mt-1.5 text-[0.86em] italic leading-[1.38] text-ink-soft">
          {current.response}
        </p>
      ) : null}
    </div>
  );
}

export function RosaryMobileOverlay({
  current,
  loopRect,
  fs,
  showRubrics,
  spotProgress,
  onOpenModal,
}: {
  current: RosaryStep;
  loopRect: LoopRect | null;
  fs: string;
  showRubrics: boolean;
  spotProgress?: RosarySpotProgress;
  onOpenModal: () => void;
}) {
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [fits, setFits] = useState(false);
  const [fontsReady, setFontsReady] = useState(0);
  const rubricText = compactRubric(current);
  const zoomProgress = loopRect?.zoomProgress ?? 0;
  const docked = zoomProgress > 0.25;

  useEffect(() => {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) setFontsReady((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el || !loopRect || loopRect.width < 40 || loopRect.height < 40) {
      setFits(false);
      return;
    }
    if (el.getBoundingClientRect().width <= 0) {
      setFits(false);
      return;
    }
    const breathing = docked ? 4 : 6;
    const heightFits = el.scrollHeight > 0 && el.scrollHeight <= loopRect.height - breathing;
    const widthFits = el.scrollWidth <= loopRect.width + 1;
    setFits(heightFits && widthFits);
  }, [current, loopRect, fs, showRubrics, fontsReady, docked]);

  const hasRect = !!loopRect && loopRect.width > 0 && loopRect.height > 0;
  const compact = !!loopRect && !docked && (loopRect.width < 128 || loopRect.height < 145);
  const wideBanner = !!loopRect && zoomProgress > 0.55 && loopRect.width >= 240;

  return (
    <>
      <div className="sr-only md:hidden" aria-live="polite" aria-atomic="true">
        {current.mystery && current.decade
          ? `${ordinal(current.decade)} Mystery, ${current.mystery.title}. `
          : ""}
        {current.label}. {showRubrics && current.rubric ? `${current.rubric} ` : ""}
        {current.prayer}
        {current.response ? ` ${current.response}` : ""}
      </div>

      {hasRect ? (
        <div
          className="pointer-events-none absolute flex flex-col items-center md:hidden"
          style={{
            left: loopRect.left,
            top: loopRect.top,
            width: loopRect.width,
            height: loopRect.height,
          }}
        >
          <div
            ref={measureRef}
            aria-hidden="true"
            className={cn(
              "invisible pointer-events-none absolute inset-x-0 top-0 office-prose",
              docked ? "px-3.5 py-2.5" : "px-1",
              fs,
            )}
          >
            <InlinePrayerContent
              current={current}
              rubricText={rubricText}
              showRubrics={showRubrics}
              docked={docked}
              interactive={false}
              spotProgress={spotProgress}
            />
          </div>

          <div aria-hidden="true" style={{ flexGrow: Math.max(0, 1 - zoomProgress) }} />

          {fits ? (
            <div
              className={cn(
                "shrink-0 w-full office-prose transition-[background-color,border-color,box-shadow] duration-200",
                docked
                  ? "pointer-events-auto rounded-[var(--radius-md)] border border-rule/70 bg-paper/88 px-3.5 py-2.5 shadow-[var(--shadow-border)] backdrop-blur-[3px]"
                  : "pointer-events-none px-1",
                fs,
              )}
            >
              <InlinePrayerContent
                current={current}
                rubricText={rubricText}
                showRubrics={showRubrics}
                docked={docked}
                interactive={true}
                spotProgress={spotProgress}
                onOpenModal={onOpenModal}
              />
            </div>
          ) : wideBanner ? (
            <button
              type="button"
              onClick={onOpenModal}
              className="pointer-events-auto flex w-full max-w-full shrink-0 min-h-11 items-center justify-between gap-3 rounded-[var(--radius-md)] border border-rule/70 bg-paper/88 px-3.5 py-2.5 text-left shadow-[var(--shadow-border)] backdrop-blur-[3px] transition-transform duration-150 active:scale-[0.98]"
            >
              <span className="min-w-0 flex-1">
                {current.mystery ? (
                  <>
                    <span className="block truncate font-display text-[0.95rem] leading-tight text-ink">
                      {current.mystery.title}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 font-ui text-xs leading-tight text-ink-soft">
                      <span className="font-medium">{current.label}</span>
                      {showRubrics && rubricText ? (
                        <span className="rubric text-[0.78rem]">{rubricText}</span>
                      ) : null}
                      <SpotDots progress={spotProgress} />
                    </span>
                  </>
                ) : (
                  <>
                    <span className="flex items-center gap-2 font-display text-base leading-snug text-ink">
                      <span className="truncate">{current.label}</span>
                      <SpotDots progress={spotProgress} className="shrink-0" />
                    </span>
                    {showRubrics && rubricText ? (
                      <span className="mt-0.5 block truncate text-[0.8rem]">
                        <span className="rubric">{rubricText}</span>
                      </span>
                    ) : null}
                  </>
                )}
              </span>
              <span className="shrink-0 whitespace-nowrap font-ui text-[0.7rem] uppercase tracking-[0.12em] leading-tight text-rubric">
                Read prayer
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenModal}
              className={cn(
                "pointer-events-auto flex max-h-full max-w-full shrink-0 min-h-11 flex-col items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-rule/70 bg-paper/80 text-center shadow-[var(--shadow-border)] backdrop-blur-[2px] transition-transform duration-150 active:scale-[0.97]",
                compact ? "px-2 py-1.5" : "px-3.5 py-2.5",
              )}
            >
              {current.mystery ? (
                <>
                  {!compact && current.decade ? (
                    <span className="shrink-0 font-ui text-[0.625rem] uppercase tracking-[0.13em] leading-tight text-muted">
                      {ordinal(current.decade)} Mystery
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      "shrink-0 line-clamp-2 font-display leading-tight text-ink text-balance",
                      compact ? "text-[0.82rem]" : "mt-0.5 text-[0.95rem] sm:text-base",
                    )}
                  >
                    {current.mystery.title}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 font-ui font-medium leading-tight text-ink-soft",
                      compact ? "mt-0.5 text-[0.7rem]" : "mt-1 text-xs",
                    )}
                  >
                    {current.label}
                  </span>
                </>
              ) : (
                <span
                  className={cn(
                    "shrink-0 line-clamp-2 font-display leading-snug text-ink text-balance",
                    compact ? "text-[0.85rem]" : "text-base",
                  )}
                >
                  {current.label}
                </span>
              )}
              {showRubrics && rubricText ? (
                <span
                  className={cn(
                    "mt-0.5 max-w-full shrink-0 truncate",
                    compact ? "text-[0.7rem]" : "text-[0.8rem]",
                  )}
                >
                  <span className="rubric">{rubricText}</span>
                </span>
              ) : null}
              <SpotDots progress={spotProgress} className="mt-1 shrink-0" />
              <span
                className={cn(
                  "shrink-0 whitespace-nowrap font-ui uppercase leading-tight text-rubric",
                  compact
                    ? "mt-1 text-[0.6rem] tracking-[0.08em]"
                    : "mt-1.5 text-[0.7rem] tracking-[0.12em]",
                )}
              >
                Read prayer
              </span>
            </button>
          )}

          <div aria-hidden="true" style={{ flexGrow: 1 }} />
        </div>
      ) : null}
    </>
  );
}
