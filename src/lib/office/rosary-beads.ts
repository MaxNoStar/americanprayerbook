import type { RosaryStep } from "../../data/rosary.ts";
import type { RosaryColorId, RosaryKind, RosaryMetalId } from "./types.ts";

export type RosaryModel = "anglican" | "five-decade";

export type RosaryNodeKind =
  | "cross"
  | "crucifix"
  | "medal"
  | "invitatory"
  | "cruciform"
  | "week"
  | "large"
  | "small";

export type RosaryColorSpec = {
  id: RosaryColorId;
  label: string;
  base: string;
  vein: string;
  deep: string;
  sheen: string;
};

export type RosaryMetalSpec = {
  id: RosaryMetalId;
  label: string;
  base: string;
  accent: string;
  dark: string;
  metalness: number;
  roughness: number;
};

export const ROSARY_COLOR_IDS: readonly RosaryColorId[] = [
  "blue",
  "ivory",
  "garnet",
  "violet",
  "forest",
  "walnut",
  "obsidian",
  "rose",
];

/** Eight liturgical bead palettes, from Marian lapis blue to antique rose. */
export const ROSARY_COLORS: Record<RosaryColorId, RosaryColorSpec> = {
  blue: {
    id: "blue",
    label: "Blue",
    base: "#264c82",
    vein: "#f3eee4",
    deep: "#142a4c",
    sheen: "#7ca6da",
  },
  ivory: {
    id: "ivory",
    label: "Ivory",
    base: "#e5dac5",
    vein: "#fbf7ef",
    deep: "#b3a182",
    sheen: "#ffffff",
  },
  garnet: {
    id: "garnet",
    label: "Garnet",
    base: "#7a212f",
    vein: "#ecd3d4",
    deep: "#420f17",
    sheen: "#c66170",
  },
  violet: {
    id: "violet",
    label: "Violet",
    base: "#4f326b",
    vein: "#e8dff0",
    deep: "#28153b",
    sheen: "#9b7ab8",
  },
  forest: {
    id: "forest",
    label: "Forest",
    base: "#234c3c",
    vein: "#dfe7de",
    deep: "#10281f",
    sheen: "#6ba088",
  },
  walnut: {
    id: "walnut",
    label: "Walnut",
    base: "#694429",
    vein: "#d4ae86",
    deep: "#382111",
    sheen: "#a87c54",
  },
  obsidian: {
    id: "obsidian",
    label: "Obsidian",
    base: "#27292f",
    vein: "#bfb9af",
    deep: "#101115",
    sheen: "#787e8c",
  },
  rose: {
    id: "rose",
    label: "Rose",
    base: "#a95b6a",
    vein: "#f5e4e7",
    deep: "#682d39",
    sheen: "#e1a1ae",
  },
};

export const ROSARY_METALS: Record<RosaryMetalId, RosaryMetalSpec> = {
  silver: {
    id: "silver",
    label: "Silver",
    base: "#b6bec9",
    accent: "#eef2f8",
    dark: "#656e7b",
    metalness: 0.92,
    roughness: 0.22,
  },
  brass: {
    id: "brass",
    label: "Brass",
    base: "#c89b49",
    accent: "#efd695",
    dark: "#74541f",
    metalness: 0.88,
    roughness: 0.26,
  },
};

export type RosaryNode = {
  index: number;
  kind: RosaryNodeKind;
  x: number;
  y: number;
  z: number;
  radius: number;
  label: string;
};

export type RosaryBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
};

export type RosaryLoopBounds = {
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
};

export type RosaryLayout = {
  model: RosaryModel;
  nodes: RosaryNode[];
  edges: [number, number][];
  bounds: RosaryBounds;
};

export function rosaryModelFor(kind: RosaryKind): RosaryModel {
  return kind === "anglican" ? "anglican" : "five-decade";
}

function centerLayout(
  model: RosaryModel,
  rawNodes: RosaryNode[],
  edges: [number, number][],
): RosaryLayout {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const n of rawNodes) {
    const padX = n.kind === "cross" || n.kind === "crucifix" ? 0.38 : n.radius;
    const padY =
      n.kind === "cross" || n.kind === "crucifix" ? 0.6 : n.kind === "medal" ? 0.27 : n.radius;
    if (n.x - padX < minX) minX = n.x - padX;
    if (n.x + padX > maxX) maxX = n.x + padX;
    if (n.y - padY < minY) minY = n.y - padY;
    if (n.y + padY > maxY) maxY = n.y + padY;
  }

  const shiftX = (minX + maxX) / 2;
  const shiftY = (minY + maxY) / 2;
  const nodes = rawNodes.map((n) => ({
    ...n,
    x: n.x - shiftX,
    y: n.y - shiftY,
  }));

  const bounds: RosaryBounds = {
    minX: minX - shiftX,
    maxX: maxX - shiftX,
    minY: minY - shiftY,
    maxY: maxY - shiftY,
    width: maxX - minX,
    height: maxY - minY,
  };

  return { model, nodes, edges, bounds };
}

