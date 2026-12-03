import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/lib/ui-store";

export function SettingsButton({ className }: { className?: string }) {
  const open = useUiStore((s) => s.openSettings);
  return (
    <Button variant="ghost" size="icon" className={className} onClick={open} aria-label="Settings">
      <Settings2 className="size-5" />
    </Button>
  );
}
