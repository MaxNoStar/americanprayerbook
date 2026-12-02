import { useState } from "react";
import { BracketedPrayer } from "./BracketedPrayer";
import { Rubric } from "./Rubric";
import * as L from "@/data/liturgy";
import * as Lit from "@/data/litany";
import { useOfficeStore } from "@/lib/office/settings";
import type { AfterCollectsId, OfficeId } from "@/lib/office/types";
import { cn } from "@/lib/utils";

function Petition({ v, r }: { v: string; r?: string }) {
  return (
    <div className="my-3">
      <p>{v}</p>
      {r ? <p className="italic text-ink-soft mt-1">{r}</p> : null}
    </div>
  );
}

function PetitionList({ rows }: { rows: Lit.Petition[] }) {
  return (
    <div className="my-4">
      {rows.map((p, i) => (
        <Petition key={`${p.v.slice(0, 40)}-${i}`} v={p.v} r={p.r} />
      ))}
    </div>
  );
}

export function LitanyOffice() {
  return (
    <section className="my-8" id="litany">
      <h3 className="font-display text-center text-lg tracking-wide mb-2">The Litany</h3>
      <p className="text-center font-display tracking-wide text-sm text-ink-soft mb-4">
        or General Supplication
      </p>
      <Rubric>{Lit.LITANY_RUBRIC}</Rubric>
      <PetitionList rows={Lit.LITANY_INVOCATIONS} />
      <Petition v={Lit.LITANY_SPARE.v} r={Lit.LITANY_SPARE.r} />
      <PetitionList rows={Lit.LITANY_DELIVER} />
      <PetitionList rows={Lit.LITANY_INTERCESSIONS} />
      <PetitionList rows={Lit.LITANY_AGNUS} />
      <PetitionList rows={Lit.LITANY_KYRIE} />
      <Rubric>Then shall the Minister, and the People with him, say the Lord’s Prayer.</Rubric>
      <p className="drop my-4 whitespace-pre-wrap">{Lit.LITANY_LORDS_PRAYER}</p>
      <Rubric>
        The Minister may, at his discretion, omit all that followeth, to the Prayer, We humbly
        beseech thee, O Father.
      </Rubric>
      <Petition v={Lit.LITANY_DEAL.v} r={Lit.LITANY_DEAL.r} />
      <p className="my-3">Let us pray.</p>
      <p className="drop my-4">{Lit.LITANY_MERCIFUL_FATHER}</p>
      <PetitionList rows={Lit.LITANY_ARISE} />
      <p className="my-3">Let us pray.</p>
      <p className="drop my-4">{Lit.LITANY_HUMBLY}</p>
      <Rubric>The Minister may end the Litany here, or add other prayers from this Book.</Rubric>
    </section>
  );
}

export function PenitentialOffice({ afterLitany }: { afterLitany?: boolean }) {
  return (
    <section className="my-8" id="penitential">
      <h3 className="font-display text-center text-lg tracking-wide mb-2">A Penitential Office</h3>
      <p className="text-center font-display tracking-wide text-sm text-ink-soft mb-4">
        for Ash Wednesday
      </p>
      <Rubric>{Lit.PENITENTIAL_RUBRIC}</Rubric>
      <Rubric>The Minister and the People kneeling, then shall be said by them this Psalm following.</Rubric>
      <h4 className="font-display text-center text-base mt-6 mb-3">Miserere mei, Deus. Psalm 51.</h4>
      <div className="space-y-1.5 my-4">
        {Lit.PENITENTIAL_PSALM.map((ln, i) => (
          <p key={i} className="whitespace-pre-wrap">
            {ln}
          </p>
        ))}
      </div>
      <p className="mt-4 italic text-ink-soft">{L.GLORIA_PATRI}</p>
      {afterLitany ? (
        <Rubric>
          If the Litany hath been already said, the Minister may pass at once to O Lord, save thy
          servants.
        </Rubric>
      ) : (
        <>
          <div className="my-6 space-y-2">
            <p>Lord, have mercy upon us.</p>
            <p className="italic text-ink-soft">Christ, have mercy upon us.</p>
            <p>Lord, have mercy upon us.</p>
          </div>
          <p className="drop my-4">{Lit.LITANY_LORDS_PRAYER}</p>
        </>
      )}
      <PetitionList rows={Lit.PENITENTIAL_VERSICLES} />
      <p className="my-3">Let us pray.</p>
      <p className="drop my-4">{Lit.PENITENTIAL_SPARE}</p>
      <p className="drop my-4">{Lit.PENITENTIAL_MIGHTY}</p>
      <Rubric>Then shall the People say this that followeth, after the Minister.</Rubric>
      <p className="drop my-4">{Lit.PENITENTIAL_TURN}</p>
      <Rubric>Then the Minister shall say,</Rubric>
      <p className="drop my-4">{Lit.PENITENTIAL_NATURE}</p>
      <p className="drop my-4">{Lit.PENITENTIAL_BLESSING}</p>
    </section>
  );
}