function sampleClosedCurve(
  pointAt: (u: number) => [number, number, number],
  samples = 1024,
): { cumulative: number[]; points: [number, number, number][]; total: number } {
  const points: [number, number, number][] = [];
  const cumulative: number[] = [0];
  let total = 0;

  for (let i = 0; i <= samples; i++) {
    const p = pointAt(i / samples);
    points.push(p);
    if (i > 0) {
      const prev = points[i - 1]!;
      total += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
      cumulative.push(total);
    }
  }
  return { cumulative, points, total };
}

function pointAtArcFraction(
  curve: { cumulative: number[]; points: [number, number, number][]; total: number },
  fraction: number,
): [number, number, number] {
  const target = ((fraction % 1) + 1) % 1 * curve.total;
  const { cumulative, points } = curve;
  let lo = 0;
  let hi = cumulative.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cumulative[mid]! <= target) lo = mid;
    else hi = mid;
  }
  const segLen = cumulative[hi]! - cumulative[lo]!;
  const t = segLen > 0 ? (target - cumulative[lo]!) / segLen : 0;
  const a = points[lo]!;
  const b = points[hi]!;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function buildAnglicanLayout(): RosaryLayout {
  const rx = 2.15;
  const ry = 2.25;
  const cy = 0.85;

  // Slightly wider breathing gaps flanking each of the four cruciform beads.
  const gapWeight = 1.52;
  const weekStepWeight = 1.0;
  const quadrantWeight = 2 * gapWeight + 6 * weekStepWeight;
  const totalWeight = 4 * quadrantWeight;

  const curve = sampleClosedCurve((u) => {
    const theta = -Math.PI / 2 - u * Math.PI * 2;
    const x = rx * Math.cos(theta);
    const y = cy + ry * Math.sin(theta);
    const z = 0.04 * Math.cos(theta * 2);
    return [x, y, z];
  });

  const nodes: RosaryNode[] = [
    { index: 0, kind: "cross", x: 0, y: -3.12, z: 0.02, radius: 0.42, label: "The Cross" },
    { index: 1, kind: "invitatory", x: 0, y: -2.08, z: 0.01, radius: 0.172, label: "The Invitatory" },
  ];

  let cursor = 0;
  for (let w = 1; w <= 4; w++) {
    const [cx, cY, cz] = pointAtArcFraction(curve, cursor / totalWeight);
    nodes.push({
      index: nodes.length,
      kind: "cruciform",
      x: cx,
      y: cY,
      z: cz,
      radius: 0.185,
      label: `Cruciform ${w}`,
    });
    cursor += gapWeight;

    for (let i = 1; i <= 7; i++) {
      const [wx, wy, wz] = pointAtArcFraction(curve, cursor / totalWeight);
      nodes.push({
        index: nodes.length,
        kind: "week",
        x: wx,
        y: wy,
        z: wz,
        radius: 0.145,
        label: `Week ${w}, bead ${i}`,
      });
      cursor += i < 7 ? weekStepWeight : gapWeight;
    }
  }

  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
  ];
  for (let i = 2; i < 33; i++) {
    edges.push([i, i + 1]);
  }
  edges.push([33, 2]);

  return centerLayout("anglican", nodes, edges);
}

export type RosaryStepTarget =
  | { type: "node"; node: number }
  | { type: "chain"; from: number; to: number };

export type RosarySpotProgress = {
  index: number;
  total: number;
};

function sampleOpenCurve(
  pointAt: (u: number) => [number, number, number],
  samples = 1024,
): { cumulative: number[]; points: [number, number, number][]; total: number } {
  const points: [number, number, number][] = [];
  const cumulative: number[] = [0];
  let total = 0;

  for (let i = 0; i <= samples; i++) {
    const p = pointAt(i / samples);
    points.push(p);
    if (i > 0) {
      const prev = points[i - 1]!;
      total += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
      cumulative.push(total);
    }
  }
  return { cumulative, points, total };
}

function pointAtOpenArcFraction(
  curve: { cumulative: number[]; points: [number, number, number][]; total: number },
  fraction: number,
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, fraction));
  const target = clamped * curve.total;
  const { cumulative, points } = curve;
  let lo = 0;
  let hi = cumulative.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cumulative[mid]! <= target) lo = mid;
    else hi = mid;
  }
  const segLen = cumulative[hi]! - cumulative[lo]!;
  const t = segLen > 0 ? (target - cumulative[lo]!) / segLen : 0;
  const a = points[lo]!;
  const b = points[hi]!;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function cubicBezier2D(
  p0: readonly [number, number],
  c1: readonly [number, number],
  c2: readonly [number, number],
  p3: readonly [number, number],
  t: number,
): [number, number] {
  const mt = 1 - t;
  const a = mt * mt * mt;
  const b = 3 * mt * mt * t;
  const c = 3 * mt * t * t;
  const d = t * t * t;
  return [
    a * p0[0] + b * c1[0] + c * c2[0] + d * p3[0],
    a * p0[1] + b * c1[1] + c * c2[1] + d * p3[1],
  ];
}

