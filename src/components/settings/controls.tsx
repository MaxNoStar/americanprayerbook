import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import type { Settings } from "@/lib/office/types";
import { useSetting } from "@/lib/office/use-setting";
import { cn } from "@/lib/utils";

/** The settings whose values are of one kind: the yes-or-no ones, say. */
type SettingsOf<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];

/** A titled section of related settings. */
export function Section({
  title,
  first,
  className,
  children,
}: {
  title: string;
  first?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        first ? "pt-2" : "mt-6 border-t border-rule/70 pt-5 md:border-rule/40",
        className,
      )}
    >
      <p className="kicker mb-1">{title}</p>
      {children}
    </section>
  );
}

/** A group of settings under one name. */
export function Row({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-2 py-3", className)}>
      <div>
        <p className="font-ui text-sm font-medium text-ink">{label}</p>
        {hint ? <p className="mt-0.5 text-xs leading-snug text-muted">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** What a checkbox does, set in under it. */
export function Explain({ children }: { children: ReactNode }) {
  return <p className="-mt-1 pl-7 text-xs leading-snug text-muted">{children}</p>;
}

/** A setting that is either on or off. */
export function Check({
  name,
  className,
  children,
}: {
  name: SettingsOf<boolean>;
  className?: string;
  children: ReactNode;
}) {
  const [checked, set] = useSetting(name);
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-3 font-ui text-sm text-ink transition-colors duration-150 md:-mx-2 md:rounded-[var(--radius-sm)] md:px-2 md:hover:bg-paper-deep/40",
        className,
      )}
    >
      <input
        type="checkbox"
        className="size-4 shrink-0 accent-rubric"
        checked={checked}
        onChange={(e) => set(e.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}

/** A setting that is one of a few. */
export function Choice<K extends SettingsOf<string>>({
  name,
  options,
  ariaLabel,
}: {
  name: K;
  options: readonly SegmentedOption<Settings[K]>[];
  ariaLabel?: string;
}) {
  const [value, set] = useSetting(name);
  return (
    <Segmented
      look="panel"
      value={value}
      options={options}
      onChange={set}
      ariaLabel={ariaLabel}
    />
  );
}

/** A collapsible panel for secondary or advanced settings. */
export function Disclosure({
  label,
  summary,
  badge,
  leading,
  defaultOpen = false,
  className,
  children,
}: {
  label: string;
  summary?: string;
  badge?: string;
  leading?: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();

  return (
    <div
      className={cn(
        "mt-2 rounded-[var(--radius-md)] border border-rule/80 bg-paper-deep/45 md:border-rule/45 md:bg-paper-deep/35",
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((was) => !was)}
        className={cn(
          "flex min-h-11 w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors duration-150 md:rounded-[var(--radius-md)] md:hover:bg-paper-deep/50",
          open && "md:rounded-b-none",
        )}
      >
        {leading ? <span className="shrink-0">{leading}</span> : null}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-ui text-sm font-medium text-ink">{label}</span>
            {badge ? (
              <span className="rounded-full border border-rubric/30 bg-rubric/10 px-2 py-0.5 font-ui text-[0.65rem] font-medium uppercase tracking-[0.1em] text-rubric">
                {badge}
              </span>
            ) : null}
          </span>
          {summary ? (
            <span className="mt-0.5 block font-ui text-xs leading-snug text-muted">{summary}</span>
          ) : null}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted transition-transform duration-150",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>
      {open ? (
        <div id={id} className="border-t border-rule/60 px-3.5 pb-3.5 pt-2 md:border-rule/35">
          {children}
        </div>
      ) : null}
    </div>
  );
}