function StandardPrayers({ office }: { office: OfficeId }) {
  const [president, setPresident] = useState<"ruler" | "governor">("ruler");
  const intercessions = useOfficeStore((s) => s.intercessions);
  const thanksgivings = useOfficeStore((s) => s.thanksgivings);
  return (
    <>
      <section className="my-8">
        <h3 className="font-display text-center text-lg mb-3">
          A Prayer for The President of the United States, and all in Civil Authority
        </h3>
        {office === "mp" ? (
          <>
            <div className="flex justify-center my-4">
              <div className="flex flex-wrap justify-center rounded-full bg-paper-deep p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setPresident("ruler")}
                  className={cn(
                    "min-h-11 px-4 text-sm rounded-full font-ui",
                    president === "ruler" ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
                  )}
                >
                  High and mighty Ruler
                </button>
                <button
                  type="button"
                  onClick={() => setPresident("governor")}
                  className={cn(
                    "min-h-11 px-4 text-sm rounded-full font-ui",
                    president === "governor" ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
                  )}
                >
                  O Lord our Governor
                </button>
              </div>
            </div>
            <p className="drop">
              {president === "ruler" ? L.PRAYER_PRESIDENT : L.PRAYER_PRESIDENT_GOVERNOR}
            </p>
          </>
        ) : (
          <p className="drop">{L.PRAYER_PRESIDENT_EP}</p>
        )}
      </section>
      <section className="my-8">
        <h3 className="font-display text-center text-lg mb-3">A Prayer for the Clergy and People</h3>
        <p className="drop">{L.PRAYER_CLERGY}</p>
      </section>
      <BracketedPrayer title="A Prayer for all Conditions of Men" prayer={L.PRAYER_ALL_CONDITIONS} names={intercessions} />
      <BracketedPrayer title="A General Thanksgiving" prayer={L.GENERAL_THANKSGIVING} names={thanksgivings} />
      <section className="my-8">
        <h3 className="font-display text-center text-lg mb-3">A Prayer of St. Chrysostom</h3>
        <p className="drop">{L.CHRYSOSTOM}</p>
      </section>
    </>
  );
}

const AFTER_OPTIONS: { id: AfterCollectsId; label: string }[] = [
  { id: "prayers", label: "The Prayers" },
  { id: "litany", label: "The Litany" },
  { id: "penitential", label: "Penitential Office" },
  { id: "both", label: "Litany & Penitential" },
];

export function AfterCollects({
  office,
  value,
  onChange,
}: {
  office: OfficeId;
  value: AfterCollectsId;
  onChange: (v: AfterCollectsId) => void;
}) {
  return (
    <div className="my-8">
      <Rubric>
        After the third Collect, the following Prayers shall be omitted here when the Litany is
        said. The Litany, or the Penitential Office, or both, may be used at this place.
      </Rubric>
      <div className="grid grid-cols-2 gap-1 my-4 rounded-[var(--radius-md)] bg-paper-deep p-1">
        {AFTER_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={cn(
              "min-h-11 px-2 text-sm rounded-[var(--radius-sm)] font-ui leading-tight",
              value === o.id ? "bg-paper text-ink shadow-[var(--shadow-border)]" : "text-muted",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      {value === "prayers" ? <StandardPrayers office={office} /> : null}
      {value === "litany" || value === "both" ? <LitanyOffice /> : null}
      {value === "penitential" || value === "both" ? (
        <PenitentialOffice afterLitany={value === "both"} />
      ) : null}
      {value === "litany" ? (
        <section className="my-8">
          <h3 className="font-display text-center text-lg mb-3">A Prayer of St. Chrysostom</h3>
          <p className="drop">{L.CHRYSOSTOM}</p>
        </section>
      ) : null}
    </div>
  );
}