function buildFiveDecadeLayout(): RosaryLayout {
  const medalY = -2.1;
  const eyeY = medalY + 0.2;
  const halfW = 3.1;
  const shoulderY = 4.35;
  const archTopY = 7.05;
  const lowerHandle = 1.75;
  const kappa = 0.5523;
  const archH = archTopY - shoulderY;

  // Mirrored C1 cubic Bezier loop starting at the medal's upper-left eyelet (-0.105, eyeY),
  // sweeping up and out at a natural hanging V (~41 deg), rounding the upper crown, and
  // flowing symmetrically downward into the medal's upper-right eyelet (+0.105, eyeY).
  const p0: readonly [number, number] = [-0.105, eyeY];
  const c1: readonly [number, number] = [-1.35, eyeY + 1.08];
  const shoulder: readonly [number, number] = [-halfW, eyeY + shoulderY];
  const c2: readonly [number, number] = [-halfW, eyeY + shoulderY - lowerHandle];
  const c3: readonly [number, number] = [-halfW, eyeY + shoulderY + kappa * archH];
  const c4: readonly [number, number] = [-halfW * kappa, eyeY + archTopY];
  const crown: readonly [number, number] = [0, eyeY + archTopY];

  const halfPoint = (s: number): [number, number] => {
    if (s <= 0.55) {
      return cubicBezier2D(p0, c1, c2, shoulder, s / 0.55);
    }
    return cubicBezier2D(shoulder, c3, c4, crown, (s - 0.55) / 0.45);
  };

  const curve = sampleOpenCurve((u) => {
    const z = 0.02 + 0.02 * Math.sin(u * Math.PI) * Math.cos(u * Math.PI * 4);
    if (u <= 0.5) {
      const [x, y] = halfPoint(u * 2);
      return [x, y, z];
    }
    const [x, y] = halfPoint((1 - u) * 2);
    return [-x, y, z];
  });

  // Pendant tail hanging straight down from the medal's bottom eyelet to the Crucifix.
  // Crucifix (0) -> OF 1 (1) -> 3 HMs (2, 3, 4) -> OF 2 / Decade 1 OF (5) -> Medal (6).
  const nodes: RosaryNode[] = [
    { index: 0, kind: "crucifix", x: 0, y: medalY - 3.36, z: 0.02, radius: 0.44, label: "The Crucifix" },
    { index: 1, kind: "large", x: 0, y: medalY - 2.44, z: 0.01, radius: 0.135, label: "Opening Our Father" },
    { index: 2, kind: "small", x: 0, y: medalY - 1.89, z: 0.01, radius: 0.095, label: "Hail Mary for Faith" },
    { index: 3, kind: "small", x: 0, y: medalY - 1.56, z: 0.01, radius: 0.095, label: "Hail Mary for Hope" },
    { index: 4, kind: "small", x: 0, y: medalY - 1.23, z: 0.01, radius: 0.095, label: "Hail Mary for Charity" },
    { index: 5, kind: "large", x: 0, y: medalY - 0.68, z: 0.01, radius: 0.135, label: "First Decade Our Father" },
    { index: 6, kind: "medal", x: 0, y: medalY, z: 0.02, radius: 0.22, label: "The Centerpiece Medal" },
  ];

  // Loop intervals: 55 edges around from Medal (6) -> 7..60 -> Medal (6).
  // Generous spacing leaves visible metallic chain links between adjacent Hail Mary beads,
  // with wider chain spans flanking each Our Father bead and the centerpiece medal.
  const smallStep = 1.0;
  const largeGap = 1.75;
  const medalGap = 1.7;

  // Build ordered loop node descriptors (54 beads: nodes 7..60) with step weights before each bead.
  type LoopItem = { kind: "small" | "large"; label: string; gapBefore: number };
  const loopItems: LoopItem[] = [];
  for (let d = 1; d <= 5; d++) {
    if (d > 1) {
      loopItems.push({
        kind: "large",
        label: `Decade ${d} Our Father`,
        gapBefore: largeGap,
      });
    }
    for (let i = 1; i <= 10; i++) {
      loopItems.push({
        kind: "small",
        label: `Decade ${d}, Hail Mary ${i}`,
        gapBefore: i === 1 ? (d === 1 ? medalGap : largeGap) : smallStep,
      });
    }
  }

  const totalWeight = loopItems.reduce((sum, item) => sum + item.gapBefore, 0) + medalGap;
  let cursor = 0;

  for (const item of loopItems) {
    cursor += item.gapBefore;
    const [x, y, z] = pointAtOpenArcFraction(curve, cursor / totalWeight);
    nodes.push({
      index: nodes.length,
      kind: item.kind,
      x,
      y,
      z,
      radius: item.kind === "large" ? 0.135 : 0.095,
      label: item.label,
    });
  }

  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
  ];
  for (let i = 6; i < 60; i++) {
    edges.push([i, i + 1]);
  }
  edges.push([60, 6]);

  return centerLayout("five-decade", nodes, edges);
}

const ANGLICAN_LAYOUT = buildAnglicanLayout();
const FIVE_DECADE_LAYOUT = buildFiveDecadeLayout();

function pointToRectDistance(
  px: number,
  py: number,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
): number {
  const ox = Math.abs(px - cx) - halfW;
  const oy = Math.abs(py - cy) - halfH;
  if (ox <= 0 && oy <= 0) return -Math.min(-ox, -oy);
  return Math.hypot(Math.max(0, ox), Math.max(0, oy));
}

/**
 * Computes the largest clean axis-aligned rectangle centered inside a rosary's open bead ring,
 * keeping comfortable clearance from every bead (including caps and active halo) and chain segment.
 */
