import { useEffect, useState } from "react";
import { BookOpen, BookText, CircleDot, Lamp, Music, ScrollText } from "lucide-react";
import { OfficeView } from "@/components/office/OfficeView";
import { ArticlesView } from "@/components/articles/ArticlesView";
import { BibleView } from "@/components/bible/BibleView";
import { GuideView } from "@/components/guide/GuideView";
import { HymnalView } from "@/components/hymnal/HymnalView";
import { RosaryView } from "@/components/rosary/RosaryView";
import { useOfficeStore } from "@/lib/office/settings";
import type { AppSection } from "@/lib/office/types";
import { cn } from "@/lib/utils";

const NAV: { id: AppSection; label: string; icon: typeof BookOpen }[] = [
  { id: "office", label: "Office", icon: BookOpen },
  { id: "bible", label: "Bible", icon: BookText },
  { id: "rosary", label: "Rosary", icon: CircleDot },
  { id: "hymnal", label: "Hymns", icon: Music },
  { id: "articles", label: "Articles", icon: ScrollText },
  { id: "guide", label: "Guide", icon: Lamp },
];

export function AppShell() {
  const section = useOfficeStore((s) => s.section);
  const setSection = useOfficeStore((s) => s.setSection);
  const rsvpOpen = useOfficeStore((s) => s.rsvpOpen);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void Promise.resolve(useOfficeStore.persist.rehydrate()).then(() => {
      const s = useOfficeStore.getState();
      if (!s.seenGuide) s.setSection("guide");
      setReady(true);
    });
  }, []);

  if (!ready) {
    return <div className="paper-bg min-h-dvh text-ink" aria-busy="true" />;
  }

  return (
    <div className="paper-bg min-h-dvh text-ink">
      {section === "office" ? <OfficeView /> : null}
      {section === "bible" ? <BibleView /> : null}
      {section === "rosary" ? <RosaryView /> : null}
      {section === "hymnal" ? <HymnalView /> : null}
      {section === "articles" ? <ArticlesView /> : null}
      {section === "guide" ? <GuideView /> : null}

      {rsvpOpen ? null : (
      <nav
        className="fixed bottom-0 inset-x-0 z-40 border-t border-rule/80 bg-paper app-tabbar"
        aria-label="Sections"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-6">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 min-h-14 font-ui text-[0.65rem] tracking-wide",
                  active ? "text-rubric" : "text-muted",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="size-5" strokeWidth={active ? 2.2 : 1.7} />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
      )}
    </div>
  );
}
