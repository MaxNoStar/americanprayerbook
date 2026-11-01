import { Link } from "@tanstack/react-router";
import { BookOpen, BookText, CircleDot, Lamp, Music, ScrollText } from "lucide-react";
import { useOfficeStore } from "@/lib/office/settings";

const NAV = [
  { to: "/office", label: "Office", icon: BookOpen },
  { to: "/bible", label: "Bible", icon: BookText },
  { to: "/rosary", label: "Rosary", icon: CircleDot },
  { to: "/hymnal", label: "Hymns", icon: Music },
  { to: "/articles", label: "Articles", icon: ScrollText },
  { to: "/guide", label: "Guide", icon: Lamp },
] as const;

export function AppNav() {
  const rsvpOpen = useOfficeStore((s) => s.rsvpOpen);
  if (rsvpOpen) return null;

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 border-t border-rule/80 bg-paper app-tabbar"
      aria-label="Sections"
    >
      <div className="mx-auto grid max-w-3xl grid-cols-6">
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            // `/articles` also covers the homilies and confessions readers.
            activeOptions={{ exact: false }}
            className="flex flex-col items-center justify-center gap-1 min-h-14 font-ui text-[0.65rem] tracking-wide text-muted"
            activeProps={{
              className: "text-rubric",
              "aria-current": "page",
            }}
          >
            {({ isActive }) => (
              <>
                <Icon className="size-5" strokeWidth={isActive ? 2.2 : 1.7} />
                {label}
              </>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
