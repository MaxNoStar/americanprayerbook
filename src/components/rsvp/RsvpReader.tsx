import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pause, Play, StepBack, StepForward, Undo2, X } from "lucide-react";
import type { LoadedVerse } from "@/lib/office/bible";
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
import { useOfficeStore } from "@/lib/office/settings";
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

export function RsvpReader({
  open,
  onClose,
  title,
  subtitle,
  verses,
  placeLabel,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  verses: LoadedVerse[];
  placeLabel?: (word: RsvpWord) => string;
}) {
  const store = useOfficeStore();
  const words = useMemo(() => tokenizeVerses(verses), [verses]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | null>(null);
  const scrubbing = useRef(false);
  const resumeAfterScrub = useRef(false);

  const wpm = clampWpm(store.rsvpWpm ?? 300);
  const theme = store.rsvpTheme ?? "parchment";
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
    store.setRsvpOpen(open);
    return () => {
      if (open) store.setRsvpOpen(false);
    };
    // Intentionally only when this overlay mounts/unmounts or `open` flips.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setIndex(0);
    setPlaying(false);
    scrubbing.current = false;
    resumeAfterScrub.current = false;
  }, [open, verses]);

  useEffect(() => {
    if (!open || !playing || !word || atEnd || scrubbing.current) {
      if (atEnd) setPlaying(false);
      return;
    }
    timer.current = window.setTimeout(() => {
      setIndex((i) => Math.min(words.length - 1, i + 1));
    }, wordDelayMs(word, wpm));
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [open, playing, index, word, wpm, words.length, atEnd]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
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
  }, [open, onClose, words, safeIndex]);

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
    if (!open) return;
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
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const playLabel = playing ? "Pause RSVP" : atEnd ? "Play again" : "Play RSVP";

  const ui = (
    <div
      className={cn("rsvp-overlay z-[80]", `rsvp-${theme}`)}
      role="dialog"
      aria-modal="true"
      aria-label="RSVP reader"
    >
      <header className="shrink-0 px-4 py-3 flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-ui text-xs tracking-widest uppercase opacity-70">{subtitle ?? "RSVP"}</p>
          <h2 className="font-display text-lg leading-tight truncate">{title}</h2>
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

      <footer className="shrink-0 px-4 pb-6 pt-1 flex flex-col gap-3">
        <div className="rsvp-scrub-wrap">
          <div className="flex items-baseline justify-between font-ui text-xs opacity-70 mb-0.5">
            <span>{place || "—"}</span>
            <span>{words.length ? `${safeIndex + 1} / ${words.length}` : "0 / 0"}</span>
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
            onInput={(e) => moveScrub(Number((e.target as HTMLInputElement).value))}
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

        <div className="rsvp-well" role="group" aria-label="Reading speed">
          {SPEEDS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => store.patch({ rsvpWpm: n })}
              className={cn("rsvp-chip", wpm === n && "rsvp-chip-on")}
              aria-pressed={wpm === n}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="text-center font-ui text-xs opacity-70">{wpm} words a minute</p>

        <div className="rsvp-well" role="group" aria-label="Reading theme">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => store.patch({ rsvpTheme: t.id })}
              className={cn("rsvp-chip", theme === t.id && "rsvp-chip-on")}
              aria-pressed={theme === t.id}
            >
              {t.label}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );

  return createPortal(ui, document.body);
}
