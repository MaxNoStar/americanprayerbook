import { Sunrise } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GUIDE_INTRO, GUIDE_SECTIONS } from "@/data/guide";
import { useOfficeStore } from "@/lib/office/settings";

export function GuideView() {
  const setSection = useOfficeStore((s) => s.setSection);
  const fontSize = useOfficeStore((s) => s.fontSize);
  const fs = fontSize === "sm" ? "fs-sm" : fontSize === "lg" ? "fs-lg" : "";

  return (
    <div className="min-h-dvh">
      <header className="border-b border-rule/80 bg-paper">
        <div className="mx-auto max-w-3xl px-4 py-3">
          <p className="font-ui text-xs tracking-widest uppercase text-rubric">{GUIDE_INTRO.kicker}</p>
          <h1 className="font-display text-xl text-ink leading-tight text-balance">{GUIDE_INTRO.title}</h1>
        </div>
      </header>

      <main className={`office-prose mx-auto max-w-2xl px-5 py-8 pb-36 ${fs}`}>
        <p>{GUIDE_INTRO.lead}</p>

        {GUIDE_SECTIONS.map((section) => (
          <section key={section.title} className="mt-10">
            <h2 className="font-display text-2xl text-ink text-balance mb-3">{section.title}</h2>
            {section.body.map((para) => (
              <p key={para.slice(0, 40)} className="mb-3 last:mb-0">
                {para}
              </p>
            ))}
          </section>
        ))}

        <div className="mt-12 pt-8 border-t border-rule/80 text-center">
          <p className="rubric mb-4">When you are ready, begin the office for this day.</p>
          <Button
            variant="primary"
            className="min-h-12 px-6 font-ui"
            onClick={() => setSection("office")}
          >
            <Sunrise className="size-4" />
            Begin the Office
          </Button>
        </div>
      </main>
    </div>
  );
}
