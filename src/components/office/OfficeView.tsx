import { useCallback, useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { KalendarSheet } from "./KalendarSheet";
import { OfficeBlocks, type Choose } from "./OfficeBlocks";
import { OfficeHeader } from "./OfficeHeader";
import { OfficePrintDocument, type PreparedPrintJob } from "./OfficePrintDocument";
import { OfficePrintSheet } from "./OfficePrintSheet";
import { FIRST_CHOICES } from "@/lib/office/blocks";
import { officeDocument } from "@/lib/office/office-document";
import { formatPrintTitle } from "@/lib/office/print-plan";
import { selectSettings, useOfficeStore } from "@/lib/office/settings";
import type { OfficeId } from "@/lib/office/types";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import { startCustomPrintJob } from "@/lib/print";
import { cn, isoDate } from "@/lib/utils";

/** The office of a day. What it says is decided in `officeDocument`. */
export function OfficeView({
  date,
  office,
  onDateChange,
  onOfficeChange,
}: {
  date: Date;
  office: OfficeId;
  onDateChange: (iso: string) => void;
  onOfficeChange: (office: OfficeId) => void;
}) {
  const settings = useOfficeStore(useShallow(selectSettings));
  const patch = useOfficeStore((s) => s.patch);
  const [choices, setChoices] = useState(FIRST_CHOICES);
  const [kalendarOpen, setKalendarOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [preparedJob, setPreparedJob] = useState<PreparedPrintJob | null>(null);
  const closeKalendar = useCallback(() => setKalendarOpen(false), []);
  const closePrint = useCallback(() => setPrintOpen(false), []);
  const openPrint = useCallback(() => setPrintOpen(true), []);
  const handleStartPrint = useCallback((job: PreparedPrintJob) => {
    setPrintOpen(false);
    setPreparedJob(job);
  }, []);
  const fs = useFontSizeClass();

  const { heading, blocks } = useMemo(
    () => officeDocument(date, office, settings, choices),
    [date, office, settings, choices],
  );

  useEffect(() => {
    if (!preparedJob) return;
    return startCustomPrintJob({
      title: formatPrintTitle(preparedJob.entries.map((entry) => entry.slot)),
      layout: preparedJob.options.layout,
      ink: preparedJob.options.ink,
      onCleanup: () => setPreparedJob(null),
    });
  }, [preparedJob]);

  // The value is one that the document offered under that name.
  const choose: Choose = (name, value) => {
    if (name === "creed" || name === "afterCollects") patch({ [name]: value });
    else setChoices((made) => ({ ...made, [name]: value }));
  };

  return (
    <>
      <div className="office-screen-shell min-h-dvh print:min-h-0">
        <OfficeHeader
          date={date}
          office={office}
          heading={heading}
          kalendar={settings.devotionalKalendar}
          kalendarOpen={kalendarOpen}
          onOpenKalendar={() => setKalendarOpen(true)}
          onOpenPrint={openPrint}
          onDateChange={onDateChange}
          onOfficeChange={onOfficeChange}
        />

        <main
          className={cn(
            "office-prose mx-auto max-w-3xl px-5 pb-28 pt-6 md:max-w-[44rem] md:px-8 md:pt-10 lg:pt-12 print:pb-0 print:pt-4",
            fs,
          )}
        >
          <OfficeBlocks blocks={blocks} onChoose={choose} />
        </main>

        <KalendarSheet
          open={kalendarOpen && settings.devotionalKalendar}
          date={date}
          onClose={closeKalendar}
          onPick={(d) => {
            onDateChange(isoDate(d));
            setKalendarOpen(false);
          }}
        />

        <OfficePrintSheet
          open={printOpen}
          onClose={closePrint}
          date={date}
          office={office}
          settings={settings}
          choices={choices}
          onPrint={handleStartPrint}
        />
      </div>

      {preparedJob ? <OfficePrintDocument job={preparedJob} /> : null}
    </>
  );
}
