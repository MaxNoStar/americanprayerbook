import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The name of the page, and what governs it. */
export function PageHeader({
  kicker,
  title,
  titleClassName,
  actions,
  sticky = true,
  children,
}: {
  kicker: string;
  title: string;
  titleClassName?: string;
  /** Buttons beside the title. */
  actions?: ReactNode;
  /** False where the page below it scrolls by itself, or where the header may scroll away. */
  sticky?: boolean;
  /** Rows under the title. */
  children?: ReactNode;
}) {
  return (
    <header
      className={cn(
        "z-30 border-b border-rule/80",
        sticky ? "sticky top-0 bg-paper/90 backdrop-blur-sm" : "shrink-0 bg-paper",
      )}
    >
      <div className="mx-auto max-w-3xl px-4 py-3 flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-ui text-xs tracking-widest uppercase text-rubric">{kicker}</p>
          <h1 className={cn("font-display text-xl text-ink leading-tight", titleClassName)}>
            {title}
          </h1>
        </div>
        {actions}
      </div>
      {children}
    </header>
  );
}
