import { createFileRoute, redirect } from "@tanstack/react-router";
import { todayIso } from "@/lib/office/today";

export const Route = createFileRoute("/office/")({
  beforeLoad: () => {
    throw redirect({ to: "/office/$date", params: { date: todayIso() }, replace: true });
  },
});