function computeLoopBounds(layout: RosaryLayout): RosaryLoopBounds {
  const loopNodes = layout.model === "anglican" ? layout.nodes.slice(2) : layout.nodes.slice(7);
  let cx = loopNodes.reduce((sum, n) => sum + n.x, 0) / loopNodes.length;
  const cy = loopNodes.reduce((sum, n) => sum + n.y, 0) / loopNodes.length;
  if (Math.abs(cx) < 1e-12) cx = 0;

  // Breathing clearance beyond each bead's radius (covers metallic caps and active halo ring)
  // and from chain segments so no corner encroaches on a gap between beads.
  const nodeMargin = 0.35;
  const chainMargin = 0.38;

  const fits = (halfW: number, halfH: number): boolean => {
    for (const n of layout.nodes) {
      if (pointToRectDistance(n.x, n.y, cx, cy, halfW, halfH) < n.radius + nodeMargin) {
        return false;
      }
    }
    for (const [a, b] of layout.edges) {
      const na = layout.nodes[a]!;
      const nb = layout.nodes[b]!;
      for (let k = 1; k <= 3; k++) {
        const t = k / 4;
        const x = na.x + (nb.x - na.x) * t;
        const y = na.y + (nb.y - na.y) * t;
        if (pointToRectDistance(x, y, cx, cy, halfW, halfH) < chainMargin) {
          return false;
        }
      }
    }
    return true;
  };

  let maxLoopRx = 0;
  let maxLoopRy = 0;
  for (const n of loopNodes) {
    const dx = Math.abs(n.x - cx);
    const dy = Math.abs(n.y - cy);
    if (dx > maxLoopRx) maxLoopRx = dx;
    if (dy > maxLoopRy) maxLoopRy = dy;
  }

  let bestArea = 0;
  let bestHalfW = 0;
  let bestHalfH = 0;
  const widthSteps = 160;
  for (let i = 1; i <= widthSteps; i++) {
    const halfW = (maxLoopRx * i) / widthSteps;
    if (!fits(halfW, 0.01)) continue;
    let lo = 0;
    let hi = maxLoopRy;
    for (let it = 0; it < 20; it++) {
      const mid = (lo + hi) / 2;
      if (fits(halfW, mid)) lo = mid;
      else hi = mid;
    }
    const area = 4 * halfW * lo;
    if (area > bestArea) {
      bestArea = area;
      bestHalfW = halfW;
      bestHalfH = lo;
    }
  }

  return { cx, cy, halfW: bestHalfW, halfH: bestHalfH };
}

const ANGLICAN_LOOP_BOUNDS = computeLoopBounds(ANGLICAN_LAYOUT);
const FIVE_DECADE_LOOP_BOUNDS = computeLoopBounds(FIVE_DECADE_LAYOUT);

/** Returns the deterministic 3D physical bead layout for the Anglican (34) or five-decade (61) rosary. */
export function rosaryLayout(model: RosaryModel): RosaryLayout {
  return model === "anglican" ? ANGLICAN_LAYOUT : FIVE_DECADE_LAYOUT;
}

/** Returns the largest clean inscribed rectangle centered inside the open bead ring. */
export function rosaryLoopBounds(model: RosaryModel): RosaryLoopBounds {
  return model === "anglican" ? ANGLICAN_LOOP_BOUNDS : FIVE_DECADE_LOOP_BOUNDS;
}

/** Maps a prayer step index in `steps` to its physical node index in `rosaryLayout(rosaryModelFor(kind))`. */
export function stepToNodeIndex(
  kind: RosaryKind,
  steps: readonly RosaryStep[],
  stepIndex: number,
): number {
  if (steps.length === 0) return 0;
  const clamped = Math.max(0, Math.min(steps.length - 1, stepIndex));
  const step = steps[clamped]!;

  if (kind === "anglican") {
    if (step.bead === "cross") return 0;
    if (step.bead === "invitatory") return 1;
    const week = step.decade ?? 1;
    const base = 2 + (week - 1) * 8;
    if (step.bead === "cruciform") return base;
    if (step.bead === "week") return base + (step.hailIndex ?? 1);
    return 0;
  }

  // Five-decade (both Pre-Trent and Trent).
  switch (step.id) {
    case "sign-open":
    case "creed":
    case "sign-close":
      return 0;
    case "of-open":
      return 1;
    case "hm-faith":
      return 2;
    case "hm-hope":
      return 3;
    case "hm-charity":
      return 4;
    case "gb-open":
    case "d1-of":
      return 5;
    case "hail-holy-queen":
    case "collect":
    case "st-michael":
      return 6;
    default:
      break;
  }

  const decade = step.decade ?? 0;
  if (decade >= 1 && decade <= 5) {
    if (step.id === `d${decade}-of`) {
      return decade === 1 ? 5 : 6 + (decade - 1) * 11;
    }
    if (step.bead === "small" && step.hailIndex && step.hailIndex >= 1 && step.hailIndex <= 10) {
      return 7 + (decade - 1) * 11 + (step.hailIndex - 1);
    }
    if (step.id === `d${decade}-gb` || step.id === `d${decade}-fatima`) {
      return decade < 5 ? 6 + decade * 11 : 6;
    }
  }

  return 0;
}

