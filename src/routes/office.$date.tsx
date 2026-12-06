import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";
import { OfficeView } from "@/components/office/OfficeView";
import { isValidIsoDate, officeFor, officeNow, resumeTarget } from "@/lib/office/today";
import { useResume } from "@/lib/office/use-resume";
import type { OfficeId } from "@/lib/office/types";
import { parseIsoDate } from "@/lib/utils";

type OfficeSearch = { o?: OfficeId };

export const Route = createFileRoute("/office/$date")({
  // A hand-edited or stale URL must not reach the calendar as an Invalid Date.
  beforeLoad: ({ params, search }) => {
    if (!isValidIsoDate(params.date)) {
      const { date, office } = officeNow();
      throw redirect({ to: "/office/$date", params: { date }, search: { o: office }, replace: true });
    }
    // The office is always named in the URL. Left to the hour, Morning Prayer
    // open at four in the afternoon turned into Evening Prayer on the next render.
    if (!search.o) {
      throw redirect({
        to: "/office/$date",
        params: { date: params.date },
        search: { o: officeFor(params.date) },
        replace: true,
      });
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

  // beforeLoad names the office; this is only for the type.
  const office = o ?? officeFor(dateIso);

  // When this office was put on the page, to tell one that followed the clock
  // from one chosen on purpose.
  const shownAt = useRef(new Date());
  useEffect(() => {
    shownAt.current = new Date();
  }, [dateIso, office]);

  // The office on the page never changes while it is being read. Coming back
  // after an hour or more away, to the office that was the office of the hour,
  // the reader is taken to the office of the hour now. Back returns to the old one.
  useResume((awaySince, now) => {
    const shown = { date: dateIso, office };
    const target = resumeTarget(shown, { shownAt: shownAt.current, awaySince }, now);
    if (target) {
      void navigate({ to: "/office/$date", params: { date: target.date }, search: { o: target.office } });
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
