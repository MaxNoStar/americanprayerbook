import { useEffect, useState } from "react";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HomiliesView } from "@/components/articles/HomiliesView";
import { ConfessionsView } from "@/components/articles/ConfessionsView";
import { SettingsPanel } from "@/components/office/SettingsPanel";
import { ARTICLES, ARTICLES_PREFACE } from "@/data/articles";
import { roman } from "@/lib/office/homilies";
import { useOfficeStore } from "@/lib/office/settings";
import type { ArticlesPane } from "@/lib/office/types";
import { cn } from "@/lib/utils";

export function ArticlesView() {
  const fontSize = useOfficeStore((s) => s.fontSize);
  const pane = useOfficeStore((s) => s.articlesPane);
  const setPane = useOfficeStore((s) => s.setArticlesPane);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    void useOfficeStore.persist.rehydrate();
  }, []);

  const fs = fontSize === "sm" ? "fs-sm" : fontSize === "lg" ? "fs-lg" : "";
  const onHomilies = pane === "homilies";
  const onConfessions = pane === "confessions";
  const heading = onHomilies
    ? "Books of Homilies"
    : onConfessions
      ? "Confessions of the Reformation"
      : "Articles of Religion";

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-rule/80 bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto max-w-3xl px-4 py-3 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-ui text-xs tracking-widest uppercase text-rubric">1928 Book of Common Prayer</p>
            <h1 className="font-display text-xl text-ink leading-tight">
              {heading}
            </h1>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setSettingsOpen(true)} aria-label="Settings">
            <Settings2 className="size-5" />
          </Button>
        </div>
        <div className="mx-auto max-w-3xl px-4 pb-3 grid grid-cols-3 gap-2">
          <PaneToggle id="articles" active={pane === "articles"} onClick={() => setPane("articles")} />
          <PaneToggle id="homilies" active={onHomilies} onClick={() => setPane("homilies")} />
          <PaneToggle id="confessions" active={onConfessions} onClick={() => setPane("confessions")} />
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
      </header>

      {onHomilies ? (
        <HomiliesView fontClass={fs} />
      ) : onConfessions ? (
        <ConfessionsView fontClass={fs} />
      ) : (
        <main className={cn("office-prose mx-auto max-w-2xl px-5 py-10 pb-32", fs)}>
          <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-3">
            Established 12 September 1801
          </p>
          <p className="rubric text-center mb-10">{ARTICLES_PREFACE}</p>

          {ARTICLES.map((article) => (
            <article key={article.n} id={`article-${article.n}`} className="mb-12 scroll-mt-36">
              <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">
                Article {roman(article.n)}
              </p>
              <h2 className="font-display text-2xl text-balance mb-4">{article.title}</h2>
              {article.note && !article.paragraphs.length ? <p className="italic text-ink-soft">{article.note}</p> : null}
              {article.paragraphs.map((p, i) => (
                <p key={i} className={cn("mb-4", i === 0 ? "drop" : "")}>
                  {p}
                </p>
              ))}
              {article.note && article.paragraphs.length ? (
                <p className="rubric mt-4">{article.note}</p>
              ) : null}
            </article>
          ))}
        </main>
      )}

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

function PaneToggle({
  id,
  active,
  onClick,
}: {
  id: ArticlesPane;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "min-h-11 w-full rounded-[var(--radius-md)] font-ui text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors duration-150",
        active ? "bg-ink text-paper" : "bg-paper-deep text-ink-soft",
      )}
    >
      {id === "articles" ? "Articles" : id === "homilies" ? "Homilies" : "Confessions"}
    </button>
  );
}
