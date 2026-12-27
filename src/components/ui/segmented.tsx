import { cn } from "@/lib/utils";

export type SegmentedOption<T extends string> = { id: T; label: string };

const LOOKS = {
  /** In the Settings panel. */
  panel: {
    box: "flex rounded-[var(--radius-md)] bg-paper-deep p-1 gap-1",
    button: "flex-1 min-h-11 px-2 text-sm rounded-[var(--radius-sm)] transition-colors duration-150",
  },
  /** Across a page header. */
  bar: {
    box: "flex rounded-[var(--radius-md)] bg-paper-deep p-1 gap-1",
    button: "flex-1 min-h-11 px-2 text-sm rounded-[var(--radius-sm)] font-ui uppercase tracking-wide",
  },
  /** Across a page header, for longer names. */
  "bar-small": {
    box: "flex rounded-[var(--radius-md)] bg-paper-deep p-1 gap-1",
    button: "flex-1 min-h-11 px-1 text-[0.7rem] sm:text-sm leading-tight rounded-[var(--radius-sm)] font-ui",
  },
  /** Two to a row. */
  pairs: {
    box: "grid grid-cols-2 gap-1 rounded-[var(--radius-md)] bg-paper-deep p-1",
    button: "min-h-11 px-2 text-sm rounded-[var(--radius-sm)] font-ui leading-tight",
  },
  /** In the text of the office, in one row of equal parts. */
  pill: {
    box: "grid gap-0.5 rounded-full bg-paper-deep p-1",
    button:
      "min-h-11 whitespace-nowrap rounded-full px-1 text-center font-ui text-[0.7rem] leading-none tracking-tight sm:px-3 sm:text-sm",
  },
  /** In the text of the office, each part as wide as its name. */
  "pill-loose": {
    box: "flex flex-wrap justify-center rounded-full bg-paper-deep p-1 gap-1",
    button: "min-h-11 px-4 text-sm rounded-full font-ui",
  },
} as const;

/** A choice of one from a few, side by side. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  look,
  ariaLabel,
}: {
  value: T | null;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  look: keyof typeof LOOKS;
  ariaLabel?: string;
}) {
  const { box, button } = LOOKS[look];
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={box}
      style={
        look === "pill"
          ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {options.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.id)}
            className={cn(
              button,
              active ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
