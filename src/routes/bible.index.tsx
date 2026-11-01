import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { BibleView } from "@/components/bible/BibleView";
import { isValidIsoDate, todayIso } from "@/lib/office/today";
import { parseIsoDate } from "@/lib/utils";

export const Route = createFileRoute("/bible/")({
  validateSearch: (search: Record<string, unknown>) => ({
    date: typeof search.date === "string" && isValidIsoDate(search.date) ? search.date : undefined,
  }),
  component: Lessons,
});

function Lessons() {
  const { date } = Route.useSearch();
  const navigate = useNavigate();
  const iso = date ?? todayIso();
  const lessonsDate = useMemo(() => parseIsoDate(iso), [iso]);

  return (
    <BibleView
      pane="lessons"
      bookId="gen"
      chapter={1}
      lessonsDate={lessonsDate}
      onDateChange={(next) => void navigate({ to: "/bible", search: { date: next } })}
      onPaneChange={(pane) =>
        void (pane === "browse"
          ? navigate({ to: "/bible/$book/$chapter", params: { book: "gen", chapter: "1" } })
          : navigate({ to: "/bible", search: { date } }))
      }
      onPlaceChange={(book, chapter) =>
        void navigate({
          to: "/bible/$book/$chapter",
          params: { book, chapter: String(chapter) },
        })
      }
    />
  );
}
