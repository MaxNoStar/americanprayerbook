import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BookOpen, ChevronDown, EyeOff, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CollapsibleControls, RollupButton } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { SettingsButton } from "@/components/settings/SettingsButton";
import type { RosaryLandmark, RosaryStep } from "@/data/rosary";
import type { RosarySpotProgress } from "@/lib/office/rosary-beads";
import type { RosaryKind, RosarySet } from "@/lib/office/types";
import { cn } from "@/lib/utils";
import { IntroNote, MysteryCard, PrayerCard } from "./RosaryPrayerModal";

const DESKTOP_KINDS: readonly { id: RosaryKind; label: string }[] = [
  { id: "anglican", label: "Anglican" },
  { id: "five-decade", label: "Pre-Trent" },
  { id: "trent", label: "Trent" },
];

const DESKTOP_SETS: readonly RosarySet[] = ["joyful", "sorrowful", "glorious", "luminous"];

export type DesktopCardMetrics = {
  rightWidth: number;
  topBandHeight: number;
  isWideDesktop: boolean;
};

export type RosaryDesktopTopBarProps = {
  kind: RosaryKind;
  set: RosarySet;
  atStart: boolean;
  rolledUp: boolean;
  landmarks: readonly RosaryLandmark[];
  activeMark: string;
  jumpOpen: boolean;
  onKindChange: (kind: RosaryKind) => void;
  onSetChange: (set: RosarySet) => void;
  onJumpToggle: () => void;
  onJumpClose: () => void;
  onJump: (index: number) => void;
  onRestart: () => void;
  onPrint: () => void;
  onToggleRollup: () => void;
  onHeightChange: (height: number) => void;
};

