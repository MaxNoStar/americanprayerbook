import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CollapsibleControls, RollupButton } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { SettingsButton } from "@/components/settings/SettingsButton";
import type { RosaryLandmark, RosaryStep } from "@/data/rosary";
import {
  rosaryDesktopFraming,
  rosaryModelFor,
  type RosarySpotProgress,
} from "@/lib/office/rosary-beads";
import type { RosaryKind, RosarySet } from "@/lib/office/types";
import { overlayOpen } from "@/lib/ui-store";
import { cn } from "@/lib/utils";
import {
  compactRubric,
  IntroNote,
  MysteryCard,
  mysteryOrdinal,
  PrayerCard,
} from "./RosaryPrayerModal";

const DESKTOP_KINDS: readonly { id: RosaryKind; label: string }[] = [
  { id: "anglican", label: "Anglican" },
  { id: "five-decade", label: "Pre-Trent" },
  { id: "trent", label: "Trent" },
];

const DESKTOP_SETS: readonly RosarySet[] = ["joyful", "sorrowful", "glorious", "luminous"];

export type DesktopCardMetrics = {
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
                  rolledUp={rolledUp}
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
  rolledUp,
  onToggle,
  onClose,
  landmarks,
  activeId,
  onJump,
}: {
  open: boolean;
  rolledUp: boolean;
  onToggle: () => void;
  onClose: () => void;
  landmarks: readonly RosaryLandmark[];
  activeId: string;
  onJump: (index: number) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);
  const [alignRight, setAlignRight] = useState(true);
  const isOpen = open && !rolledUp;
  const current = landmarks.find((m) => m.id === activeId);

  useEffect(() => {
    if (rolledUp && open) {
      onClose();
    }
  }, [rolledUp, open, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (overlayOpen()) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const update = () => {
      const rect = wrapRef.current?.getBoundingClientRect();
      if (!rect) return;
      // 18rem (288px) max menu width; AppNav left rail is 14rem (224px) + 12px margin = 236px
      const fitsLeftEdge = rect.right - 288 >= 236;
      const fitsRightEdge = rect.left + 288 <= window.innerWidth - 12;
      setAlignRight(fitsLeftEdge || !fitsRightEdge);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const menu = menuRef.current;
    const activeEl = menu?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!menu || !activeEl) return;
    const activeTop = activeEl.getBoundingClientRect().top;
    const menuTop = menu.getBoundingClientRect().top + menu.clientTop;
    const delta = activeTop - menuTop + menu.scrollTop;
    menu.scrollTop = Math.max(0, delta - (menu.clientHeight - activeEl.offsetHeight) / 2);
  }, [isOpen]);

  const currentText = current?.roman ? `${current.roman}. ${current.label}` : (current?.label ?? "…");

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls="rosary-desktop-jump"
        aria-label={
          current ? `Go to, currently ${currentText}` : "Go to a part of the rosary"
        }
        className="min-h-11 max-w-[13.5rem] px-2.5 rounded-[var(--radius-sm)] font-ui text-xs text-left text-ink transition-colors duration-150 hover:bg-paper-deep/70 flex items-center gap-1.5"
      >
        <span className="text-muted shrink-0">Go to</span>
        <span className="truncate">{currentText}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 text-muted shrink-0 transition-transform duration-150",
            isOpen && "rotate-180",
          )}
        />
      </button>
      {isOpen ? (
        <ul
          ref={menuRef}
          id="rosary-desktop-jump"
          className={cn(
            "folio-scroll absolute top-full z-30 mt-3 min-w-[15rem] max-w-[min(18rem,calc(100vw-16rem))] max-h-[60dvh] overflow-y-auto rounded-[var(--radius-md)] border border-rule/75 bg-paper p-1.5 shadow-[var(--shadow-float)]",
            alignRight ? "right-0" : "left-0",
          )}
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
                    "w-full min-h-10 pointer-coarse:min-h-11 px-3 py-2 rounded-[var(--radius-sm)] font-ui text-sm leading-snug text-left transition-colors duration-150",
                    active
                      ? "bg-ink text-paper"
                      : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                  )}
                >
                  {m.roman ? (
                    <span className="flex items-baseline gap-2">
                      <span
                        className={cn(
                          "min-w-[1.75rem] shrink-0 text-right font-ui text-xs font-medium tracking-[0.04em] uppercase",
                          active ? "text-paper/80" : "text-rubric",
                        )}
                      >
                        {m.roman}.
                      </span>
                      <span>{m.label}</span>
                    </span>
                  ) : (
                    m.label
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function SpotDots({ progress }: { progress?: RosarySpotProgress }) {
  if (!progress || progress.total <= 1) return null;
  return (
    <span
      className="inline-flex items-center gap-1"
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
  onMetricsChange,
}: RosaryDesktopPrayerCardProps) {
  const [isWideDesktop, setIsWideDesktop] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(min-width: 1024px)").matches
      : true,
  );
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>(() =>
    typeof window !== "undefined"
      ? {
          width: Math.max(320, window.innerWidth - 224),
          height: Math.max(320, window.innerHeight),
        }
      : { width: 1056, height: 800 },
  );
  const [folioFade, setFolioFade] = useState({ top: false, bottom: false });
  const stageRef = useRef<HTMLDivElement | null>(null);
  const folioScrollRef = useRef<HTMLDivElement | null>(null);
  const folioContentRef = useRef<HTMLDivElement | null>(null);
  const topBandRef = useRef<HTMLDivElement | null>(null);
  const topBandScrollRef = useRef<HTMLDivElement | null>(null);
  const lastWideRef = useRef<boolean | null>(null);
  const lastTopBandHeightRef = useRef(-1);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsWideDesktop(e.matches);
    setIsWideDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);
      if (width <= 0 || height <= 0) return;
      setStageSize((prev) =>
        Math.abs(prev.width - width) >= 2 || Math.abs(prev.height - height) >= 2
          ? { width, height }
          : prev,
      );
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const spread = useMemo(
    () =>
      rosaryDesktopFraming(
        stageSize.width,
        stageSize.height,
        {
          overviewTop: topBarHeight + 8,
          overviewBottom: 78,
          overviewSideFolio: true,
          zoomTop: topBarHeight + 8,
          zoomBottom: 78,
        },
        rosaryModelFor(kind),
      ).spread,
    [kind, stageSize.height, stageSize.width, topBarHeight],
  );

  const hasSpread = spread !== null;
  const useSpread = isWideDesktop && hasSpread;
  const showFolio = useSpread && !zoomed && !textHidden;
  const showTopBand = (!useSpread || zoomed) && !textHidden;
  const rubricText = showRubrics ? compactRubric(current) : undefined;

  const rightCenterOffset = Math.round((topBarHeight - 70) / 2);
  const rightTopStyle =
    rightCenterOffset === 0
      ? "50%"
      : rightCenterOffset > 0
        ? `calc(50% + ${rightCenterOffset}px)`
        : `calc(50% - ${Math.abs(rightCenterOffset)}px)`;

  const updateFolioFade = useCallback(() => {
    const el = folioScrollRef.current;
    if (!el) {
      setFolioFade((prev) => (prev.top || prev.bottom ? { top: false, bottom: false } : prev));
      return;
    }
    const top = el.scrollTop > 4;
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
    setFolioFade((prev) => (prev.top === top && prev.bottom === bottom ? prev : { top, bottom }));
  }, []);

  useLayoutEffect(() => {
    if (!showFolio) return;
    if (folioScrollRef.current) {
      folioScrollRef.current.scrollTop = 0;
    }
    updateFolioFade();
  }, [step, current, kind, showFolio, updateFolioFade]);

  useLayoutEffect(() => {
    updateFolioFade();
  }, [fs, showRubrics, stageSize.width, stageSize.height, topBarHeight, hasSpread, updateFolioFade]);

  useLayoutEffect(() => {
    const scrollEl = folioScrollRef.current;
    if (!scrollEl || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(updateFolioFade);
    ro.observe(scrollEl);
    if (folioContentRef.current) {
      ro.observe(folioContentRef.current);
    }
    return () => ro.disconnect();
  }, [hasSpread, updateFolioFade]);

  useLayoutEffect(() => {
    if (!showTopBand) return;
    if (topBandScrollRef.current) {
      topBandScrollRef.current.scrollTop = 0;
    }
  }, [step, current, kind, showTopBand]);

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

    const el = topBandRef.current;
    if (!el) {
      emitPatch({ isWideDesktop: useSpread });
      return;
    }

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        emitPatch({ isWideDesktop: useSpread });
        return;
      }
      emitPatch({ isWideDesktop: useSpread, topBandHeight: Math.ceil(rect.height) + 12 });
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [useSpread, onMetricsChange]);

  return (
    <div
      ref={stageRef}
      className="pointer-events-none absolute inset-0 hidden md:block print:hidden"
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {current.mystery
          ? `${current.decade ? `${mysteryOrdinal(current.decade)} Mystery, ` : ""}${current.mystery.title}. `
          : ""}
        {current.label}. {rubricText ? `${rubricText} ` : ""}
        {current.prayer}
        {current.response ? ` ${current.response}` : ""}
      </div>

      {spread !== null ? (
        <div
          className="rosary-desktop-surface rosary-desktop-folio absolute z-10 -translate-y-1/2 print:hidden"
          data-active={showFolio ? "true" : "false"}
          aria-hidden={!showFolio}
          inert={!showFolio || undefined}
          style={{
            left: `${spread.folioLeft}px`,
            width: `${spread.folioWidth}px`,
            top: rightTopStyle,
          }}
        >
          <div
            className="rosary-folio-spine pointer-events-none absolute inset-y-2 w-px"
            style={{ left: `${spread.spineLeft - spread.folioLeft}px` }}
            aria-hidden="true"
          />
          <div className="rosary-desktop-surface-body">
            <div
              ref={folioScrollRef}
              onScroll={updateFolioFade}
              style={{ maxHeight: `calc(100dvh - ${topBarHeight + 94}px)` }}
              className={cn(
                "rosary-folio-scroll overflow-y-auto pr-1.5 office-prose text-left",
                fs,
              )}
              data-fade-top={folioFade.top ? "true" : undefined}
              data-fade-bottom={folioFade.bottom ? "true" : undefined}
            >
              <div ref={folioContentRef}>
                {current.mystery ? (
                  <div>
                    <p className="font-ui text-xs tracking-wide text-muted">
                      {current.decade ? (
                        <>
                          <span className="tracking-[0.14em] uppercase text-rubric">
                            {mysteryOrdinal(current.decade)} Mystery
                          </span>
                          <span className="mx-1.5 text-rule" aria-hidden="true">
                            ·
                          </span>
                        </>
                      ) : null}
                      <span>Fruit: {current.mystery.fruit}</span>
                    </p>
                    <h2 className="mt-1 font-display text-[1.5rem] xl:text-[1.65rem] leading-tight tracking-tight text-ink text-balance">
                      {current.mystery.title}
                    </h2>
                    <p className="mt-2 text-ink-soft italic text-[0.94em] leading-relaxed">
                      {current.mystery.verse}{" "}
                      <span className="not-italic font-ui text-xs text-muted whitespace-nowrap">
                        {current.mystery.ref}
                      </span>
                    </p>
                    <div className="my-4 h-px w-10 bg-rule/55" aria-hidden="true" />
                  </div>
                ) : null}

                <section key={`${kind}:${current.id}:${step}`} className="rosary-step-pop">
                  <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric">
                      {current.label}
                    </p>
                    <SpotDots progress={spotProgress} />
                    {rubricText && rubricText.length <= 20 ? (
                      <>
                        <span className="text-rule" aria-hidden="true">
                          ·
                        </span>
                        <span className="rubric">{rubricText}</span>
                      </>
                    ) : null}
                  </div>
                  {rubricText && rubricText.length > 20 ? (
                    <p className="rubric mb-3 text-left">{rubricText}</p>
                  ) : null}
                  <div className="space-y-3 text-left leading-[1.62]">
                    {current.prayer.split("\n\n").map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                  {current.response ? (
                    <p className="mt-2.5 italic text-ink-soft text-left">{current.response}</p>
                  ) : null}
                </section>

                <IntroNote
                  atStart={atStart}
                  kind={kind}
                  className="mt-4 pt-3.5 border-t border-rule/35 text-left leading-relaxed"
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div
        ref={topBandRef}
        style={{ top: `${topBarHeight + 8}px` }}
        data-active={showTopBand ? "true" : "false"}
        aria-hidden={!showTopBand}
        inert={!showTopBand || undefined}
        className="rosary-desktop-surface rosary-desktop-topband absolute left-1/2 -translate-x-1/2 z-10 w-[min(36rem,calc(100%-2.5rem))] print:hidden"
      >
        <div className="rosary-desktop-surface-body overflow-hidden rounded-[var(--radius-lg)] border border-rule/45 bg-paper/82 backdrop-blur-md shadow-[var(--shadow-border)]">
          <div
            ref={topBandScrollRef}
            className={cn("max-h-[30dvh] overflow-y-auto office-prose px-6 py-3.5", fs)}
          >
            <MysteryCard current={current} compact />
            <PrayerCard
              current={current}
              showRubrics={showRubrics}
              spotProgress={spotProgress}
              compactRubric
              live={false}
            />
            <IntroNote
              atStart={atStart}
              kind={kind}
              className="mt-3 pt-2.5 border-t border-rule/35"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
