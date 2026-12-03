import type { ReactNode } from "react";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import type { Settings } from "@/lib/office/types";
import { useSetting } from "@/lib/office/use-setting";
import { cn } from "@/lib/utils";

/** The settings whose values are of one kind: the yes-or-no ones, say. */
type SettingsOf<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];

/** A group of settings under one name. */
export function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 py-4 border-b border-rule/70">
      <div>
        <p className="font-ui text-sm font-medium text-ink">{label}</p>
        {hint ? <p className="text-xs text-muted mt-0.5 leading-snug">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** What a checkbox does, set in under it. */
export function Explain({ children }: { children: ReactNode }) {
  return <p className="pl-7 text-xs leading-snug text-ink-soft">{children}</p>;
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
    <label className={cn("flex items-center gap-3 min-h-11 text-sm", className)}>
      <input
        type="checkbox"
        className="size-4 accent-rubric"
        checked={checked}
        onChange={(e) => set(e.target.checked)}
      />
      {children}
    </label>
  );
}

/** A setting that is one of a few. */
export function Choice<K extends SettingsOf<string>>({
  name,
  options,
}: {
  name: K;
  options: readonly SegmentedOption<Settings[K]>[];
}) {
  const [value, set] = useSetting(name);
  return <Segmented look="panel" value={value} options={options} onChange={set} />;
}
