import { useCallback, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Settings2, Sunrise, Sunset } from "lucide-react";
import { AfterCollects } from "./AfterCollects";
import { BracketedPrayer } from "./BracketedPrayer";
import { MarianAnthem } from "./MarianAnthem";
import { Rubric } from "./Rubric";
import { SettingsPanel } from "./SettingsPanel";
import { KalendarSheet } from "./KalendarSheet";
import { HymnText } from "@/components/hymnal/HymnText";
import { RsvpLaunch } from "@/components/rsvp/RsvpLaunch";
import { RsvpReader } from "@/components/rsvp/RsvpReader";
import { Notice } from "@/components/ui/notice";
import { getCollect, saintMemorialCollect } from "@/data/collects";
import { hymnFor } from "@/data/hymnal";
import { devotionalOn } from "@/data/sanctorale";
import * as L from "@/data/liturgy";
import { longDate, officeCollects } from "@/lib/office/calendar";
import { loadLesson, loadPsalms, type LoadedVerse } from "@/lib/office/bible";
import { officeParts, officePsalms } from "@/lib/office/compact-office";
import { resolveOffice } from "@/lib/office/lectionary";
import { isEasterDay, mayOmitVenite, sentenceOccasion, veniteAntiphon } from "@/lib/office/seasonal";
import { selectSettings, useOfficeStore } from "@/lib/office/settings";
import { useShallow } from "zustand/react/shallow";
import { formatPsalmRef } from "@/lib/office/scripture";
import type { OfficeId, PsalmRef, PsalmTextId, Translation } from "@/lib/office/types";
import { useLoaded } from "@/lib/use-loaded";
import { addDays, cn, isoDate } from "@/lib/utils";

function Speaker({ who, children }: { who?: string; children: React.ReactNode }) {
  return (
    <div className="my-4">
      {who ? (
        <p className="mb-1 font-ui text-[0.7rem] uppercase tracking-[0.14em] text-muted">{who}</p>
      ) : null}
      <p className="drop whitespace-pre-wrap">{children}</p>
    </div>
  );
}

function Canticle({
  title,
  lines,
  gloria = true,
}: {
  title: string;
  lines: string[];
  gloria?: boolean;
}) {
  return (
    <section className="my-8">
      <h3 className="mb-3 text-center font-display text-lg">{title}</h3>
      <div className="space-y-2">
        {lines.map((line, i) => (
          <p key={i} className="whitespace-pre-wrap">
            {line}
          </p>
        ))}
      </div>
      {gloria ? <p className="mt-4 italic text-ink-soft">{L.GLORIA_PATRI}</p> : null}
    </section>
  );
}

