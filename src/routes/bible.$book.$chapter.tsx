import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { BibleView } from "@/components/bible/BibleView";
import { todayIso } from "@/lib/office/today";
import { parseIsoDate } from "@/lib/utils";

export const Route = createFileRoute("/bible/$book/$chapter")({ component: Browse });

function Browse() {
  const { book, chapter } = Route.useParams();
  const navigate = useNavigate();
  const lessonsDate = useMemo(() => parseIsoDate(todayIso()), []);

  // resolvePlace clamps anything out of range once the manifest arrives.
  const chapterNumber = Number.parseInt(chapter, 10);

  return (
    <BibleView
      pane="browse"
      bookId={book}
      chapter={Number.isFinite(chapterNumber) && chapterNumber > 0 ? chapterNumber : 1}
      lessonsDate={lessonsDate}
      onDateChange={(next) => void navigate({ to: "/bible", search: { date: next } })}
      onPaneChange={(pane) =>
        void (pane === "lessons" ? navigate({ to: "/bible", search: { date: undefined } }) : undefined)
      }
      onPlaceChange={(nextBook, nextChapter) =>
        void navigate({
          to: "/bible/$book/$chapter",
          params: { book: nextBook, chapter: String(nextChapter) },
          replace: true,
        })
      }
    />
  );
}
