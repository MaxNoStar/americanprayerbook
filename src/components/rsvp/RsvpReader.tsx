import { useEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Pause, Play, StepBack, StepForward, Undo2, X } from "lucide-react";
import {
  clampWpm,
  nextVerseIndex,
  prevVerseIndex,
  splitOrp,
  tokenizeVerses,
  wordDelayMs,
  type RsvpTheme,
  type RsvpWord,
} from "@/lib/office/rsvp";
import { useReturnFocus } from "@/components/ui/use-return-focus";
import { useOfficeStore } from "@/lib/office/settings";
import { useUiStore, type RsvpTarget } from "@/lib/ui-store";
import { cn } from "@/lib/utils";

const THEMES: { id: RsvpTheme; label: string }[] = [
  { id: "parchment", label: "Parchment" },
  { id: "night", label: "Night" },
  { id: "lamp", label: "Lamp" },
];

const SPEEDS = [200, 300, 400, 500];

function defaultPlace(word: RsvpWord): string {
  return `v. ${word.verse}`;
}

/** The reader, laid over the whole page while there is something to read. Mounted once, at the root. */
export function RsvpOverlay() {
  const target = useUiStore((s) => s.rsvpTarget);
  const close = useUiStore((s) => s.closeRsvp);
  return target ? <RsvpReader target={target} onClose={close} /> : null;
}

