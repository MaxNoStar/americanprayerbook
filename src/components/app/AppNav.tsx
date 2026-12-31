import { Link, useRouterState } from "@tanstack/react-router";
import { BookOpen, BookText, CircleDot, Lamp, Music, ScrollText } from "lucide-react";
import { useOfficeStore } from "@/lib/office/settings";
import { useUiStore } from "@/lib/ui-store";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/office", label: "Office", icon: BookOpen },
  { to: "/bible", label: "Bible", icon: BookText },
  { to: "/rosary", label: "Rosary", icon: CircleDot },
  { to: "/hymnal", label: "Hymns", icon: Music },
  { to: "/articles", label: "Articles", icon: ScrollText },
  { to: "/guide", label: "Guide", icon: Lamp },
] as const;

function isNavActive(to: (typeof NAV)[number]["to"], routeId: string): boolean {
  if (to === "/articles") {
    return (
      routeId.startsWith("/articles") ||
      routeId.startsWith("/homilies") ||
      routeId.startsWith("/confessions") ||
      routeId.startsWith("/readings")
    );
  }
  return routeId.startsWith(to);
}

/**
 * A tab bar on a phone, a left rail on a laptop. The app was built mobile-only,
 * so on a wide screen it was a phone column stranded in empty parchment with a
 * 1280px-wide tab bar across the bottom.
 */
export function AppNav() {
  const rsvpOpen = useUiStore((s) => s.rsvpTarget !== null);
  const prayerBook = useOfficeStore((s) => s.prayerBook);
  const routeId = useRouterState({ select: (s) => s.matches.at(-1)?.routeId ?? "" });
  if (rsvpOpen) return null;

  return (
    <nav
      aria-label="Sections"
      className="app-tabbar hairline-r fixed inset-x-0 bottom-0 z-40 border-t border-rule/45 bg-paper/92 backdrop-blur-md
                 md:inset-y-0 md:left-0 md:right-auto md:w-56 md:border-r-0 md:border-t-0 md:bg-transparent md:backdrop-blur-none
                 print:hidden"
    >
      <div className="mx-auto grid max-w-3xl grid-cols-6 md:mx-0 md:max-w-none md:grid-cols-1 md:gap-1.5 md:p-3 md:pt-4">
        <div className="hidden md:mb-3.5 md:block md:px-3.5">
          <p className="font-ui text-xs tracking-widest uppercase text-rubric">The Daily Office</p>
          <p className="font-display text-2xl leading-tight font-medium tracking-tight text-ink">
            {prayerBook}
          </p>
          <span className="mt-3.5 block h-px w-8 bg-rule/55" aria-hidden="true" />
        </div>
        {NAV.map(({ to, label, icon: Icon }) => {
          const active = isNavActive(to, routeId);
          return (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: false }}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-0.5 py-1 font-ui text-[0.65rem] tracking-wide transition-[color,background-color,transform] duration-150 active:scale-95",
                "md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-full md:border md:px-3.5 md:py-0 md:text-base md:tracking-normal md:active:scale-100",
                active
                  ? "font-medium text-rubric md:border-rule/45 md:bg-paper/80 md:shadow-[var(--shadow-border)] md:backdrop-blur-sm"
                  : "text-muted md:border-transparent md:hover:bg-paper-deep/45 md:hover:text-ink",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-11 items-center justify-center rounded-full transition-[background-color,box-shadow] duration-150 md:h-auto md:w-auto md:rounded-none md:bg-transparent md:shadow-none",
                  active &&
                    "bg-rubric/12 text-rubric shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-rubric)_22%,transparent)]",
                )}
              >
                <Icon
                  className="size-5 shrink-0 md:size-[1.375rem]"
                  strokeWidth={active ? 2.1 : 1.65}
                />
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
