import { ROSARY_COLORS, ROSARY_COLOR_IDS, type RosaryColorSpec } from "@/lib/office/rosary-beads";
import type { RosaryFinishId } from "@/lib/office/types";
import { useSetting } from "@/lib/office/use-setting";
import { cn } from "@/lib/utils";
import { Choice, Row } from "./controls";

function swatchStyle(spec: RosaryColorSpec, finish: RosaryFinishId): string {
  switch (finish) {
    case "marble":
      return [
        "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.58) 0%, transparent 34%)",
        `linear-gradient(128deg, transparent 22%, ${spec.vein}d8 36%, transparent 48%, ${spec.deep}cc 62%, ${spec.vein}b8 74%, transparent 86%)`,
        `radial-gradient(circle at 38% 34%, ${spec.sheen} 0%, ${spec.base} 52%, ${spec.deep} 100%)`,
      ].join(", ");
    case "solid":
      return [
        "radial-gradient(circle at 30% 26%, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.12) 26%, transparent 45%)",
        `radial-gradient(circle at 40% 36%, ${spec.sheen} 0%, ${spec.base} 48%, ${spec.deep} 100%)`,
      ].join(", ");
    case "wood":
      return [
        "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.22) 0%, transparent 42%)",
        `repeating-linear-gradient(108deg, transparent 0px, transparent 3px, ${spec.deep}66 4px, ${spec.vein}40 5.5px, transparent 7px)`,
        `radial-gradient(circle at 42% 38%, ${spec.sheen} 0%, ${spec.base} 56%, ${spec.deep} 100%)`,
      ].join(", ");
    case "pearl":
      return [
        "radial-gradient(circle at 30% 26%, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.24) 30%, transparent 52%)",
        `radial-gradient(circle at 72% 76%, ${spec.vein}bb 0%, transparent 50%)`,
        `radial-gradient(circle at 45% 42%, ${spec.vein} 0%, ${spec.sheen} 34%, ${spec.base} 72%, ${spec.deep} 100%)`,
      ].join(", ");
  }
}

/** How the Rosary is displayed and how its three-dimensional beads are crafted. */
export function RosarySettings() {
  const [view] = useSetting("rosaryView");
  const [color, setColor] = useSetting("rosaryColor");
  const [finish] = useSetting("rosaryFinish");

  return (
    <Row
      label="Rosary"
      hint="The Rosary may be prayed with three-dimensional beads that move and may be handled on screen, or in the classic flat layout. Bead color, finish and metal apply to the three-dimensional beads."
    >
      <Choice
        name="rosaryView"
        options={[
          { id: "beads", label: "3D beads" },
          { id: "classic", label: "Classic" },
        ]}
      />

      {view === "beads" ? (
        <div className="mt-2 flex flex-col gap-3">
          <div>
            <p className="font-ui text-xs text-muted mb-2">
              Bead color: <span className="text-ink">{ROSARY_COLORS[color].label}</span>
            </p>
            <div className="grid grid-cols-4 gap-2" role="group" aria-label="Bead color">
              {ROSARY_COLOR_IDS.map((id) => {
                const spec = ROSARY_COLORS[id];
                const selected = color === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={spec.label}
                    onClick={() => setColor(id)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1.5 min-h-11 rounded-[var(--radius-md)] py-2 px-1 transition-colors duration-150",
                      selected ? "bg-paper-deep text-ink" : "text-muted hover:bg-paper-deep/60",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "size-7 rounded-full transition-transform duration-150",
                        selected
                          ? "ring-2 ring-rubric ring-offset-2 ring-offset-paper-deep scale-105"
                          : "ring-1 ring-ink/15",
                      )}
                      style={{ background: swatchStyle(spec, finish) }}
                    />
                    <span className="font-ui text-[0.72rem] leading-none">{spec.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="font-ui text-xs text-muted mb-1.5">Bead finish</p>
            <Choice
              name="rosaryFinish"
              options={[
                { id: "marble", label: "Marble" },
                { id: "solid", label: "Solid" },
                { id: "wood", label: "Wood" },
                { id: "pearl", label: "Pearl" },
              ]}
            />
          </div>

          <div>
            <p className="font-ui text-xs text-muted mb-1.5">Cross and chain</p>
            <Choice
              name="rosaryMetal"
              options={[
                { id: "silver", label: "Silver" },
                { id: "brass", label: "Brass" },
              ]}
            />
          </div>
        </div>
      ) : null}
    </Row>
  );
}
