import { createFileRoute, redirect } from "@tanstack/react-router";
import { officeNow } from "@/lib/office/today";

// The Office tab, and Today: the office of the hour, named in the URL so that it
// stays the same office however long it is open.
export const Route = createFileRoute("/office/")({
  beforeLoad: () => {
    const { date, office } = officeNow();
    throw redirect({ to: "/office/$date", params: { date }, search: { o: office }, replace: true });
  },
});
