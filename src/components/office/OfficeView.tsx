import { useCallback, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { KalendarSheet } from "./KalendarSheet";
import { OfficeBlocks, type Choose } from "./OfficeBlocks";
import { OfficeHeader } from "./OfficeHeader";
import { FIRST_CHOICES } from "@/lib/office/blocks";
import { officeDocument } from "@/lib/office/office-document";
import { selectSettings, useOfficeStore } from "@/lib/office/settings";
import type { OfficeId } from "@/lib/office/types";
import { useFontSizeClass } from "@/lib/office/use-font-size";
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
  const closeKalendar = useCallback(() => setKalendarOpen(false), []);
  const fs = useFontSizeClass();

  const { heading, blocks } = useMemo(
    () => officeDocument(date, office, settings, choices),
    [date, office, settings, choices],
  );

  // The value is one that the document offered under that name.
  const choose: Choose = (name, value) => {
    if (name === "creed" || name === "afterCollects") patch({ [name]: value });
    else setChoices((made) => ({ ...made, [name]: value }));
  };

  return (
    <div className="min-h-dvh">
      <OfficeHeader
        date={date}
        office={office}
        heading={heading}
        kalendar={settings.devotionalKalendar}
        kalendarOpen={kalendarOpen}
        onOpenKalendar={() => setKalendarOpen(true)}
        onDateChange={onDateChange}
        onOfficeChange={onOfficeChange}
      />

      <main className={cn("office-prose mx-auto max-w-3xl px-5 pb-28 pt-6", fs)}>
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
    </div>
  );
}
