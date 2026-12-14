import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHeaderHeightVar } from "@/lib/use-header-rollup";
import { cn } from "@/lib/utils";

/** The name of the page, and what governs it. */
export function PageHeader({
  kicker,
  title,
  titleClassName,
  actions,
  sticky = true,
  rolledUp = false,
  controlsId,
  children,
}: {
  kicker: string;
  title: string;
  titleClassName?: string;
  /** Buttons beside the title. */
  actions?: ReactNode;
  /** False where the page below it scrolls by itself, or where the header may scroll away. */
  sticky?: boolean;
  /** When `controlsId` is given, rolls up `children` beneath the title row. */
  rolledUp?: boolean;
  /** Identifies the collapsible option rows for `RollupButton`. */
  controlsId?: string;
  /** Rows under the title. */
  children?: ReactNode;
}) {
  const headerRef = useRef<HTMLElement>(null);
  useHeaderHeightVar(headerRef, sticky);

  return (
    <header
      ref={headerRef}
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
      {children ? (
        controlsId ? (
          <CollapsibleControls id={controlsId} rolledUp={rolledUp}>
            {children}
          </CollapsibleControls>
        ) : (
          children
        )
      ) : null}
    </header>
  );
}

/** Quiet chevron beside Settings that rolls up or restores the header’s options. */
export function RollupButton({
  rolledUp,
  onToggle,
  controlsId,
  className,
}: {
  rolledUp: boolean;
  onToggle: () => void;
  controlsId: string;
  className?: string;
}) {
  const label = rolledUp ? "Show options" : "Hide options";
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      onClick={onToggle}
      aria-expanded={!rolledUp}
      aria-controls={controlsId}
      aria-label={label}
      title={label}
    >
      <ChevronUp
        className={cn("size-5 transition-transform duration-200", rolledUp && "rotate-180")}
      />
    </Button>
  );
}

/**
 * Smoothly rolls header option rows up and down while keeping dropdown menus unclipped
 * once open and preventing focus from entering hidden controls.
 */
export function CollapsibleControls({
  id,
  rolledUp,
  children,
}: {
  id: string;
  rolledUp: boolean;
  children: ReactNode;
}) {
  const [prevRolledUp, setPrevRolledUp] = useState(rolledUp);
  const [settledOpen, setSettledOpen] = useState(!rolledUp);
  if (prevRolledUp !== rolledUp) {
    setPrevRolledUp(rolledUp);
    setSettledOpen(false);
  }

  useEffect(() => {
    if (rolledUp) return;
    const timer = window.setTimeout(() => setSettledOpen(true), 220);
    return () => window.clearTimeout(timer);
  }, [rolledUp]);

  const overflowVisible = !rolledUp && settledOpen;

  return (
    <div
      id={id}
      aria-hidden={rolledUp || undefined}
      inert={rolledUp || undefined}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && e.propertyName === "grid-template-rows") {
          setSettledOpen(!rolledUp);
        }
      }}
      className={cn(
        "grid grid-cols-1 transition-[grid-template-rows,opacity] duration-200 ease-out",
        rolledUp
          ? "grid-rows-[0fr] opacity-0 pointer-events-none"
          : "grid-rows-[1fr] opacity-100",
      )}
    >
      <div
        className={cn(
          "min-h-0 min-w-0",
          overflowVisible ? "overflow-visible" : "overflow-hidden",
        )}
      >
        {children}
      </div>
    </div>
  );
}
