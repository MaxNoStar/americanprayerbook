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
      className={cn("min-h-11 print:hidden", className)}
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
    >
      <Play className="size-4" />
      RSVP
    </Button>
  );
}
