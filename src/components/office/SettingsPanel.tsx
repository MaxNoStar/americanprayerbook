import { useEffect, useRef } from "react";
import { ListEditor } from "@/components/office/ListEditor";
import { OfflineSection } from "@/components/office/OfflineSection";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { asset } from "@/lib/base-path";
import { useOfficeStore } from "@/lib/office/settings";
import type { CompactClose, LectionaryId, PsalmTextId, PsalterId, ProperId, RsvpTheme, Translation, ThemeId } from "@/lib/office/types";
import { cn } from "@/lib/utils";

const GITHUB_PRIVACY =
  "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 py-4 border-b border-rule/70">
      <div>
        <p className="font-ui text-sm font-medium text-ink">{label}</p>
        {hint ? <p className="text-xs text-muted mt-0.5 leading-snug">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

function Seg<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-[var(--radius-md)] bg-paper-deep p-1 gap-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={cn(
            "flex-1 min-h-10 px-2 text-sm rounded-[var(--radius-sm)] transition-colors duration-150",
            value === o.id ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useOfficeStore();
  const panel = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // The panel is always mounted and slid off-screen, so it needs Escape and
  // focus handling of its own: it had neither, and a keyboard or screen-reader
  // user had no way out and no idea it had opened.
  useEffect(() => {
    if (!open) return;
    const returnTo = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>("button, [href], select, input")?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      returnTo?.focus?.();
    };
  }, [open]);

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-50 bg-ink/30 transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={cn(
          "fixed top-0 right-0 z-50 h-full w-full max-w-md bg-paper shadow-[var(--shadow-border)] flex flex-col transition-transform duration-200 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Office settings"
        aria-hidden={!open}
        inert={!open ? true : undefined}
      >
        <header className="flex items-center justify-between px-5 py-4 border-b border-rule">
          <h2 className="font-display text-xl text-ink">Settings</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close settings">
            <X className="size-5" />
          </Button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 pb-10">
          <Row label="Bible" hint="Both public-domain translations include the Apocrypha.">
            <Seg<Translation>
              value={s.translation}
              onChange={(translation) => s.patch({ translation })}
              options={[
                { id: "kjv", label: "King James" },
                { id: "web", label: "World English" },
              ]}
            />
          </Row>
          <Row
            label="Daily lessons"
            hint="Cranmer’s original 1662 table (civil year), the 1871 revised tables printed in later 1662 books, or the American Christian-year lectionary — the 1945 revision, as carried in 1928 Prayer Books printed from that year on."
          >
            <Seg<LectionaryId>
              value={s.lectionary === "1871" || s.lectionary === "1662" ? s.lectionary : "1928"}
              onChange={(lectionary) => s.patch({ lectionary })}
              options={[
                { id: "1928", label: "American" },
                { id: "1662", label: "1662" },
                { id: "1871", label: "1871" },
              ]}
            />
          </Row>
          <Row
            label="Psalm cycle"
            hint="Which Psalms are appointed: the thirty-day cycle, or the same American lectionary tables used for the lessons."
          >
            <Seg<PsalterId>
              value={s.psalter}
              onChange={(psalter) => s.patch({ psalter })}
              options={[
                { id: "30day", label: "30-day" },
                { id: "1928", label: "Lectionary" },
              ]}
            />
          </Row>
          <Row
            label="Psalm text"
            hint="The Coverdale Psalter printed in the 1928 Prayer Book, or the Psalms from the Bible you have selected."
          >
            <Seg<PsalmTextId>
              value={s.psalmText ?? "bcp1928"}
              onChange={(psalmText) => s.patch({ psalmText })}
              options={[
                { id: "bcp1928", label: "1928 Prayer Book" },
                { id: "bible", label: "Selected Bible" },
              ]}
            />
          </Row>
          <Row
            label="Sundays & holy days"
            hint="Proper lessons and psalms for red-letter days, from either tradition."
          >
            <Seg<ProperId>
              value={s.propers}
              onChange={(propers) => s.patch({ propers })}
              options={[
                { id: "1928", label: "1928 propers" },
                { id: "1662", label: "1662 propers" },
              ]}
            />
            <label className="flex items-center gap-3 min-h-11 text-sm text-ink-soft">
              <input
                type="checkbox"
                className="size-4 accent-rubric"
                checked={s.useProperPsalms}
                onChange={(e) => s.patch({ useProperPsalms: e.target.checked })}
              />
              Use proper psalms on Sundays and holy days
            </label>
          </Row>
          <div className="my-4 rounded-[var(--radius-lg)] border border-rule bg-paper-deep/70 px-4 py-4">
            <p className="font-ui text-[0.65rem] uppercase tracking-[0.16em] text-rubric">Optional</p>
            <p className="mt-1 font-display text-2xl leading-tight text-ink">Devotional kalendar</p>
            <p className="mt-2 text-sm leading-snug text-ink-soft">
              Saints of the East, the West, and the old English black-letter days, with Cranmer, Luther,
              Calvin, and the English martyrs. A red-letter day keeps its own collect. The common collect
              is said after it, and names everyone the day remembers.
            </p>
            <div className="mt-3">
              <Seg<"on" | "off">
                value={s.devotionalKalendar ? "on" : "off"}
                onChange={(v) => s.patch({ devotionalKalendar: v === "on" })}
                options={[
                  { id: "off", label: "Off" },
                  { id: "on", label: "On" },
                ]}
              />
            </div>
          </div>
          <Row
            label="Shorter office"
            hint="Morning and Evening Prayer shortened as the 1928 rubrics allow, with nothing added."
          >
            <label className="flex items-center gap-3 min-h-11 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-rubric"
                checked={!!s.compactOffice}
                onChange={(e) => s.patch({ compactOffice: e.target.checked })}
              />
              Say the shorter office
            </label>
            <p className="pl-7 text-xs leading-snug text-ink-soft">
              The Sentence, the Lord’s Prayer, the Venite in the morning, one psalm, both lessons with a
              canticle (and a second canticle in the evening), the Creed, two suffrages, the Collect of the
              Day, and the Grace. On a fast-day morning the Confession is kept.
            </p>
            {s.compactOffice ? (
              <>
                <p className="pl-7 text-xs text-muted">Before the Grace</p>
                <Seg<CompactClose>
                  value={s.compactClose}
                  onChange={(compactClose) => s.patch({ compactClose })}
                  options={[
                    { id: "grace", label: "Nothing" },
                    { id: "reflect", label: "Reflection" },
                    { id: "prayers", label: "Reflection & prayers" },
                  ]}
                />
                <p className="pl-7 text-xs leading-snug text-ink-soft">
                  The prayers are the Prayer for all Conditions of Men and the General Thanksgiving.
                </p>
              </>
            ) : null}
          </Row>
          <Row label="Office text">
            <label className="flex items-center gap-3 min-h-11 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-rubric"
                checked={s.showRubrics}
                onChange={(e) => s.patch({ showRubrics: e.target.checked })}
              />
              Show rubrics
            </label>
            <label className="flex items-center gap-3 min-h-11 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-rubric"
                checked={s.extraPrayers}
                onChange={(e) => s.patch({ extraPrayers: e.target.checked })}
              />
              Full exhortation before the Confession
            </label>
            <label className="flex items-center gap-3 min-h-11 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-rubric"
                checked={!!s.marianAnthems}
                onChange={(e) => s.patch({ marianAnthems: e.target.checked })}
              />
              Marian anthem after the third collect
            </label>
            <p className="pl-7 text-xs leading-snug text-ink-soft">
              Alma Redemptoris Mater, Ave Regina caelorum, Regina caeli, or Salve Regina, according to
              the season, each beginning at Evening Prayer on the eve of its season. None is said from
              Maundy Thursday until Evening Prayer on Easter Even.
            </p>
            <label className="flex items-center gap-3 min-h-11 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-rubric"
                checked={s.hymns !== false}
                onChange={(e) => s.patch({ hymns: e.target.checked })}
              />
              Hymn before Benedictus and Magnificat
            </label>
            <p className="pl-7 text-xs leading-snug text-ink-soft">
              From The Hymnal, 1916. A red-letter day has its own hymn. A memorial day has a hymn for
              that saint. Other days follow the season, and a green weekday is a morning or evening hymn.
            </p>
            <label className="flex items-center gap-3 min-h-11 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-rubric"
                checked={!!s.layReader}
                onChange={(e) => s.patch({ layReader: e.target.checked })}
              />
              Said by a lay reader
            </label>
            <p className="pl-7 text-xs leading-snug text-ink-soft">
              For saying the office without a priest. The Collect “Grant, we beseech thee, merciful
              Lord” is said in place of the Absolution, and “O Lord, hear our prayer” in place of “The
              Lord be with you.”
            </p>
            <Seg<"sm" | "md" | "lg">
              value={s.fontSize}
              onChange={(fontSize) => s.patch({ fontSize })}
              options={[
                { id: "sm", label: "Small" },
                { id: "md", label: "Medium" },
                { id: "lg", label: "Large" },
              ]}
            />
          </Row>
          <Row
            label="Prayer lists"
            hint="Said in the Prayer for all Conditions of Men and the General Thanksgiving, in place of the words in brackets. The rest of each prayer stays as printed in 1928. The lists stay in this browser."
          >
            <ListEditor
              label="Those for whom prayers are desired"
              placeholder="A name or an intention"
              items={s.intercessions ?? []}
              onChange={(intercessions) => s.patch({ intercessions })}
            />
            <ListEditor
              label="Thanksgivings"
              placeholder="A mercy to give thanks for"
              items={s.thanksgivings ?? []}
              onChange={(thanksgivings) => s.patch({ thanksgivings })}
            />
          </Row>
          <Row
            label="Appearance"
            hint="Auto follows your device. The office is often said before dawn and after dark."
          >
            <Seg<ThemeId>
              value={s.theme ?? "auto"}
              onChange={(theme) => s.patch({ theme })}
              options={[
                { id: "auto", label: "Auto" },
                { id: "light", label: "Light" },
                { id: "dark", label: "Dark" },
              ]}
            />
          </Row>
          <Row
            label="RSVP reading"
            hint="One word at a time, for a Bible chapter, a daily lesson, or a homily part. Speed is words a minute."
          >
            <Seg<"200" | "300" | "400" | "500">
              value={String(s.rsvpWpm ?? 300) as "200" | "300" | "400" | "500"}
              onChange={(v) => s.patch({ rsvpWpm: Number(v) })}
              options={[
                { id: "200", label: "200" },
                { id: "300", label: "300" },
                { id: "400", label: "400" },
                { id: "500", label: "500" },
              ]}
            />
            <Seg<RsvpTheme>
              value={s.rsvpTheme ?? "parchment"}
              onChange={(rsvpTheme) => s.patch({ rsvpTheme })}
              options={[
                { id: "parchment", label: "Parchment" },
                { id: "night", label: "Night" },
                { id: "lamp", label: "Lamp" },
              ]}
            />
          </Row>
          <p className="mt-6 text-xs text-muted leading-relaxed">
            The Daily Office according to the 1928 Book of Common Prayer. Psalms may be read from the
            Prayer Book Psalter or from the public-domain King James Version and World English Bible
            (with Apocrypha). This is an independent book of devotion, not an official publication of
            any church or denomination, and it is offered as is, without warranty of any kind.
          </p>
          <p className="mt-3 text-xs text-muted leading-relaxed">
            Preferences stay in this browser. Nothing is collected here: there is no account, no
            advertising and no analytics. GitHub, which hosts the site, logs visitors’ IP addresses
            for security, as its{" "}
            <a
              href={GITHUB_PRIVACY}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              privacy statement
            </a>{" "}
            explains.
          </p>
          <p className="mt-3 text-xs text-muted leading-relaxed">
            Set in EB Garamond and Source Sans 3, under the SIL Open Font License. The code is
            MIT-licensed, and the texts are in the public domain. See the{" "}
            <a
              href={asset("third-party-licenses.txt")}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              notices for the fonts and libraries
            </a>
            .
          </p>
            <OfflineSection />
          <Link
            to="/guide"
            onClick={onClose}
            className="mt-6 min-h-11 w-full rounded-[var(--radius-md)] bg-paper-deep px-3 font-ui text-sm text-ink flex items-center justify-center"
          >
            Open the first-time guide
          </Link>
        </div>
      </aside>
    </>
  );
}