/** Maps a clicked/selected physical node index back to the primary prayer step index on that node. */
export function nodeToStepIndex(
  kind: RosaryKind,
  steps: readonly RosaryStep[],
  nodeIndex: number,
): number {
  if (steps.length === 0) return 0;

  const findId = (id: string): number => {
    const idx = steps.findIndex((s) => s.id === id);
    return idx >= 0 ? idx : 0;
  };

  if (kind === "anglican") {
    if (nodeIndex <= 0) return findId("a-cross");
    if (nodeIndex === 1) return findId("a-inv");
    if (nodeIndex >= 2 && nodeIndex <= 33) {
      const offset = nodeIndex - 2;
      const week = Math.floor(offset / 8) + 1;
      const rem = offset % 8;
      return rem === 0 ? findId(`a-cf${week}`) : findId(`a-w${week}-${rem}`);
    }
    return 0;
  }

  // Five-decade (both Pre-Trent and Trent).
  if (nodeIndex <= 0) return findId("sign-open");
  if (nodeIndex === 1) return findId("of-open");
  if (nodeIndex === 2) return findId("hm-faith");
  if (nodeIndex === 3) return findId("hm-hope");
  if (nodeIndex === 4) return findId("hm-charity");
  if (nodeIndex === 5) return findId("d1-of");
  if (nodeIndex === 6) {
    const queen = steps.findIndex((s) => s.id === "hail-holy-queen");
    return queen >= 0 ? queen : findId("collect");
  }
  if (nodeIndex >= 7 && nodeIndex <= 60) {
    const offset = nodeIndex - 7;
    const decade = Math.floor(offset / 11) + 1;
    const pos = offset % 11;
    if (pos < 10) return findId(`d${decade}-hm${pos + 1}`);
    return findId(`d${decade + 1}-of`);
  }
  return 0;
}

/**
 * Maps a prayer step to its physical resting place on the rosary: either a bead/cross/medal
 * node, or the chain space between two adjacent nodes (used for the Glory be and Fatima prayer).
 */
export function stepTarget(
  kind: RosaryKind,
  steps: readonly RosaryStep[],
  stepIndex: number,
): RosaryStepTarget {
  if (steps.length === 0) return { type: "node", node: 0 };
  const clamped = Math.max(0, Math.min(steps.length - 1, stepIndex));
  const step = steps[clamped]!;

  if (kind !== "anglican") {
    if (step.id === "gb-open") {
      return { type: "chain", from: 4, to: 5 };
    }
    const decade = step.decade ?? 0;
    if (
      decade >= 1 &&
      decade <= 5 &&
      (step.id === `d${decade}-gb` || step.id === `d${decade}-fatima`)
    ) {
      return decade < 5
        ? { type: "chain", from: 6 + decade * 11 - 1, to: 6 + decade * 11 }
        : { type: "chain", from: 60, to: 6 };
    }
  }

  return { type: "node", node: stepToNodeIndex(kind, steps, clamped) };
}

export function sameStepTarget(a: RosaryStepTarget, b: RosaryStepTarget): boolean {
  if (a.type !== b.type) return false;
  return a.type === "node"
    ? a.node === (b as { type: "node"; node: number }).node
    : a.from === (b as { type: "chain"; from: number; to: number }).from &&
        a.to === (b as { type: "chain"; from: number; to: number }).to;
}

/**
 * Returns the 1-based position and total count of consecutive steps that share the same
 * physical bead or chain space (e.g. Glory be and the Fatima prayer on the chain gap, or
 * Sign of the Cross and Apostles' Creed on the Crucifix).
 */
export function stepSpotProgress(
  kind: RosaryKind,
  steps: readonly RosaryStep[],
  stepIndex: number,
): RosarySpotProgress {
  if (steps.length === 0) return { index: 1, total: 1 };
  const clamped = Math.max(0, Math.min(steps.length - 1, stepIndex));
  const target = stepTarget(kind, steps, clamped);
  let start = clamped;
  while (start > 0 && sameStepTarget(stepTarget(kind, steps, start - 1), target)) {
    start--;
  }
  let end = clamped;
  while (end < steps.length - 1 && sameStepTarget(stepTarget(kind, steps, end + 1), target)) {
    end++;
  }
  return { index: clamped - start + 1, total: end - start + 1 };
}

/**
 * Resolves a tap/click on `tappedNodeIndex` into the next step index:
 * - Tapping the active bead advances by one step.
 * - While on a chain space (Glory be / Fatima prayer), tapping the bead ahead advances through
 *   those chain prayers and then onto that bead.
 * - When the next step moves onto the chain space leading into `tappedNodeIndex`, or directly
 *   onto `tappedNodeIndex`, advance sequentially so closing prayers are never skipped.
 * - Any out-of-sequence tap jumps directly to the primary prayer on that bead (e.g. starting
 *   directly on any Mystery's Our Father bead).
 */
