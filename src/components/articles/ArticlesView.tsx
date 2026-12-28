import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { HomiliesView } from "@/components/articles/HomiliesView";
import { ConfessionsView } from "@/components/articles/ConfessionsView";
import { ReadingsView } from "@/components/articles/ReadingsView";
import { SettingsButton } from "@/components/settings/SettingsButton";
import { PageHeader, RollupButton } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { ARTICLES, ARTICLES_PREFACE } from "@/data/articles";
import { roman } from "@/lib/office/homilies";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import type { ArticlesPane } from "@/lib/office/types";
import { triggerPagePrint } from "@/lib/print";
import { useHeaderRollup } from "@/lib/use-header-rollup";
import { cn } from "@/lib/utils";

const noop = () => {};

const PANE_LABEL: Record<ArticlesPane, string> = {
  articles: "Articles",
  homilies: "Homilies",
  confessions: "Confessions",
  readings: "Readings",
};

export function ArticlesView({
  pane,
  homilyId,
  confessionId,
  readingId,
  onOpenHomily,
  onOpenConfession,
  onOpenReading,
}: {
  pane: ArticlesPane;
  homilyId?: string | null;
  confessionId?: string | null;
  readingId?: string | null;
  onOpenHomily?: (id: string | null) => void;
  onOpenConfession?: (id: string | null) => void;
  onOpenReading?: (id: string | null) => void;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [rolledUp, toggleRollup] = useHeaderRollup("articles");

  const fs = useFontSizeClass();
  const onHomilies = pane === "homilies";
  const onConfessions = pane === "confessions";
  const onReadings = pane === "readings";
  const heading = onHomilies
    ? "Books of Homilies"
    : onConfessions
      ? "Confessions of the Reformation"
      : onReadings
        ? "Readings for the Office"
        : "Articles of Religion";
  const hasOpenItem = Boolean(homilyId || confessionId || readingId);
  const canPrint = pane === "articles" || hasOpenItem;
  const printLabel = onHomilies
    ? "Print this homily"
    : onConfessions
      ? "Print this confession"
      : onReadings
        ? "Print this reading"
        : "Print the Articles of Religion";

  return (
    <div className="min-h-dvh print:min-h-0">
      <PageHeader
        kicker="1928 Book of Common Prayer"
        title={heading}
        hideInPrint={hasOpenItem}
        rolledUp={rolledUp}
        controlsId="articles-controls"
        actions={
          <div className="flex shrink-0 items-center">
            {canPrint ? (
              <PrintButton
                label={printLabel}
                onClick={() =>
                  void triggerPagePrint(pane === "articles" ? "Articles of Religion" : heading)
                }
              />
            ) : null}
            <RollupButton
              rolledUp={rolledUp}
              onToggle={toggleRollup}
              controlsId="articles-controls"
            />
            <SettingsButton />
          </div>
        }
      >
        <div className="mx-auto max-w-3xl px-4 pb-3 grid grid-cols-4 gap-2">
          <PaneLink id="articles" to="/articles" active={pane === "articles"} />
          <PaneLink id="homilies" to="/homilies" active={onHomilies} />
          <PaneLink id="confessions" to="/confessions" active={onConfessions} />
          <PaneLink id="readings" to="/readings" active={onReadings} />
        </div>
        {pane === "articles" ? (
          <div className="mx-auto max-w-3xl px-3 pb-3 overflow-x-auto">
            <div className="flex gap-1 min-w-min">
              {ARTICLES.map((a) => (
                <a
                  key={a.n}
                  href={`#article-${a.n}`}
                  onClick={() => setActive(a.n)}
                  className={cn(
                    "min-h-11 min-w-11 shrink-0 rounded-[var(--radius-sm)] font-ui text-xs flex items-center justify-center",
                    active === a.n ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-deep",
                  )}
                >
                  {a.n}
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </PageHeader>

      {onHomilies ? (
        <HomiliesView fontClass={fs} homilyId={homilyId ?? null} onOpen={onOpenHomily ?? noop} />
      ) : onConfessions ? (
        <ConfessionsView
          fontClass={fs}
          confessionId={confessionId ?? null}
          onOpen={onOpenConfession ?? noop}
        />
      ) : onReadings ? (
        <ReadingsView fontClass={fs} readingId={readingId ?? null} onOpen={onOpenReading ?? noop} />
      ) : (
        <main className={cn("office-prose mx-auto max-w-2xl px-5 py-10 pb-32 print:py-0 print:pb-0", fs)}>
          <div className="print-keep-next">
            <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-3">
              Established 12 September 1801
            </p>
            <p className="rubric text-center mb-10">{ARTICLES_PREFACE}</p>
          </div>

          {ARTICLES.map((article) => (
            <article
              key={article.n}
              id={`article-${article.n}`}
              className="mb-12 scroll-mt-[calc(var(--page-header-h,9rem)+0.75rem)]"
            >
              <div className="print-keep-next">
                <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">
                  Article {roman(article.n)}
                </p>
                <h2 className="font-display text-2xl text-balance mb-4">{article.title}</h2>
              </div>
              {article.note && !article.paragraphs.length ? (
                <p className="italic text-ink-soft print-prose-flow">{article.note}</p>
              ) : null}
              {article.paragraphs.map((p, i) => (
                <p key={i} className={cn("mb-4 print-prose-flow", i === 0 ? "drop" : "")}>
                  {p}
                </p>
              ))}
              {article.note && article.paragraphs.length ? (
                <p className="rubric mt-4 print-keep-prev">{article.note}</p>
              ) : null}
            </article>
          ))}
        </main>
      )}
    </div>
  );
}

function PaneLink({
  id,
  to,
  active,
}: {
  id: ArticlesPane;
  to: "/articles" | "/homilies" | "/confessions" | "/readings";
  active: boolean;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "min-h-11 w-full rounded-[var(--radius-md)] font-ui text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors duration-150",
        active ? "bg-ink text-paper" : "bg-paper-deep text-ink-soft",
      )}
    >
      {PANE_LABEL[id]}
    </Link>
  );
}
