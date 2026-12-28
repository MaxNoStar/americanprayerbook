import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PrintButton({
  onClick,
  label = "Print",
  disabled = false,
  className,
}: {
  onClick: () => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("print:hidden", className)}
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      <Printer className="size-5" aria-hidden />
    </Button>
  );
}
