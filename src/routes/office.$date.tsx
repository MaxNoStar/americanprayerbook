import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { OfficeView } from "@/components/office/OfficeView";
import { isValidIsoDate, suggestOffice, todayIso } from "@/lib/office/today";
import { useDayRollover } from "@/lib/office/use-day-rollover";
import type { OfficeId } from "@/lib/office/types";
import { parseIsoDate } from "@/lib/utils";

type OfficeSearch = { o?: OfficeId };

export const Route = createFileRoute("/office/$date")({
  // A hand-edited or stale URL must not reach the calendar as an Invalid Date.
  beforeLoad: ({ params }) => {
    if (!isValidIsoDate(params.date)) {
      throw redirect({ to: "/office/$date", params: { date: todayIso() }, replace: true });
    }
  },
  validateSearch: (search: Record<string, unknown>): OfficeSearch => {
    const o = search.o;
    return o === "mp" || o === "ep" ? { o } : {};
  },
  component: Office,
});

function Office() {
  const { date: dateIso } = Route.useParams();
  const { o } = Route.useSearch();
  const navigate = useNavigate();

  // Stable identity: a fresh Date each render defeated OfficeView's memo and
  // made the Psalter refetch on every unrelated state change.
  const date = useMemo(() => parseIsoDate(dateIso), [dateIso]);

  // No office in the URL means "whatever suits the hour" rather than whatever
  // was last used, which used to leave mornings showing Evening Prayer.
  const office = o ?? suggestOffice();

  // Follow midnight only when the office on screen *was* today; a deliberately
  // chosen past or future day stays put.
  useDayRollover((today, previous) => {
    if (dateIso === previous) {
      void navigate({ to: "/office/$date", params: { date: today }, search: { o }, replace: true });
    }
  });

  return (
    <OfficeView
      date={date}
      office={office}
      onDateChange={(iso) =>
        void navigate({ to: "/office/$date", params: { date: iso }, search: { o: office } })
      }
      onOfficeChange={(next) =>
        void navigate({ to: "/office/$date", params: { date: dateIso }, search: { o: next } })
      }
    />
  );
}
