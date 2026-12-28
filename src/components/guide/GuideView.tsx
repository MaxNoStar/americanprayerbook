import { Sunrise } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { GUIDE_INTRO, GUIDE_SECTIONS } from "@/data/guide";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import { triggerPagePrint } from "@/lib/print";

export function GuideView({ onBegin }: { onBegin: () => void }) {
  const fs = useFontSizeClass();

  return (
    <div className="min-h-dvh print:min-h-0">
      <PageHeader
        kicker={GUIDE_INTRO.kicker}
        title={GUIDE_INTRO.title}
        titleClassName="text-balance"
        sticky={false}
        actions={
          <PrintButton
            label="Print the guide"
            onClick={() => void triggerPagePrint("A Companion to the Prayer Book")}
          />
        }
      />

      <main className={`office-prose mx-auto max-w-2xl px-5 py-8 pb-36 print:py-0 print:pb-0 ${fs}`}>
        <p className="print-prose-flow">{GUIDE_INTRO.lead}</p>

        {GUIDE_SECTIONS.map((section) => (
          <section key={section.title} className="mt-10">
            <h2 className="font-display text-2xl text-ink text-balance mb-3 print-keep-next">
              {section.title}
            </h2>
            {section.body.map((para) => (
              <p key={para.slice(0, 40)} className="mb-3 last:mb-0 print-prose-flow">
                {para}
              </p>
            ))}
          </section>
        ))}

        <div className="mt-12 pt-8 border-t border-rule/80 text-center print:hidden">
          <p className="rubric mb-4">When you are ready, begin the office for this day.</p>
          <Button
            variant="primary"
            className="min-h-12 px-6 font-ui"
            onClick={onBegin}
          >
            <Sunrise className="size-4" />
            Begin the Office
          </Button>
        </div>
      </main>
    </div>
  );
}