function Dialogue({ rows }: { rows: { min: string; ans: string }[] }) {
  return (
    <div className="my-4 space-y-3">
      {rows.map((row) => (
        <div key={row.min}>
          <p>{row.min}</p>
          <p className="mt-1 italic text-ink-soft">{row.ans}</p>
        </div>
      ))}
    </div>
  );
}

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
  // Per-field selectors: subscribing to the whole store re-rendered this view
  // on every unrelated write, which blanked and refetched the Psalter.
  const settings = useOfficeStore(useShallow(selectSettings));
  const patch = useOfficeStore((s) => s.patch);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [kalendarOpen, setKalendarOpen] = useState(false);
  const closeKalendar = useCallback(() => setKalendarOpen(false), []);
  const [rsvp, setRsvp] = useState<{ title: string; subtitle: string; verses: LoadedVerse[] } | null>(null);
  const [mpCanticle, setMpCanticle] = useState<"te-deum" | "benedictus-es" | "benedicite">("te-deum");
  const [mpGospelCanticle, setMpGospelCanticle] = useState<"benedictus" | "jubilate">("benedictus");
  const [epCanticle, setEpCanticle] = useState<"magnificat" | "cantate" | "bonum">("magnificat");
  const [epGospelCanticle, setEpGospelCanticle] = useState<"nunc" | "deus" | "benedic">("nunc");

  const resolved = useMemo(
    () => resolveOffice(date, office, settings),
    [date, office, settings],
  );

  const isMp = office === "mp";
  const cal = resolved.calendar;
  const parts = officeParts(office, cal, settings);
  // Memoised: PsalmSection reloads whenever the array it is given changes.
  const psalmLimit = parts.psalmLimit;
  const psalms = useMemo(() => officePsalms(resolved.psalms, { psalmLimit }), [resolved.psalms, psalmLimit]);
  const devotion = settings.devotionalKalendar ? devotionalOn(date.getMonth() + 1, date.getDate()) : null;
  // The 1928 Table of Fasts, named. Ember and Rogation Days are the more
  // particular observance, so they are what the day is called when it is one;
  // Ember Days are fasts too, which the name itself carries.
  const observance = cal.isEmberDay
    ? "Ember Day"
    : cal.isRogationDay
      ? "Rogation Day"
      : cal.isFast
        ? "Fast"
        : null;
  const officeDay = officeCollects(date, office);
  const collects = officeDay.collects.map(getCollect);
  const thanksgiving = cal.collectId === "thanksgiving";
  const sentences = L.sentencesFor(office, sentenceOccasion(cal));
  const sentence = sentences[L.rotateIndex(`${cal.date}:${office}`, sentences.length)] ?? sentences[0]!;
  const antiphon = isMp ? veniteAntiphon(cal) : null;
  const easter = isEasterDay(cal);
  const omitVenite = mayOmitVenite(cal);
  const fs = settings.fontSize === "sm" ? "fs-sm" : settings.fontSize === "lg" ? "fs-lg" : "";

  function shift(days: number) {
    onDateChange(isoDate(addDays(date, days)));
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-rule/80 bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-start gap-1 px-2 py-3">
          <button type="button" aria-label="Previous day" onClick={() => shift(-1)} className="mt-1 min-h-11 min-w-11 text-ink-soft">
            <ChevronLeft className="mx-auto size-5" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="font-display text-2xl leading-tight text-balance">{cal.sundayName}</h1>
            {resolved.eve ? (
              <p className="font-display text-sm italic leading-tight text-balance text-rubric">{resolved.eve}</p>
            ) : null}
            {devotion ? (
              <p className="font-display text-sm italic leading-tight text-balance text-rubric">{devotion.name}</p>
            ) : null}
            {observance ? (
              <p className="font-ui text-[0.65rem] uppercase leading-tight tracking-[0.16em] text-rubric">
                {observance}
              </p>
            ) : null}
          </div>
          <button type="button" aria-label="Next day" onClick={() => shift(1)} className="mt-1 min-h-11 min-w-11 text-ink-soft">
            <ChevronRight className="mx-auto size-5" />
          </button>
          <button
            type="button"
            aria-label="Settings"
            onClick={() => setSettingsOpen(true)}
            className="mt-1 min-h-11 min-w-11 text-ink-soft"
          >
            <Settings2 className="mx-auto size-5" />
          </button>
        </div>
        <div className="mx-auto flex max-w-3xl justify-center px-4 pb-3">
          <button
            type="button"
            onClick={() => setKalendarOpen(true)}
            disabled={!settings.devotionalKalendar}
            aria-haspopup="dialog"
            aria-expanded={kalendarOpen}
            aria-label={`${longDate(date)} — open the kalendar`}
            className="inline-flex items-center gap-2 font-ui text-sm text-ink-soft disabled:cursor-default disabled:opacity-100"
          >
            <CalendarDays className="size-4" />
            {longDate(date)}
          </button>
        </div>
        <div className="mx-auto flex max-w-3xl gap-2 px-4 pb-3">
          <OfficeToggle id="mp" active={isMp} onClick={() => onOfficeChange("mp")} />
          <OfficeToggle id="ep" active={!isMp} onClick={() => onOfficeChange("ep")} />
        </div>
      </header>

      <main className={cn("office-prose mx-auto max-w-3xl px-5 pb-28 pt-6", fs)}>
        <p className="mb-6 text-center font-ui text-xs uppercase tracking-[0.16em] text-muted">
          {isMp ? "Daily Morning Prayer" : "Daily Evening Prayer"}
        </p>

        <Rubric>
          {isMp
            ? "The Minister shall begin the Morning Prayer by reading one or more of the following Sentences of Scripture."
            : "The Minister shall begin the Evening Prayer by reading one or more of the following Sentences of Scripture."}
        </Rubric>
        <p className="drop">{sentence.text}</p>
        <p className="mt-1 text-sm italic text-ink-soft">{sentence.ref}</p>

        {parts.penitence ? (
          <>
            <Rubric>Then the Minister shall say,</Rubric>
            <p className="drop">{parts.longExhortation ? L.EXHORTATION : L.SHORT_EXHORTATION}</p>
            <Rubric>A General Confession. To be said by the whole Congregation, after the Minister, all kneeling.</Rubric>
            <p className="drop whitespace-pre-wrap">{L.CONFESSION}</p>
            {settings.layReader ? (
              <>
                <Rubric>{L.LAY_COLLECT_RUBRIC}</Rubric>
                <p className="drop whitespace-pre-wrap">{L.LAY_COLLECT}</p>
              </>
            ) : (
              <>
                <Rubric>The Declaration of Absolution, or Remission of Sins. To be made by the Priest alone, standing; the People still kneeling.</Rubric>
                <p className="drop whitespace-pre-wrap">{L.ABSOLUTION}</p>
              </>
            )}
          </>
        ) : null}
        {parts.openingSalutation ? (
          <>
            <Rubric>{L.PASS_TO_LORDS_PRAYER_RUBRIC[office]}</Rubric>
            <Dialogue rows={[settings.layReader ? L.LAY_SALUTATION : L.SALUTATION]} />
            <p className="my-3">Let us pray.</p>
          </>
        ) : null}
        <Rubric>
          {isMp
            ? "Then the Minister shall kneel, and say the Lord’s Prayer; the People still kneeling, and repeating it with him, both here, and wheresoever else it is used in Divine Service."
            : "Then the Minister shall kneel, and say the Lord’s Prayer; the People still kneeling, and repeating it with him."}
        </Rubric>
        <p className="drop whitespace-pre-wrap">{L.LORDS_PRAYER}</p>

        {isMp ? (
          <>
            <Dialogue
              rows={[
                { min: "O Lord, open thou our lips.", ans: "And our mouth shall show forth thy praise." },
                { min: "Glory be to the Father, and to the Son, and to the Holy Ghost;", ans: "As it was in the beginning, is now, and ever shall be, world without end. Amen." },
                { min: "Praise ye the Lord.", ans: "The Lord’s Name be praised." },
              ]}
            />
            {omitVenite ? (
              <Rubric>On Ash Wednesday and Good Friday the Venite may be omitted.</Rubric>
            ) : thanksgiving ? (
              <>
                <Rubric>Instead of the Venite, the following shall be said or sung.</Rubric>
                <Canticle title="O praise the Lord" lines={L.THANKSGIVING_CANTICLE} />
              </>
            ) : easter ? (
              <>
                <Rubric>At Morning Prayer, instead of the Venite, the following shall be said, and may be said throughout the Octave.</Rubric>
                <Canticle title="Christ our Passover" lines={L.PASCHA_NOSTRUM} />
              </>
            ) : (
              <>
                {antiphon && parts.antiphon ? (
                  <>
                    <Rubric>{antiphon.occasion}</Rubric>
                    <p className="text-center italic">{antiphon.text}</p>
                  </>
                ) : null}
                <Rubric>Then shall be said or sung the following Canticle.</Rubric>
                <Canticle title="Venite, exultemus Domino" lines={L.VENITE} />
              </>
            )}
          </>
        ) : (
          <Dialogue
            rows={[
              { min: "O Lord, open thou our lips.", ans: "And our mouth shall show forth thy praise." },
              { min: "Glory be to the Father, and to the Son, and to the Holy Ghost;", ans: "As it was in the beginning, is now, and ever shall be, world without end. Amen." },
              { min: "Praise ye the Lord.", ans: "The Lord’s Name be praised." },
            ]}
          />
        )}

        <PsalmSection
          psalms={psalms}
          translation={settings.translation}
          psalmText={settings.psalmText ?? "bcp1928"}
          onRsvp={(verses) =>
            setRsvp({
              title: psalms.map(formatPsalmRef).join("; "),
              subtitle: "The Psalms",
              verses,
            })
          }
        />

        {!isMp && parts.gloriaInExcelsis ? (
          <>
            <Rubric>
              At the end of the whole portion or Selection of Psalms for the day, shall be sung or said the Gloria
              Patri, or else the Gloria in excelsis.
            </Rubric>
            <Canticle title="Gloria in excelsis" lines={L.GLORIA_IN_EXCELSIS} gloria={false} />
          </>
        ) : null}

        <ScriptureLesson
          heading="The First Lesson"
          reference={resolved.first}
          translation={settings.translation}
          id="first-lesson"
          onRsvp={(verses) => setRsvp({ title: resolved.first, subtitle: "The First Lesson", verses })}
        />

        {isMp ? (
          <>
            <OptionToggle
              value={mpCanticle}
              onChange={setMpCanticle}
              options={[
                { id: "te-deum", label: "Te Deum" },
                { id: "benedictus-es", label: "Benedictus es" },
                { id: "benedicite", label: "Benedicite" },
              ]}
            />
            {mpCanticle === "te-deum" ? (
              <Canticle title="Te Deum laudamus" lines={L.TE_DEUM} gloria={false} />
            ) : mpCanticle === "benedictus-es" ? (
              <Canticle title="Benedictus es, Domine" lines={L.BENEDICTUS_ES} />
            ) : (
              <Canticle title="Benedicite, omnia opera Domini" lines={L.BENEDICITE} gloria={false} />
            )}
          </>
        ) : (
          <>
            {parts.hymns ? (
              <HymnText
                hymn={hymnFor(date, "ep", cal, devotion)}
                rubric="Here may be sung a Hymn, before Magnificat."
              />
            ) : null}
            <OptionToggle
              value={epCanticle}
              onChange={setEpCanticle}
              options={[
                { id: "magnificat", label: "Magnificat" },
                { id: "cantate", label: "Cantate Domino" },
                { id: "bonum", label: "Bonum est" },
              ]}
            />
            {epCanticle === "magnificat" ? (
              <Canticle title="Magnificat" lines={L.MAGNIFICAT} />
            ) : epCanticle === "cantate" ? (
              <Canticle title="Cantate Domino" lines={L.CANTATE} />
            ) : (
              <Canticle title="Bonum est confiteri" lines={L.BONUM_EST} />
            )}
          </>
        )}

        <ScriptureLesson
          heading="The Second Lesson"
          reference={resolved.second}
          translation={settings.translation}
          id="second-lesson"
          onRsvp={(verses) => setRsvp({ title: resolved.second, subtitle: "The Second Lesson", verses })}
        />

        {isMp ? (
          parts.mpSecondCanticle ? (
          <>
            {parts.hymns ? (
              <HymnText
                hymn={hymnFor(date, "mp", cal, devotion)}
                rubric="Here may be sung a Hymn, before Benedictus."
              />
            ) : null}
            <OptionToggle
              value={mpGospelCanticle}
              onChange={setMpGospelCanticle}
              options={[
                { id: "benedictus", label: "Benedictus" },
                { id: "jubilate", label: "Jubilate Deo" },
              ]}
            />
            {mpGospelCanticle === "benedictus" ? (
              <Canticle title="Benedictus" lines={L.BENEDICTUS} />
            ) : (
              <Canticle title="Jubilate Deo" lines={L.JUBILATE} />
            )}
          </>
          ) : null
        ) : (
          <>
            <OptionToggle
              value={epGospelCanticle}
              onChange={setEpGospelCanticle}
              options={[
                { id: "nunc", label: "Nunc dimittis" },
                { id: "deus", label: "Deus misereatur" },
                { id: "benedic", label: "Benedic, anima mea" },
              ]}
            />
            {epGospelCanticle === "nunc" ? (
              <Canticle title="Nunc dimittis" lines={L.NUNC_DIMITTIS} />
            ) : epGospelCanticle === "deus" ? (
              <Canticle title="Deus misereatur" lines={L.DEUS_MISEREATUR} />
            ) : (
              <Canticle title="Benedic, anima mea" lines={L.BENEDIC_ANIMA_MEA} />
            )}
          </>
        )}

        <Rubric>
          Then shall be said the Apostles’ Creed by the Minister and the People, standing. Or the
          Creed commonly called the Nicene.
        </Rubric>
        <OptionToggle
          value={(settings.creed ?? "apostles") === "apostles" ? "apostles" : "nicene"}
          onChange={(v) => patch({ creed: v })}
          options={[
            { id: "apostles", label: "Apostles’ Creed" },
            { id: "nicene", label: "Nicene Creed" },
          ]}
        />
        <Speaker>{settings.creed === "nicene" ? L.NICENE_CREED : L.APOSTLES_CREED}</Speaker>

        <Rubric>And after that, these Prayers following, the People devoutly kneeling; the Minister first pronouncing,</Rubric>
        <Dialogue rows={[settings.layReader ? L.LAY_SALUTATION : L.SALUTATION]} />
        <p className="my-3">Let us pray.</p>
        {parts.lordsPrayerRubric ? (
          <Rubric>Here, if it hath not already been said, shall follow the Lord’s Prayer.</Rubric>
        ) : null}
        <Rubric>Then the Minister shall say,</Rubric>
        <Dialogue rows={parts.suffrages === "mp" ? L.SUFFRAGES_MP : L.SUFFRAGES_EP} />

        <section className="my-8" id="prayers">
          <h3 className="mb-3 text-center font-display text-lg">The Collect of the Day</h3>
          {officeDay.eve ? (
            <Rubric>
              The Collect appointed for any Sunday or other Feast may be used at the Evening Service of the day before.
            </Rubric>
          ) : null}
          {collects.map((collect, i) => (
            <div key={officeDay.collects[i]} className={i ? "mt-6" : undefined}>
              <p className="mb-4 text-center font-ui text-sm text-muted">{collect.title}</p>
              <p className="drop whitespace-pre-wrap">{collect.text}</p>
            </div>
          ))}
        </section>

        {devotion && parts.devotion ? (
          <section className="my-8" id="saint">
            <p className="rubric mb-2 text-center">A Saint’s Day</p>
            <h3 className="mb-4 text-center font-display text-xl">{devotion.name}</h3>
            <p className="drop whitespace-pre-wrap">{saintMemorialCollect(devotion.memorial, devotion.plural)}</p>
          </section>
        ) : null}

        {!parts.fixedCollects ? null : isMp ? (
          <>
            <section className="my-8">
              <h3 className="mb-3 text-center font-display text-lg">A Collect for Peace</h3>
              <p className="drop">{L.COLLECT_PEACE_MP}</p>
            </section>
            <section className="my-8">
              <h3 className="mb-3 text-center font-display text-lg">A Collect for Grace</h3>
              <p className="drop">{L.COLLECT_GRACE}</p>
            </section>
          </>
        ) : (
          <>
            <section className="my-8">
              <h3 className="mb-3 text-center font-display text-lg">A Collect for Peace</h3>
              <p className="drop">{L.COLLECT_PEACE_EP}</p>
            </section>
            <section className="my-8">
              <h3 className="mb-3 text-center font-display text-lg">A Collect for Aid against Perils</h3>
              <p className="drop">{L.COLLECT_AID}</p>
            </section>
          </>
        )}

        {parts.marianAnthem ? <MarianAnthem date={date} office={office} /> : null}

        {parts.afterCollects ? (
          <AfterCollects
            office={office}
            value={settings.afterCollects ?? "prayers"}
            onChange={(afterCollects) => patch({ afterCollects })}
          />
        ) : null}

        {parts.compact ? <Rubric>{L.END_OFFICE_RUBRIC[office]}</Rubric> : null}
        {parts.reflection ? (
          <section className="my-8" id="reflection">
            <h3 className="mb-3 text-center font-display text-lg">A Time for Reflection</h3>
            <p className="text-center italic text-ink-soft">{L.REFLECTION}</p>
          </section>
        ) : null}
        {parts.closingPrayers ? (
          <>
            <BracketedPrayer
              title="A Prayer for all Conditions of Men"
              prayer={L.PRAYER_ALL_CONDITIONS}
              names={settings.intercessions}
            />
            <BracketedPrayer
              title="A General Thanksgiving"
              prayer={L.GENERAL_THANKSGIVING}
              names={settings.thanksgivings}
            />
          </>
        ) : null}

        <p className="drop my-8">{L.GRACE}</p>
        <p className="rubric mt-10 text-center">Here endeth the Order of {isMp ? "Morning" : "Evening"} Prayer.</p>
      </main>

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <KalendarSheet
        open={kalendarOpen && settings.devotionalKalendar !== false}
        date={date}
        onClose={closeKalendar}
        onPick={(d) => {
          onDateChange(isoDate(d));
          setKalendarOpen(false);
        }}
      />
      <RsvpReader
        open={!!rsvp}
        onClose={() => setRsvp(null)}
        title={rsvp?.title ?? ""}
        subtitle={rsvp?.subtitle}
        verses={rsvp?.verses ?? []}
      />
    </div>
  );
}

