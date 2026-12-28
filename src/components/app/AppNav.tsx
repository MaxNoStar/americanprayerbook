import { Link } from "@tanstack/react-router";
import { BookOpen, BookText, CircleDot, Lamp, Music, ScrollText } from "lucide-react";
import { useOfficeStore } from "@/lib/office/settings";
import { useUiStore } from "@/lib/ui-store";

const NAV = [
  { to: "/office", label: "Office", icon: BookOpen },
  { to: "/bible", label: "Bible", icon: BookText },
  { to: "/rosary", label: "Rosary", icon: CircleDot },
  { to: "/hymnal", label: "Hymns", icon: Music },
  { to: "/articles", label: "Articles", icon: ScrollText },
  { to: "/guide", label: "Guide", icon: Lamp },
] as const;

/**
 * A tab bar on a phone, a left rail on a laptop. The app was built mobile-only,
 * so on a wide screen it was a phone column stranded in empty parchment with a
 * 1280px-wide tab bar across the bottom.
 */
export function AppNav() {
  const rsvpOpen = useUiStore((s) => s.rsvpTarget !== null);
  const prayerBook = useOfficeStore((s) => s.prayerBook);
  if (rsvpOpen) return null;

  return (
    <nav
      aria-label="Sections"
      className="app-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-rule/80 bg-paper
                 md:inset-y-0 md:left-0 md:right-auto md:w-56 md:border-r md:border-t-0
                 print:hidden"
    >
      <div className="mx-auto grid max-w-3xl grid-cols-6 md:mx-0 md:max-w-none md:grid-cols-1 md:gap-1 md:p-3 md:pt-6">
        <p className="hidden md:mb-4 md:block md:px-3">
          <span className="kicker block">The Daily Office</span>
          <span className="font-display text-lg text-ink">{prayerBook}</span>
        </p>
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: false }}
            className="flex min-h-14 flex-col items-center justify-center gap-1 font-ui text-[0.65rem] tracking-wide text-muted
                       md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-[var(--radius-md)] md:px-3 md:text-sm
                       md:hover:bg-paper-deep"
            activeProps={{
              className: "text-rubric md:bg-paper-deep",
              "aria-current": "page",
            }}
          >
            {({ isActive }) => (
              <>
                <Icon className="size-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.7} />
                {label}
              </>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
