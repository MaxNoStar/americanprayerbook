import { Sunrise } from "lucide-react";
import { SettingsButton } from "@/components/settings/SettingsButton";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { GUIDE_INTRO, GUIDE_SECTIONS } from "@/data/guide";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import { triggerPagePrint } from "@/lib/print";
import { cn } from "@/lib/utils";

export function GuideView({ onBegin }: { onBegin: () => void }) {
  const fs = useFontSizeClass();

  return (
    <div className="min-h-dvh print:min-h-0">
      <PageHeader
        kicker={GUIDE_INTRO.kicker}
        title={GUIDE_INTRO.title}
        titleClassName="text-balance"
        containerClassName="md:max-w-[44rem] md:px-8"
        sticky={false}
        actions={
          <div className="flex shrink-0 items-center md:gap-0.5">
            <PrintButton
              label="Print the guide"
              onClick={() => void triggerPagePrint("A Companion to the Prayer Book")}
            />
            <SettingsButton />
          </div>
        }
      />

      <main
        className={cn(
          "office-prose mx-auto max-w-2xl px-5 py-8 pb-36 [--page-header-h:0.75rem] md:max-w-[44rem] md:px-8 md:pt-10 print:py-0 print:pt-0 print:pb-0",
          fs,
        )}
      >
        <p className="print-prose-flow">{GUIDE_INTRO.lead}</p>

        <nav
          aria-label="Guide sections"
          className="hidden md:mt-6 md:flex md:flex-wrap md:gap-1.5 print:hidden"
        >
          {GUIDE_SECTIONS.map((section, i) => (
            <a
              key={section.title}
              href={`#guide-${i}`}
              className="rounded-full border border-rule/45 bg-paper/70 px-3 py-1.5 font-ui text-xs text-ink-soft backdrop-blur-xs transition-colors hover:bg-paper-deep/55 hover:text-ink"
            >
              {section.title}
            </a>
          ))}
        </nav>

        <div className="mt-8 hidden h-px w-10 bg-rule/55 md:block print:hidden" aria-hidden="true" />

        {GUIDE_SECTIONS.map((section, i) => (
          <section
            key={section.title}
            id={`guide-${i}`}
            className={cn(
              "mt-10 scroll-mt-6",
              i === 0 ? "md:mt-8 print:mt-10" : "hairline-t md:mt-10 md:pt-8 print:pt-0",
            )}
          >
            <h2 className="mb-3 font-display text-2xl text-ink text-balance print-keep-next">
              {section.title}
            </h2>
            {section.body.map((para) => (
              <p key={para.slice(0, 40)} className="mb-3 last:mb-0 print-prose-flow">
                {para}
              </p>
            ))}
          </section>
        ))}

        <div className="hairline-t mt-12 border-t border-rule/80 pt-8 text-center md:mt-12 md:border-t-0 md:pt-10 print:hidden">
          <p className="rubric mb-4">When you are ready, begin the office for this day.</p>
          <Button
            variant="primary"
            className="min-h-12 px-6 font-ui md:rounded-full md:px-7"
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