function RsvpReader({ target, onClose }: { target: RsvpTarget; onClose: () => void }) {
  const { title, subtitle, verses, placeLabel } = target;
  const rsvpWpm = useOfficeStore((s) => s.rsvpWpm);
  const theme = useOfficeStore((s) => s.rsvpTheme);
  const patch = useOfficeStore((s) => s.patch);
  const words = useMemo(() => tokenizeVerses(verses), [verses]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | null>(null);
  const scrubbing = useRef(false);
  const resumeAfterScrub = useRef(false);
  const { remember, restore } = useReturnFocus();

  const wpm = clampWpm(rsvpWpm);
  const safeIndex = words.length ? Math.min(index, words.length - 1) : 0;
  const word = words[safeIndex];
  const bits = word ? splitOrp(word) : { before: "", orp: "", after: "" };
  const atEnd = words.length > 0 && safeIndex >= words.length - 1;
  const maxIndex = Math.max(0, words.length - 1);
  const progressPct = maxIndex === 0 ? (words.length ? 100 : 0) : (safeIndex / maxIndex) * 100;
  const prevVerse = prevVerseIndex(words, safeIndex);
  const nextVerse = nextVerseIndex(words, safeIndex);
  const canPrevVerse = prevVerse < safeIndex;
  const canNextVerse = nextVerse > safeIndex;
  const place = word ? (placeLabel ?? defaultPlace)(word) : "";

  useEffect(() => {
    if (!playing || !word || atEnd || scrubbing.current) {
      if (atEnd) setPlaying(false);
      return;
    }
    timer.current = window.setTimeout(() => {
      setIndex((i) => Math.min(words.length - 1, i + 1));
    }, wordDelayMs(word, wpm));
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [playing, index, word, wpm, words.length, atEnd]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setIndex((i) => Math.min(words.length - 1, i + 1));
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setPlaying(false);
        setIndex((i) => Math.max(0, i - 1));
      }
      if (e.key === "Home") {
        e.preventDefault();
        setIndex(0);
        setPlaying(false);
      }
      if (e.key === "PageUp") {
        e.preventDefault();
        setIndex(prevVerseIndex(words, safeIndex));
      }
      if (e.key === "PageDown") {
        e.preventDefault();
        setIndex(nextVerseIndex(words, safeIndex));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [words, safeIndex]);

  function beginScrub() {
    if (!scrubbing.current) {
      resumeAfterScrub.current = playing;
      scrubbing.current = true;
      setPlaying(false);
    }
  }

  function moveScrub(next: number) {
    if (!Number.isFinite(next)) return;
    setIndex(Math.min(maxIndex, Math.max(0, Math.round(next))));
  }

  function endScrub() {
    if (!scrubbing.current) return;
    scrubbing.current = false;
    if (resumeAfterScrub.current) setPlaying(true);
    resumeAfterScrub.current = false;
  }

  useEffect(() => {
    const up = () => {
      if (!scrubbing.current) return;
      scrubbing.current = false;
      if (resumeAfterScrub.current) setPlaying(true);
      resumeAfterScrub.current = false;
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  const playLabel = playing ? "Pause RSVP" : atEnd ? "Play again" : "Play RSVP";

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        {/* Nothing to see: it keeps the page behind from scrolling. */}
        <Dialog.Overlay />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn("rsvp-overlay z-[80] outline-none", `rsvp-${theme}`)}
          // The keys are the reader's own, so no button in it should have them.
          onOpenAutoFocus={(e) => {
            remember();
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          onCloseAutoFocus={restore}
        >
          <header className="shrink-0 px-4 py-3 flex items-center gap-2 md:mx-auto md:w-full md:max-w-3xl md:px-6 md:pt-5">
            <div className="flex-1 min-w-0">
              <p className="font-ui text-xs tracking-widest uppercase opacity-70">{subtitle}</p>
              <Dialog.Title className="font-display text-lg leading-tight truncate md:text-xl md:font-medium md:tracking-tight">
                {title}
              </Dialog.Title>
            </div>
            <button type="button" className="rsvp-icon-btn" onClick={onClose} aria-label="Close RSVP">
              <X className="size-5" />
            </button>
          </header>

          <button
            type="button"
            className="rsvp-stage"
            onClick={() => setPlaying((p) => !p)}
            aria-label="RSVP stage, tap to play or pause"
          >
            <div className="rsvp-guide">
              <span className="rsvp-guide-line rsvp-guide-line-n" aria-hidden />
              {word ? (
                <p className="rsvp-word">
                  <span className="rsvp-before">{bits.before}</span>
                  <span className="rsvp-orp">{bits.orp}</span>
                  <span className="rsvp-after">{bits.after}</span>
                </p>
              ) : (
                <p className="font-ui text-sm opacity-70">No words to read.</p>
              )}
              <span className="rsvp-guide-line rsvp-guide-line-s" aria-hidden />
            </div>
            <p className="rsvp-meta">
              {place}
              {atEnd && words.length ? " · End" : playing ? "" : " · tap to play"}
            </p>
          </button>

          <footer className="shrink-0 px-4 pb-6 pt-1 flex flex-col gap-3 md:mx-auto md:w-full md:max-w-xl md:px-6 md:pb-8">
            <div className="rsvp-scrub-wrap">
              <div className="flex items-baseline justify-between font-ui text-xs opacity-70 mb-0.5">
                <span>{place || "—"}</span>
                <span className="tabular-nums">
                  {words.length ? `${safeIndex + 1} / ${words.length}` : "0 / 0"}
                </span>
              </div>
              <input
                type="range"
                className="rsvp-scrub"
                min={0}
                max={maxIndex}
                step={1}
                value={safeIndex}
                disabled={!words.length}
                aria-label="Reading position"
                aria-valuemin={0}
                aria-valuemax={maxIndex}
                aria-valuenow={safeIndex}
                aria-valuetext={
                  word
                    ? `${place}, word ${safeIndex + 1} of ${words.length}`
                    : "No words"
                }
                style={{ ["--rsvp-pct" as string]: `${progressPct}%` }}
                onPointerDown={beginScrub}
                onPointerUp={endScrub}
                onPointerCancel={endScrub}
                onChange={(e) => moveScrub(Number(e.target.value))}
              />
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                className="rsvp-icon-btn"
                aria-label="Restart from beginning"
                disabled={!words.length || safeIndex === 0}
                onClick={() => {
                  setIndex(0);
                  setPlaying(false);
                }}
              >
                <Undo2 className="size-5" />
              </button>
              <button
                type="button"
                className="rsvp-icon-btn"
                aria-label="Previous section"
                disabled={!canPrevVerse}
                onClick={() => setIndex(prevVerse)}
              >
                <StepBack className="size-5" />
              </button>
              <button
                type="button"
                className="rsvp-play"
                aria-label={playLabel}
                onClick={() => {
                  if (atEnd) {
                    setIndex(0);
                    setPlaying(true);
                  } else setPlaying((p) => !p);
                }}
              >
                {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
                {playing ? "Pause" : atEnd ? "Again" : "Play"}
              </button>
              <button
                type="button"
                className="rsvp-icon-btn"
                aria-label="Next section"
                disabled={!canNextVerse}
                onClick={() => setIndex(nextVerse)}
              >
                <StepForward className="size-5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 md:grid md:grid-cols-[1.15fr_1fr] md:items-start md:gap-3">
              <div className="flex flex-col gap-3 md:gap-1.5">
                <div className="rsvp-well" role="group" aria-label="Reading speed">
                  {SPEEDS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => patch({ rsvpWpm: n })}
                      className={cn("rsvp-chip tabular-nums", wpm === n && "rsvp-chip-on")}
                      aria-pressed={wpm === n}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <p className="text-center font-ui text-xs tabular-nums opacity-70">
                  {wpm} words a minute
                </p>
              </div>

              <div className="rsvp-well" role="group" aria-label="Reading theme">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => patch({ rsvpTheme: t.id })}
                    className={cn("rsvp-chip", theme === t.id && "rsvp-chip-on")}
                    aria-pressed={theme === t.id}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