export function selectNodeStep(
  kind: RosaryKind,
  steps: readonly RosaryStep[],
  currentStepIndex: number,
  tappedNodeIndex: number,
): number {
  if (steps.length === 0) return 0;
  const current = Math.max(0, Math.min(steps.length - 1, currentStepIndex));
  const curTarget = stepTarget(kind, steps, current);
  const next = Math.min(steps.length - 1, current + 1);
  const nextTarget = stepTarget(kind, steps, next);

  if (curTarget.type === "node" && curTarget.node === tappedNodeIndex) {
    return next;
  }
  if (curTarget.type === "chain" && curTarget.to === tappedNodeIndex) {
    return next;
  }
  if (next !== current && nextTarget.type === "chain" && nextTarget.to === tappedNodeIndex) {
    return next;
  }
  if (next !== current && nextTarget.type === "node" && nextTarget.node === tappedNodeIndex) {
    return next;
  }
  return nodeToStepIndex(kind, steps, tappedNodeIndex);
}

/**
 * Physical node indices already prayed prior to `stepIndex`, excluding the
 * currently active node so progress around the loop stays clear at a glance.
 * On a chain space, the completed decade's 10th Hail Mary is marked passed while
 * the upcoming Our Father bead (or medal) remains unlit until its prayer begins.
 */
export function passedNodeIndices(
  kind: RosaryKind,
  steps: readonly RosaryStep[],
  stepIndex: number,
): Set<number> {
  const passed = new Set<number>();
  if (steps.length === 0 || stepIndex <= 0) return passed;
  const clamped = Math.max(0, Math.min(steps.length - 1, stepIndex));
  const active = stepTarget(kind, steps, clamped);
  const activeNode = active.type === "node" ? active.node : -1;
  for (let i = 0; i < clamped; i++) {
    const t = stepTarget(kind, steps, i);
    if (t.type === "node" && t.node !== activeNode) {
      passed.add(t.node);
    }
  }
  return passed;
}

export const ROSARY_MIN_ZOOM = 1;
export const ROSARY_MAX_ZOOM = 3.8;
export const ROSARY_ZOOM_DOCK_END = 1.85;
/** Screen-space vertical NDC where the active bead rests when zoomed in (~68% down from top). */
export const ROSARY_ZOOM_ACTIVE_NDC_Y = -0.36;

export type ScreenRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type RosaryOverlayRect = ScreenRect & {
  zoomProgress: number;
};

export type DesktopFramingMetrics = {
  /** Floating top chrome height in px at 1x overview. */
  overviewTop: number;
  /** Floating bottom pill dock height + margin in px at 1x overview. */
  overviewBottom: number;
  /** True when the desktop illuminated side-folio text column is visible at 1x overview. */
  overviewSideFolio?: boolean;
  /** Legacy fallback: floating right card width + margin in px when `overviewSideFolio` is omitted. */
  overviewRight?: number;
  /** Total top clearance in px when zoomed (top chrome + top reading band). */
  zoomTop: number;
  /** Floating bottom pill dock clearance in px when zoomed. */
  zoomBottom: number;
};

export type DesktopSpreadLayout = {
  /** Left offset in px of the recto (right) prayer folio within the canvas stage. */
  folioLeft: number;
  /** Width in px of the prayer folio column. */
  folioWidth: number;
  /** Center gutter in px separating the 3D rosary from the prayer folio. */
  gutter: number;
  /** Left offset in px of the delicate vertical spine rule inside the gutter. */
  spineLeft: number;
  /** Outer left margin in px beside the projected 1x rosary. */
  outerMargin: number;
  /** Exact projected 1x rosary width in px matching `RosaryCanvas.computeBaseCamZ()`. */
  rosaryWidth: number;
};

export type RosaryCameraFraming = {
  fitWidth: number;
  fitHeight: number;
  overviewNdcX: number;
  overviewNdcY: number;
  zoomNdcX: number;
  zoomNdcY: number;
  spread: DesktopSpreadLayout | null;
};

export type RosaryZoomTargetFraming = {
  visibleWidthAtZoom?: number;
  overviewNdcX?: number;
  overviewNdcY?: number;
  zoomNdcX?: number;
  zoomNdcY?: number;
};

