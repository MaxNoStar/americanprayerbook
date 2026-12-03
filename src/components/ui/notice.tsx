import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A line standing where content should be: loading, not found, or not loaded. */
export function Notice({ failed, children }: { failed?: boolean; children: ReactNode }) {
  return (
    <p
      role={failed ? "status" : undefined}
      className={cn("text-center font-ui text-sm", failed ? "text-rubric" : "text-muted")}
    >
      {children}
    </p>
  );
}
