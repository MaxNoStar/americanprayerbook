import { createFileRoute, redirect } from "@tanstack/react-router";
import { useOfficeStore } from "@/lib/office/settings";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    // First run opens the guide; afterwards straight to today's office.
    throw redirect({
      to: useOfficeStore.getState().seenGuide ? "/office" : "/guide",
      replace: true,
    });
  },
});
