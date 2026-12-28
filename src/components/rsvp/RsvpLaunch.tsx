import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function RsvpLaunch({
  disabled,
  onClick,
  className,
  label,
}: {
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  /** What is read, for a screen reader, where a page has more than one of these. */
  label?: string;
}) {
  return (
    <Button
      variant="outline"
      className={cn(
        "min-h-11 rounded-full border-rule/50 bg-paper/80 px-3.5 text-xs tracking-wide hover:bg-paper-deep/65 md:bg-paper/75 md:backdrop-blur-sm print:hidden",
        className,
      )}
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
    >
      <Play className="size-3.5 text-rubric" />
      RSVP
    </Button>
  );
}