function finiteNonNeg(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function finiteOr(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? value || 0 : fallback;
}

/**
 * Computes safe-area camera fitting dimensions, NDC framing targets, and illuminated book-spread
 * geometry for the full-bleed desktop rosary canvas. Overview dimensions and spread layout depend
 * strictly on overview chrome metrics so base camera distance remains constant across overview
 * and zoom transitions.
 */
export function rosaryDesktopFraming(
  viewWidth: number,
  viewHeight: number,
  metrics: DesktopFramingMetrics,
  model: RosaryModel,
): RosaryCameraFraming {
  const viewW = Number.isFinite(viewWidth) ? Math.max(1, viewWidth) : 1;
  const viewH = Number.isFinite(viewHeight) ? Math.max(1, viewHeight) : 1;
  const overviewTop = finiteNonNeg(metrics.overviewTop);
  const overviewBottom = finiteNonNeg(metrics.overviewBottom);
  const overviewRight = finiteNonNeg(metrics.overviewRight ?? 0);
  const zoomTop = finiteNonNeg(metrics.zoomTop);
  const zoomBottom = finiteNonNeg(metrics.zoomBottom);

  const fitHeight = Math.max(200, viewH - overviewTop - overviewBottom);
  const overviewCenterY = (overviewTop + (viewH - overviewBottom)) * 0.5;
  const rawOverviewNdcY = 1 - (overviewCenterY / viewH) * 2;
  const overviewNdcY = Math.max(-0.45, Math.min(0.25, rawOverviewNdcY)) || 0;

  let fitWidth: number;
  let overviewNdcX = 0;
  let spread: DesktopSpreadLayout | null = null;

  if (metrics.overviewSideFolio === true && viewW >= 680) {
    const folioWidth = Math.max(320, Math.min(432, Math.round(viewW * 0.34)));
    const gutter = Math.max(44, Math.min(88, Math.round(viewW * 0.055)));
    const outerPad = 24;
    fitWidth = Math.max(200, viewW - outerPad * 2 - gutter - folioWidth);

    // Exact projected 1x rosary width matching RosaryCanvas.computeBaseCamZ()
    // (fov = 32 deg, margin = 1.09, baseCamZ = max(distY, distX) + 0.4).
    const { bounds } = rosaryLayout(model);
    const aspect = viewW / viewH;
    const halfTanV = Math.tan((32 * Math.PI) / 360);
    const halfTanH = halfTanV * aspect;
    const heightRatio = Math.max(0.25, fitHeight / viewH);
    const widthRatio = Math.max(0.25, fitWidth / viewW);
    const distY = (bounds.height * 1.09) / (2 * halfTanV * heightRatio);
    const distX = (bounds.width * 1.09) / (2 * halfTanH * widthRatio);
    const baseCamZ = Math.max(distY, distX) + 0.4;
    const visW1 = 2 * baseCamZ * halfTanV * aspect;
    const rosaryWidth = visW1 > 0 ? (bounds.width / visW1) * viewW : 0;

    // Symmetrically center [rosaryWidth + gutter + folioWidth] within viewW.
    const idealRosaryCenterX = (viewW - gutter - folioWidth) * 0.5;
    const minRosaryCenterX = outerPad + rosaryWidth * 0.5;
    const maxRosaryCenterX = viewW - outerPad - folioWidth - gutter - rosaryWidth * 0.5;
    const rosaryCenterX =
      minRosaryCenterX <= maxRosaryCenterX
        ? Math.max(minRosaryCenterX, Math.min(maxRosaryCenterX, idealRosaryCenterX))
        : idealRosaryCenterX;
    overviewNdcX = (rosaryCenterX / viewW) * 2 - 1 || 0;

    const rawFolioLeft = Math.round(rosaryCenterX + rosaryWidth * 0.5 + gutter);
    const folioLeft =
      Math.min(Math.max(outerPad, viewW - outerPad - folioWidth), rawFolioLeft) || 0;
    const spineLeft = Math.round(folioLeft - gutter * 0.45) || 0;
    const outerMargin = Math.max(0, rosaryCenterX - rosaryWidth * 0.5) || 0;

    spread = {
      folioLeft,
      folioWidth: folioWidth || 0,
      gutter: gutter || 0,
      spineLeft,
      outerMargin,
      rosaryWidth: rosaryWidth || 0,
    };
  } else if (metrics.overviewSideFolio === undefined && overviewRight > 0) {
    const edgePad = 16;
    const rightPad = overviewRight + 16;
    fitWidth = Math.max(200, viewW - edgePad - rightPad);

    const { bounds } = rosaryLayout(model);
    const aspectRatio = bounds.height > 0 ? bounds.width / bounds.height : 1;
    const rosaryPxW = Math.min(fitWidth, (fitHeight / 1.09) * aspectRatio);
    const clearRightEdge = viewW - overviewRight - 24;
    if (viewW * 0.5 + rosaryPxW * 0.5 > clearRightEdge) {
      const desiredCenterX = clearRightEdge - rosaryPxW * 0.5;
      const maxCenterX = viewW * 0.5;
      const minCenterX = Math.min(maxCenterX, edgePad + fitWidth * 0.5);
      const clampedCenterX = Math.max(minCenterX, Math.min(maxCenterX, desiredCenterX));
      overviewNdcX = (clampedCenterX / viewW) * 2 - 1 || 0;
    }
  } else {
    fitWidth = Math.max(200, viewW - 32);
    overviewNdcX = 0;
  }

  const zoomSafeH = Math.max(120, viewH - zoomTop - zoomBottom);
  const zoomCenterY = zoomTop + zoomSafeH * 0.5;
  const rawZoomNdcY = 1 - (zoomCenterY / viewH) * 2;
  const zoomNdcY = Math.max(-0.36, Math.min(0.05, rawZoomNdcY)) || 0;

  return {
    fitWidth: fitWidth || 0,
    fitHeight: fitHeight || 0,
    overviewNdcX: overviewNdcX || 0,
    overviewNdcY,
    zoomNdcX: 0,
    zoomNdcY,
    spread,
  };
}

/** Default one-handed close-up zoom per model, preserving comfortable bead size with airy spacing. */
export function rosaryCloseupZoom(model: RosaryModel): number {
  return model === "anglican" ? 2.0 : 3.2;
}

/** Smooth 0..1 transition from overview (zoom <= 1) to top-docked prayer text (zoom >= 1.85). */
export function rosaryZoomProgress(zoom: number): number {
  if (!Number.isFinite(zoom) || zoom <= ROSARY_MIN_ZOOM) return 0;
  const u = Math.min(1, (zoom - ROSARY_MIN_ZOOM) / (ROSARY_ZOOM_DOCK_END - ROSARY_MIN_ZOOM));
  return u * u * (3 - 2 * u);
}

/** Rest 2D coordinates for either a physical node or the midpoint of a chain space. */
export function stepTargetRestPosition(
  layout: RosaryLayout,
  target: RosaryStepTarget | number,
): { x: number; y: number } {
  if (layout.nodes.length === 0) return { x: 0, y: 0 };
  if (typeof target === "number") {
    const n = layout.nodes[target] ?? layout.nodes[0]!;
    return { x: n.x, y: n.y };
  }
  if (target.type === "node") {
    const n = layout.nodes[target.node] ?? layout.nodes[0]!;
    return { x: n.x, y: n.y };
  }
  const a = layout.nodes[target.from] ?? layout.nodes[0]!;
  const b = layout.nodes[target.to] ?? a;
  return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
}

/** Keeps manual panning anchored near the rosary so the beads never drift out of reach. */
export function clampRosaryCameraTarget(
  layout: RosaryLayout,
  x: number,
  y: number,
  extraPad?: { x?: number; y?: number },
): { x: number; y: number } {
  const b = layout.bounds;
  const padX = 0.9 + finiteNonNeg(extraPad?.x ?? 0);
  const padY = 1.4 + finiteNonNeg(extraPad?.y ?? 0);
  return {
    x: Math.max(b.minX - padX, Math.min(b.maxX + padX, x)) || 0,
    y: Math.max(b.minY - padY, Math.min(b.maxY + padY, y)) || 0,
  };
}

/**
 * Computes the 3D camera center (x, y) for a given zoom factor so the active bead or chain
 * space glides smoothly from the full-rosary overview into the zoomed focus zone as zoom increases.
 */
export function rosaryZoomCameraTarget(
  layout: RosaryLayout,
  activeTarget: RosaryStepTarget | number,
  nextTarget: RosaryStepTarget | number,
  zoom: number,
  visibleHeightAtZoom: number,
  framing?: RosaryZoomTargetFraming,
): { x: number; y: number } {
  if (layout.nodes.length === 0) return { x: 0, y: 0 };

  const halfVisH = finiteNonNeg(visibleHeightAtZoom) * 0.5;
  const halfVisW = finiteNonNeg(framing?.visibleWidthAtZoom ?? 0) * 0.5;
  const overviewCamX = -finiteOr(framing?.overviewNdcX, 0) * halfVisW || 0;
  const overviewCamY = -finiteOr(framing?.overviewNdcY, 0) * halfVisH || 0;

  const t = rosaryZoomProgress(zoom);
  if (t <= 0) return { x: overviewCamX, y: overviewCamY };

  const active = stepTargetRestPosition(layout, activeTarget);
  const next = stepTargetRestPosition(layout, nextTarget);

  // Gently frame the next bead or chain space ahead when stepping along an adjacent edge.
  const jumpDist = Math.hypot(next.x - active.x, next.y - active.y);
  const lookAhead = jumpDist > 0.01 && jumpDist < 1.35 ? 0.16 : 0;
  const focusX = active.x + (next.x - active.x) * lookAhead;
  const focusY = active.y + (next.y - active.y) * lookAhead;

  const zoomNdcX = finiteOr(framing?.zoomNdcX, 0);
  const zoomNdcY = finiteOr(framing?.zoomNdcY, ROSARY_ZOOM_ACTIVE_NDC_Y);
  const zoomCamX = focusX - zoomNdcX * halfVisW;
  const zoomCamY = focusY - zoomNdcY * halfVisH;

  return {
    x: overviewCamX + (zoomCamX - overviewCamX) * t || 0,
    y: overviewCamY + (zoomCamY - overviewCamY) * t || 0,
  };
}

/**
 * Smoothly moves and widens the mobile prayer region from inside the bead loop (overview)
 * to a top reading band above the zoomed beads as zoom increases.
 */
export function rosaryOverlayRect(
  overviewLoop: ScreenRect,
  viewWidth: number,
  viewHeight: number,
  zoom: number,
): RosaryOverlayRect {
  const t = rosaryZoomProgress(zoom);
  if (t <= 0) {
    return {
      left: Math.round(overviewLoop.left),
      top: Math.round(overviewLoop.top),
      width: Math.max(0, Math.round(overviewLoop.width)),
      height: Math.max(0, Math.round(overviewLoop.height)),
      zoomProgress: 0,
    };
  }

  const marginX = viewWidth < 360 ? 10 : 14;
  const top = 10;
  const dockedWidth = Math.max(0, Math.min(viewWidth - marginX * 2, 480));
  const dockedLeft = (viewWidth - dockedWidth) * 0.5;
  const dockedHeight = Math.max(
    84,
    Math.min(Math.round(viewHeight * 0.44) - top, Math.max(84, viewHeight - 120)),
  );

  const left = overviewLoop.left + (dockedLeft - overviewLoop.left) * t;
  const rectTop = overviewLoop.top + (top - overviewLoop.top) * t;
  const width = overviewLoop.width + (dockedWidth - overviewLoop.width) * t;
  const height = overviewLoop.height + (dockedHeight - overviewLoop.height) * t;

  return {
    left: Math.round(left),
    top: Math.round(rectTop),
    width: Math.max(0, Math.round(width)),
    height: Math.max(0, Math.round(height)),
    zoomProgress: Math.round(t * 1000) / 1000,
  };
}
