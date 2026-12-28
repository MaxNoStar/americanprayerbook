import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { ChevronDown, ChevronLeft, Search, Sunrise, Sunset, X } from "lucide-react";
import { SettingsButton } from "@/components/settings/SettingsButton";
import { PageHeader } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { hymnFor, HYMNAL_SECTION_ITEMS, HYMNS } from "@/data/hymnal";
import { devotionalOn } from "@/data/sanctorale";
import { liturgicalDay } from "@/lib/office/calendar";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import { useSetting } from "@/lib/office/use-setting";
import { triggerPagePrint } from "@/lib/print";
import { overlayOpen } from "@/lib/ui-store";
import { cn } from "@/lib/utils";
import { HymnText } from "./HymnText";

export function HymnalView({
  date,
  openNumber,
  onOpen,
}: {
  date: Date;
  openNumber: string | null;
  onOpen: (number: string | null) => void;
}) {
  const hymnsOn = useOfficeStore((s) => s.hymns);
  const devotional = useOfficeStore((s) => s.devotionalKalendar);
  const [prayerBook] = useSetting("prayerBook");
  const [query, setQuery] = useState("");
  const [section, setSection] = useState(HYMNAL_SECTION_ITEMS[0]?.name ?? "Morning");

  const day = liturgicalDay(date, prayerBook);
  const devotion = devotional ? devotionalOn(date.getMonth() + 1, date.getDate()) : null;
  const morning = hymnsOn ? hymnFor(date, "mp", day, devotion) : null;
  const evening = hymnsOn ? hymnFor(date, "ep", day, devotion) : null;

  const q = query.trim().toLowerCase();
  const listed = useMemo(() => {
    if (q) {
      return HYMNS.filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.n === q ||
          h.author.toLowerCase().includes(q) ||
          h.section.toLowerCase().includes(q),
      ).slice(0, 40);
    }
    return HYMNS.filter((h) => h.section === section);
  }, [q, section]);

  const opened = openNumber ? (HYMNS.find((h) => h.n === openNumber) ?? null) : null;
  const fs = useFontSizeClass();

  return (
    <div className="min-h-dvh print:min-h-0">
      <PageHeader
        kicker="Protestant Episcopal Church"
        title="The Hymnal, 1916"
        titleClassName="text-2xl leading-tight"
        containerClassName="md:max-w-[44rem] md:px-8"
        actions={
          <div className="flex shrink-0 items-center md:gap-0.5">
            {opened ? (
              <PrintButton
                label={`Print Hymn ${opened.n}`}
                onClick={() => void triggerPagePrint(`Hymn ${opened.n} — ${opened.title}`)}
              />
            ) : null}
            <SettingsButton />
          </div>
        }
      />
      <main
        className={cn(
          "office-prose mx-auto max-w-3xl px-4 pb-28 pt-4 md:max-w-[44rem] md:px-8 md:pt-8 print:pb-0 print:pt-0",
          fs,
        )}
      >
        {opened ? (
          <>
            <button
              type="button"
              onClick={() => onOpen(null)}
              className="inline-flex min-h-11 items-center gap-1.5 font-ui text-sm text-rubric transition-colors md:-ml-3 md:rounded-full md:px-3 md:hover:bg-paper-deep/55 print:hidden"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              Back to the list
            </button>
            <HymnText hymn={opened} />
          </>
        ) : (
          <>
            {morning && evening ? (
              <div className="mb-6 grid gap-2 md:grid-cols-2 md:gap-0 md:overflow-hidden md:rounded-[var(--radius-lg)] md:border md:border-rule/45 md:bg-paper/60">
                <Appointed
                  office="mp"
                  label="Morning Prayer"
                  n={morning.n}
                  title={morning.title}
                  onOpen={onOpen}
                  className="hairline-r"
                />
                <Appointed
                  office="ep"
                  label="Evening Prayer"
                  n={evening.n}
                  title={evening.title}
                  onOpen={onOpen}
                />
              </div>
            ) : (
              <p className="mb-4 text-sm text-ink-soft">
                Hymns are turned off in the office right now, but you can still read the full hymnal
                here.
              </p>
            )}
            <div className="mb-3 flex flex-col gap-3 md:mb-6 md:flex-row md:items-center md:gap-2.5 print:hidden">
              <div className="relative md:min-w-0 md:flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search the hymnal"
                  placeholder="Search the first line, or a name"
                  className="min-h-11 w-full rounded-[var(--radius-md)] border border-rule bg-paper-deep py-2 pl-10 pr-11 font-ui text-sm text-ink placeholder:text-muted transition-colors [&::-webkit-search-cancel-button]:appearance-none md:rounded-full md:border-rule/45 md:bg-paper/75 md:hover:border-rule/75 md:focus:border-rule"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="absolute right-0 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-[var(--radius-md)] text-muted transition-colors hover:text-ink md:rounded-full"
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>
              {q ? null : <HymnalSectionMenu section={section} onSelect={setSection} />}
            </div>
            <ul className="divide-y divide-rule/70 md:divide-rule/30">
              {listed.map((h) => (
                <li key={h.n}>
                  <button
                    type="button"
                    onClick={() => onOpen(h.n)}
                    className="flex min-h-11 w-full items-baseline gap-3 py-3 text-left transition-colors md:-mx-3 md:w-[calc(100%+1.5rem)] md:rounded-[var(--radius-md)] md:px-3 md:hover:bg-paper-deep/45"
                  >
                    <span className="w-10 shrink-0 font-ui text-xs tabular-nums text-rubric">
                      {h.n}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg leading-tight">{h.title}</span>
                      {q ? <span className="text-xs text-muted">{h.section}</span> : null}
                    </span>
                    {h.author || h.tune ? (
                      <span className="hidden max-w-[12rem] shrink-0 truncate text-right font-ui text-xs text-muted md:inline lg:max-w-[16rem]">
                        {h.author || h.tune}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
            {listed.length === 0 ? <p className="text-sm text-muted">No hymn by that name.</p> : null}
          </>
        )}
      </main>
    </div>
  );
}

function Appointed({
  office,
  label,
  n,
  title,
  onOpen,
  className,
}: {
  office: "mp" | "ep";
  label: string;
  n: string;
  title: string;
  onOpen: (n: string) => void;
  className?: string;
}) {
  const Icon = office === "mp" ? Sunrise : Sunset;
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={cn(
        "rounded-[var(--radius-md)] border border-rule bg-paper-deep/70 px-3 py-2 text-left transition-colors md:flex md:flex-col md:justify-start md:rounded-none md:border-0 md:bg-transparent md:px-5 md:py-4 md:hover:bg-paper-deep/45 md:focus-visible:-outline-offset-2",
        className,
      )}
    >
      <span className="block font-ui text-[0.65rem] uppercase tracking-[0.14em] text-rubric md:flex md:items-center md:gap-1.5">
        <Icon className="hidden size-3.5 shrink-0 opacity-80 md:inline" aria-hidden="true" />
        <span>{label}</span>
      </span>
      <span className="font-display text-lg leading-tight md:mt-1 md:block">
        <span className="tabular-nums">{n}.</span> {title}
      </span>
    </button>
  );
}

function HymnalSectionMenu({
  section,
  onSelect,
}: {
  section: string;
  onSelect: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);
  const focusActiveOnOpenRef = useRef(false);

  useLayoutEffect(() => {
    if (!open) return;
    const shouldFocus = focusActiveOnOpenRef.current;
    focusActiveOnOpenRef.current = false;
    const menu = menuRef.current;
    if (!menu) return;
    const activeEl = menu.querySelector<HTMLElement>('[aria-current="true"]');
    if (activeEl) {
      const activeTop = activeEl.getBoundingClientRect().top;
      const menuTop = menu.getBoundingClientRect().top + menu.clientTop;
      const delta = activeTop - menuTop + menu.scrollTop;
      menu.scrollTop = Math.max(0, delta - (menu.clientHeight - activeEl.offsetHeight) / 2);
    }
    if (shouldFocus) {
      (activeEl ?? menu.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });
    }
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

  const handleTriggerKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      focusActiveOnOpenRef.current = true;
      setOpen(true);
      return;
    }
    if (open && e.key === "ArrowDown") {
      e.preventDefault();
      const menu = menuRef.current;
      const target =
        menu?.querySelector<HTMLElement>('[aria-current="true"]') ??
        menu?.querySelector<HTMLElement>("button");
      target?.focus({ preventScroll: true });
    }
  };

  const handleMenuKeyDown = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") {
      return;
    }
    const buttons = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [],
    );
    if (!buttons.length) return;
    e.preventDefault();
    const index = buttons.findIndex((b) => b === document.activeElement);
    let next = index;
    if (e.key === "ArrowDown") {
      next = index === -1 ? 0 : Math.min(buttons.length - 1, index + 1);
    } else if (e.key === "ArrowUp") {
      next = index === -1 ? buttons.length - 1 : Math.max(0, index - 1);
    } else if (e.key === "Home") {
      next = 0;
    } else if (e.key === "End") {
      next = buttons.length - 1;
    }
    buttons[next]?.focus();
  };

  return (
    <div ref={wrapRef} className="relative w-full md:w-48 md:shrink-0 lg:w-60">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((was) => !was)}
        onKeyDown={handleTriggerKeyDown}
        aria-expanded={open}
        aria-controls="hymnal-section-menu"
        aria-label={`Hymnal section, currently ${section}`}
        className={cn(
          "flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border border-rule bg-paper px-3 py-2 font-ui text-sm text-left text-ink transition-colors duration-150 hover:bg-paper-deep/55 md:border-rule/45 md:bg-paper/75 md:hover:border-rule/75 md:hover:bg-paper-deep/55",
          open && "border-rule/75 bg-paper-deep/55 md:border-rule/75 md:bg-paper-deep/55",
        )}
      >
        <span className="truncate">{section}</span>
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
          id="hymnal-section-menu"
          onKeyDown={handleMenuKeyDown}
          className="folio-scroll absolute inset-x-0 top-full z-20 mt-1.5 max-h-[60dvh] overflow-y-auto rounded-[var(--radius-md)] border border-rule/75 bg-paper p-1.5 shadow-[var(--shadow-float)] md:left-auto md:right-0 md:mt-2 md:w-[22rem] md:max-w-[calc(100vw-16rem)]"
        >
          {HYMNAL_SECTION_ITEMS.map((item) => {
            const isCurrent = item.name === section;
            return (
              <li key={item.name}>
                <button
                  type="button"
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => {
                    onSelect(item.name);
                    setOpen(false);
                    triggerRef.current?.focus({ preventScroll: true });
                  }}
                  className={cn(
                    "grid w-full grid-cols-[3.75rem_1fr] items-baseline content-center gap-x-2.5 rounded-[var(--radius-sm)] pl-2 pr-3 py-2 min-h-9 pointer-coarse:min-h-11 font-ui text-sm text-left transition-colors duration-150",
                    isCurrent
                      ? "bg-ink text-paper"
                      : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                  )}
                >
                  <span
                    className={cn(
                      "text-right font-ui text-xs font-medium tabular-nums whitespace-nowrap",
                      isCurrent ? "text-paper/80" : "text-rubric",
                    )}
                  >
                    {item.range}
                  </span>
                  <span className="leading-snug">{item.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
