import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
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
import { overlayOpen } from "@/lib/ui-store";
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
        containerClassName="md:max-w-[44rem] md:px-8"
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
        <div className="mx-auto max-w-3xl px-4 pb-3 md:max-w-[44rem] md:px-8 md:pb-3.5">
          <div className="md:relative md:inline-flex md:max-w-full md:flex-wrap md:items-center md:gap-1.5 md:rounded-[var(--radius-md)] md:border md:border-rule/45 md:bg-paper/82 md:p-1 md:shadow-[var(--shadow-border)]">
            <div className="grid grid-cols-4 gap-2 md:flex md:items-center md:gap-0.5 md:rounded-[calc(var(--radius-md)-2px)] md:bg-paper-deep/75 md:p-0.5">
              <PaneLink id="articles" to="/articles" active={pane === "articles"} />
              <PaneLink id="homilies" to="/homilies" active={onHomilies} />
              <PaneLink id="confessions" to="/confessions" active={onConfessions} />
              <PaneLink id="readings" to="/readings" active={onReadings} />
            </div>
            {pane === "articles" ? (
              <>
                <span className="hidden md:block h-5 w-px bg-rule/50 shrink-0" aria-hidden="true" />
                <ArticleJumpMenu active={active} rolledUp={rolledUp} onSelect={setActive} />
              </>
            ) : null}
          </div>
        </div>
        {pane === "articles" ? (
          <div className="mx-auto max-w-3xl px-3 pb-3 overflow-x-auto md:hidden">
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
        <main
          className={cn(
            "office-prose mx-auto max-w-2xl px-5 py-10 pb-32 md:max-w-[44rem] md:px-8 md:pt-10 print:py-0 print:pb-0",
            fs,
          )}
        >
          <div className="print-keep-next">
            <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-3">
              Established 12 September 1801
            </p>
            <p className="rubric text-center mb-10">{ARTICLES_PREFACE}</p>
          </div>

          {ARTICLES.map((article, index) => (
            <article
              key={article.n}
              id={`article-${article.n}`}
              className={cn(
                "mb-12 scroll-mt-[calc(var(--page-header-h,9rem)+0.75rem)]",
                index > 0 && "hairline-t md:pt-10 print:pt-0",
              )}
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
        "min-h-11 w-full rounded-[var(--radius-md)] font-ui text-xs sm:text-sm flex items-center justify-center gap-2 transition-[background-color,color,box-shadow] duration-150 md:w-auto md:rounded-[var(--radius-sm)] md:px-2.5 lg:px-3 md:whitespace-nowrap",
        active
          ? "bg-ink text-paper md:bg-paper md:text-ink md:shadow-[var(--shadow-border)] md:font-medium"
          : "bg-paper-deep text-ink-soft md:bg-transparent md:text-muted md:hover:text-ink",
      )}
    >
      {PANE_LABEL[id]}
    </Link>
  );
}

function ArticleJumpMenu({
  active,
  rolledUp,
  onSelect,
}: {
  active: number | null;
  rolledUp: boolean;
  onSelect: (n: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [prevRolledUp, setPrevRolledUp] = useState(rolledUp);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);

  if (prevRolledUp !== rolledUp) {
    setPrevRolledUp(rolledUp);
    if (rolledUp) setOpen(false);
  }

  useLayoutEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    const activeEl = menu?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!menu || !activeEl) return;
    const activeTop = activeEl.getBoundingClientRect().top;
    const menuTop = menu.getBoundingClientRect().top + menu.clientTop;
    const delta = activeTop - menuTop + menu.scrollTop;
    menu.scrollTop = Math.max(0, delta - (menu.clientHeight - activeEl.offsetHeight) / 2);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (overlayOpen()) return;
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (!e.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [open]);

  const label = active !== null ? `Article ${roman(active)}` : "Article I–XXXIX";

  return (
    <div ref={wrapRef} className="hidden md:block">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((was) => !was)}
        aria-expanded={open}
        aria-controls="articles-desktop-jump"
        aria-label={
          active !== null
            ? `Jump to an article, currently Article ${roman(active)}`
            : "Jump to an article, I through XXXIX"
        }
        className="flex min-h-11 max-w-[13.5rem] items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 font-ui text-xs text-left text-ink whitespace-nowrap transition-colors duration-150 hover:bg-paper-deep/70"
      >
        <span className="truncate">{label}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-muted transition-transform duration-150",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <ul
          ref={menuRef}
          id="articles-desktop-jump"
          className="folio-scroll absolute right-0 top-full z-30 mt-2 w-[22rem] max-w-[calc(100vw-16rem)] max-h-[60dvh] overflow-y-auto rounded-[var(--radius-md)] border border-rule/75 bg-paper p-1.5 shadow-[var(--shadow-float)]"
        >
          {ARTICLES.map((a) => {
            const isCurrent = active === a.n;
            return (
              <li key={a.n}>
                <a
                  href={`#article-${a.n}`}
                  aria-current={isCurrent ? "location" : undefined}
                  onClick={() => {
                    onSelect(a.n);
                    setOpen(false);
                  }}
                  className={cn(
                    "grid grid-cols-[3rem_1fr] items-baseline content-center gap-x-2.5 rounded-[var(--radius-sm)] pl-2 pr-3 py-2 min-h-9 pointer-coarse:min-h-11 font-ui text-sm text-left transition-colors duration-150",
                    isCurrent
                      ? "bg-ink text-paper"
                      : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                  )}
                >
                  <span
                    className={cn(
                      "text-right font-ui text-xs font-medium tracking-[0.04em] uppercase",
                      isCurrent ? "text-paper/80" : "text-rubric",
                    )}
                  >
                    {roman(a.n)}
                  </span>
                  <span className="leading-snug">{a.title}</span>
                </a>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