function OfficeToggle({ id, active, onClick }: { id: OfficeId; active: boolean; onClick: () => void }) {
  const Icon = id === "mp" ? Sunrise : Sunset;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] font-ui text-sm transition-colors duration-150",
        active ? "bg-ink text-paper" : "bg-paper-deep text-ink-soft",
      )}
    >
      <Icon className="size-4" />
      {id === "mp" ? "Morning Prayer" : "Evening Prayer"}
    </button>
  );
}

function OptionToggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="my-4">
      <div
        className="grid gap-0.5 rounded-full bg-paper-deep p-1"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={cn(
              "min-h-11 whitespace-nowrap rounded-full px-1 text-center font-ui text-[0.7rem] leading-none tracking-tight sm:px-3 sm:text-sm",
              value === o.id ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ScriptureLesson({
  heading,
  reference,
  translation,
  id,
  onRsvp,
}: {
  heading: string;
  reference: string;
  translation: Translation;
  id: string;
  onRsvp: (verses: LoadedVerse[]) => void;
}) {
  const load = useCallback(() => loadLesson(reference, translation), [reference, translation]);
  const lesson = useLoaded(reference ? load : null);
  const verses = lesson.state === "ready" ? lesson.value : [];

  return (
    <section className="my-8" id={id}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-lg">{heading}</h3>
          <p className="font-ui text-sm text-muted">{reference}</p>
        </div>
        <RsvpLaunch disabled={!verses.length} onClick={() => onRsvp(verses)} />
      </div>
      {verses.map((v) => (
        <p key={`${v.book}-${v.chapter}-${v.verse}`} className="my-3">
          <span className="mr-2 font-ui text-sm text-rubric">{v.verse}</span>
          {v.text}
        </p>
      ))}
      {lesson.state === "failed" ? (
        <Notice failed>This lesson could not be loaded. It may not be saved for offline use yet.</Notice>
      ) : lesson.state === "ready" && !verses.length ? (
        <Notice>The appointed passage could not be found in this translation.</Notice>
      ) : null}
    </section>
  );
}

function PsalmSection({
  psalms,
  translation,
  psalmText,
  onRsvp,
}: {
  psalms: PsalmRef[];
  translation: Translation;
  psalmText: PsalmTextId;
  onRsvp: (verses: LoadedVerse[]) => void;
}) {
  const loaded = useLoaded(
    useCallback(() => loadPsalms(psalms, translation, psalmText), [psalms, translation, psalmText]),
  );
  const groups = loaded.state === "ready" ? loaded.value : [];
  const all = groups.flatMap((g) => g.verses);
  return (
    <section className="my-8" id="psalms">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h3 className="font-display text-lg">The Psalms</h3>
        <RsvpLaunch disabled={!all.length} onClick={() => onRsvp(all)} />
      </div>
      {groups.map((g) => (
        <div key={g.heading} className="my-6">
          <h4 className="text-center font-display text-base">{g.heading}</h4>
          {g.latin ? <p className="mb-3 text-center text-sm italic text-ink-soft">{g.latin}</p> : null}
          {g.verses.map((v) => (
            <p key={`${g.heading}-${v.verse}`} className="my-2">
              <span className="mr-2 font-ui text-sm text-rubric">{v.verse}</span>
              {v.text}
            </p>
          ))}
          {g.verses.length ? null : <Notice>This Psalm could not be found in this translation.</Notice>}
          <p className="mt-3 italic text-ink-soft">{L.GLORIA_PATRI}</p>
        </div>
      ))}
      {loaded.state === "failed" ? (
        <Notice failed>The Psalms could not be loaded. They may not be saved for offline use yet.</Notice>
      ) : null}
    </section>
  );
}
