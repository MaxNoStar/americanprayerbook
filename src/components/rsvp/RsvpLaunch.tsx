import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function RsvpLaunch({
  disabled,
  onClick,
  className,
}: {
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button variant="outline" className={cn("min-h-11", className)} disabled={disabled} onClick={onClick}>
      <Play className="size-4" />
      RSVP
    </Button>
  );
}