export function RosaryDesktopTopBar({
  kind,
  set,
  atStart,
  rolledUp,
  landmarks,
  activeMark,
  jumpOpen,
  onKindChange,
  onSetChange,
  onJumpToggle,
  onJumpClose,
  onJump,
  onRestart,
  onPrint,
  onToggleRollup,
  onHeightChange,
}: RosaryDesktopTopBarProps) {
  const barRef = useRef<HTMLElement | null>(null);
  const lastHeightRef = useRef(-1);

  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;

    const measure = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h <= 0) return;
      if (lastHeightRef.current < 0 || Math.abs(h - lastHeightRef.current) >= 2) {
        lastHeightRef.current = h;
        onHeightChange(h);
      }
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onHeightChange]);

  const kicker =
    kind === "anglican"
      ? "Thirty-three beads"
      : rolledUp
        ? `Five decades · ${set[0]!.toUpperCase()}${set.slice(1)}`
        : "Five decades";

  const title =
    kind === "anglican"
      ? "The Anglican Rosary"
      : kind === "trent"
        ? "The Rosary of Trent"
        : "The Pre-Trent Rosary";

  return (
    <header
      ref={barRef}
      className="hidden md:block absolute inset-x-0 top-0 z-30 pointer-events-none px-5 pt-3.5 print:hidden"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto min-w-0">
          <p className="font-ui text-xs tracking-widest uppercase text-rubric">{kicker}</p>
          <h1 className="font-display text-2xl font-medium tracking-tight text-ink leading-tight">
            {title}
          </h1>
        </div>
        <div className="pointer-events-auto shrink-0 inline-flex items-center gap-0.5 rounded-full border border-rule/45 bg-paper/82 px-1 py-0.5 backdrop-blur-md shadow-[var(--shadow-border)]">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={onRestart}
            disabled={atStart}
            aria-label="Start the rosary from the beginning"
            title="Start over"
          >
            <RotateCcw className="size-5" />
          </Button>
          <PrintButton onClick={onPrint} label="Print prayer sheet" className="rounded-full" />
          <RollupButton
            rolledUp={rolledUp}
            onToggle={onToggleRollup}
            controlsId="rosary-desktop-controls"
            className="rounded-full"
          />
          <SettingsButton className="rounded-full" />
        </div>
      </div>

      <CollapsibleControls id="rosary-desktop-controls" rolledUp={rolledUp}>
        <div className="pt-2">
          <div className="pointer-events-auto inline-flex flex-wrap items-center gap-1.5 rounded-[var(--radius-md)] border border-rule/45 bg-paper/82 p-1 backdrop-blur-md shadow-[var(--shadow-border)]">
            <div
              role="group"
              aria-label="Rosary form"
              className="inline-flex items-center gap-0.5 rounded-[var(--radius-sm)] bg-paper-deep/75 p-0.5"
            >
              {DESKTOP_KINDS.map((opt) => {
                const active = kind === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onKindChange(opt.id)}
                    className={cn(
                      "min-h-11 rounded-[var(--radius-sm)] px-3 font-ui text-sm transition-colors duration-150",
                      active
                        ? "bg-paper text-ink shadow-[var(--shadow-border)]"
                        : "text-muted hover:text-ink",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {kind !== "anglican" ? (
              <>
                <span className="hidden sm:block h-5 w-px bg-rule/50" aria-hidden="true" />
                <div role="group" aria-label="Mysteries" className="inline-flex items-center gap-0.5">
                  {DESKTOP_SETS.map((id) => {
                    const active = set === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSetChange(id)}
                        className={cn(
                          "min-h-11 rounded-[var(--radius-sm)] px-2.5 font-ui text-xs capitalize transition-colors duration-150",
                          active ? "bg-ink text-paper" : "text-muted hover:text-ink",
                        )}
                      >
                        {id}
                      </button>
                    );
                  })}
                </div>
                <span className="hidden sm:block h-5 w-px bg-rule/50" aria-hidden="true" />
                <DesktopJumpMenu
                  open={jumpOpen}
                  onToggle={onJumpToggle}
                  onClose={onJumpClose}
                  landmarks={landmarks}
                  activeId={activeMark}
                  onJump={onJump}
                />
              </>
            ) : null}
          </div>
        </div>
      </CollapsibleControls>
    </header>
  );
}

function DesktopJumpMenu({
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
  landmarks: readonly RosaryLandmark[];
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

  const currentText = current?.roman ? `${current.roman}. ${current.label}` : (current?.label ?? "…");

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="rosary-desktop-jump"
        aria-label={
          current ? `Go to, currently ${currentText}` : "Go to a part of the rosary"
        }
        className="min-h-11 max-w-[13.5rem] px-2.5 rounded-[var(--radius-sm)] font-ui text-xs text-left text-ink transition-colors duration-150 hover:bg-paper-deep/70 flex items-center gap-1.5"
      >
        <span className="text-muted shrink-0">Go to</span>
        <span className="truncate">{currentText}</span>
        <ChevronDown
          className={cn(
            "size-4 text-muted shrink-0 transition-transform duration-150",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <ul
          id="rosary-desktop-jump"
          className="absolute left-0 lg:left-auto lg:right-0 top-full z-30 mt-1.5 min-w-[15rem] max-w-[min(18rem,calc(100vw-3rem))] max-h-[60dvh] overflow-y-auto rounded-[var(--radius-md)] border border-rule/70 bg-paper/95 p-1 backdrop-blur-md shadow-lg"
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
                    "w-full min-h-11 px-3 rounded-[var(--radius-sm)] font-ui text-sm text-left transition-colors duration-150",
                    active ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-deep hover:text-ink",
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

export type RosaryDesktopPrayerCardProps = {
  kind: RosaryKind;
  current: RosaryStep;
  step: number;
  atStart: boolean;
  fs: string;
  showRubrics: boolean;
  spotProgress?: RosarySpotProgress;
  zoomed: boolean;
  textHidden: boolean;
  topBarHeight: number;
  onHide: () => void;
  onShow: () => void;
  onMetricsChange: (patch: Partial<DesktopCardMetrics>) => void;
};

export function RosaryDesktopPrayerCard({
  kind,
  current,
  step,
  atStart,
  fs,
  showRubrics,
  spotProgress,
  zoomed,
  textHidden,
  topBarHeight,
  onHide,
  onShow,
  onMetricsChange,
}: RosaryDesktopPrayerCardProps) {
  const [isWideDesktop, setIsWideDesktop] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(min-width: 1024px)").matches
      : true,
  );
  const cardRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastWideRef = useRef<boolean | null>(null);
  const lastRightWidthRef = useRef(-1);
  const lastTopBandHeightRef = useRef(-1);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsWideDesktop(e.matches);
    setIsWideDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const isTopBand = zoomed || !isWideDesktop;
  const rightCenterOffset = Math.round((topBarHeight - 70) / 2);
  const rightTopStyle =
    rightCenterOffset === 0
      ? "50%"
      : rightCenterOffset > 0
        ? `calc(50% + ${rightCenterOffset}px)`
        : `calc(50% - ${Math.abs(rightCenterOffset)}px)`;

  useEffect(() => {
    if (!textHidden && scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [step, isTopBand, textHidden]);

  useLayoutEffect(() => {
    const emitPatch = (patch: Partial<DesktopCardMetrics>) => {
      const next: Partial<DesktopCardMetrics> = {};
      let changed = false;

      if (patch.isWideDesktop !== undefined && patch.isWideDesktop !== lastWideRef.current) {
        lastWideRef.current = patch.isWideDesktop;
        next.isWideDesktop = patch.isWideDesktop;
        changed = true;
      }
      if (
        patch.rightWidth !== undefined &&
        (lastRightWidthRef.current < 0 ||
          Math.abs(patch.rightWidth - lastRightWidthRef.current) >= 2)
      ) {
        lastRightWidthRef.current = patch.rightWidth;
        next.rightWidth = patch.rightWidth;
        changed = true;
      }
      if (
        patch.topBandHeight !== undefined &&
        (lastTopBandHeightRef.current < 0 ||
          Math.abs(patch.topBandHeight - lastTopBandHeightRef.current) >= 2)
      ) {
        lastTopBandHeightRef.current = patch.topBandHeight;
        next.topBandHeight = patch.topBandHeight;
        changed = true;
      }

      if (changed) {
        onMetricsChange(next);
      }
    };

    if (textHidden) {
      emitPatch({ isWideDesktop });
      return;
    }

    const el = cardRef.current;
    if (!el) {
      emitPatch({ isWideDesktop });
      return;
    }

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        emitPatch({ isWideDesktop });
        return;
      }
      if (isTopBand) {
        emitPatch({ isWideDesktop, topBandHeight: Math.ceil(rect.height) + 12 });
      } else {
        emitPatch({ isWideDesktop, rightWidth: Math.ceil(rect.width) + 20 });
      }
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [textHidden, isTopBand, isWideDesktop, onMetricsChange]);

  return (
    <div className="pointer-events-none absolute inset-0 hidden md:block print:hidden">
      {textHidden ? (
        <>
          <button
            type="button"
            onClick={onShow}
            aria-label="Show prayer card"
            className="pointer-events-auto absolute right-5 bottom-[4.75rem] lg:bottom-4 z-20 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rule/50 bg-paper/85 px-3.5 font-ui text-xs font-medium text-ink-soft shadow-[var(--shadow-border)] backdrop-blur-md transition-colors hover:text-ink print:hidden"
          >
            <BookOpen className="size-4 text-rubric" aria-hidden="true" />
            <span>Show prayer</span>
          </button>
          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {current.mystery ? `${current.mystery.title}. ` : ""}
            {current.label}. {current.prayer}
            {current.response ? ` ${current.response}` : ""}
          </div>
        </>
      ) : (
        <div
          ref={cardRef}
          style={isTopBand ? { top: `${topBarHeight + 8}px` } : { top: rightTopStyle }}
          className={cn(
            "pointer-events-auto absolute z-10 overflow-hidden rounded-[var(--radius-lg)] border border-rule/45 bg-paper/82 backdrop-blur-md shadow-[var(--shadow-border)] print:hidden",
            isTopBand
              ? "left-1/2 -translate-x-1/2 w-[min(36rem,calc(100%-2.5rem))]"
              : "right-5 -translate-y-1/2 w-[21rem] xl:w-[23rem]",
          )}
        >
          <button
            type="button"
            onClick={onHide}
            aria-label="Hide prayer card"
            title="Hide prayer text"
            className="absolute top-1.5 right-1.5 z-10 size-11 inline-flex items-center justify-center rounded-full text-muted transition-colors hover:bg-paper-deep/60 hover:text-ink"
          >
            <EyeOff className="size-4" aria-hidden="true" />
          </button>
          <div
            ref={scrollRef}
            style={
              isTopBand ? undefined : { maxHeight: `calc(100dvh - ${topBarHeight + 94}px)` }
            }
            className={cn(
              "overflow-y-auto office-prose",
              fs,
              isTopBand ? "max-h-[30dvh] px-11 py-3.5" : "px-6 pt-9 pb-5",
            )}
          >
            <IntroNote atStart={atStart} kind={kind} className={isTopBand ? "mb-2.5" : "mb-4"} />
            <MysteryCard current={current} compact={isTopBand} />
            <PrayerCard
              current={current}
              showRubrics={showRubrics}
              spotProgress={spotProgress}
            />
          </div>
        </div>
      )}
    </div>
  );
}
