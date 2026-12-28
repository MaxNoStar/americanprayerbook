import assert from "node:assert/strict";
import { test } from "node:test";
import { anglicanSteps, fiveDecadeSteps, trentSteps } from "../../data/rosary.ts";
import {
  ROSARY_COLORS,
  ROSARY_COLOR_IDS,
  ROSARY_MAX_ZOOM,
  ROSARY_METALS,
  ROSARY_MIN_ZOOM,
  ROSARY_ZOOM_ACTIVE_NDC_Y,
  clampRosaryCameraTarget,
  nodeToStepIndex,
  passedNodeIndices,
  rosaryCloseupZoom,
  rosaryDesktopFraming,
  rosaryLayout,
  rosaryLoopBounds,
  rosaryModelFor,
  rosaryOverlayRect,
  rosaryZoomCameraTarget,
  rosaryZoomProgress,
  selectNodeStep,
  stepSpotProgress,
  stepTarget,
  stepTargetRestPosition,
  stepToNodeIndex,
} from "./rosary-beads.ts";
import type {
  DesktopFramingMetrics,
  DesktopSpreadLayout,
  RosaryBounds,
  RosaryCameraFraming,
  RosaryModel,
} from "./rosary-beads.ts";
import type { RosarySet } from "./types.ts";

const SETS: readonly RosarySet[] = ["joyful", "sorrowful", "glorious", "luminous"];

test("bead palettes define all eight colors and both metals, with Marian blue marble defaults", () => {
  assert.equal(ROSARY_COLOR_IDS.length, 8);
  assert.deepEqual(Object.keys(ROSARY_COLORS), [...ROSARY_COLOR_IDS]);
  assert.equal(ROSARY_COLORS.blue.base, "#264c82");
  assert.equal(ROSARY_COLORS.blue.vein, "#f3eee4");
  for (const id of ROSARY_COLOR_IDS) {
    const spec = ROSARY_COLORS[id];
    assert.equal(spec.id, id);
    assert.ok(spec.label.length > 0);
    for (const hex of [spec.base, spec.vein, spec.deep, spec.sheen]) {
      assert.match(hex, /^#[0-9a-f]{6}$/i);
    }
  }
  assert.deepEqual(Object.keys(ROSARY_METALS), ["silver", "brass"]);
  assert.ok(ROSARY_METALS.silver.metalness > 0.8);
  assert.ok(ROSARY_METALS.brass.metalness > 0.8);
});

test("Anglican layout has 34 non-overlapping nodes, valid edges, and cruciforms at the four compass points", () => {
  assert.equal(rosaryModelFor("anglican"), "anglican");
  const layout = rosaryLayout("anglican");
  assert.equal(layout.nodes.length, 34);
  assert.equal(layout.edges.length, 34);
  assert.equal(layout.nodes[0]!.kind, "cross");
  assert.equal(layout.nodes[1]!.kind, "invitatory");
  for (const idx of [2, 10, 18, 26]) {
    assert.equal(layout.nodes[idx]!.kind, "cruciform");
  }
  // Cruciforms sit at 6, 9, 12, and 3 o'clock proceeding clockwise.
  const c1 = layout.nodes[2]!;
  const c2 = layout.nodes[10]!;
  const c3 = layout.nodes[18]!;
  const c4 = layout.nodes[26]!;
  assert.ok(Math.abs(c1.x) < 0.05 && c1.y < c2.y, "Cruciform 1 at 6 o'clock");
  assert.ok(c2.x < 0 && Math.abs(c2.y - c4.y) < 0.05, "Cruciform 2 at 9 o'clock");
  assert.ok(Math.abs(c3.x) < 0.05 && c3.y > c2.y, "Cruciform 3 at 12 o'clock");
  assert.ok(c4.x > 0, "Cruciform 4 at 3 o'clock");

  // Every edge references valid distinct nodes and every pair of nodes is separated.
  for (const [a, b] of layout.edges) {
    assert.ok(a >= 0 && a < 34 && b >= 0 && b < 34 && a !== b);
  }
  for (let i = 0; i < layout.nodes.length; i++) {
    for (let j = i + 1; j < layout.nodes.length; j++) {
      const a = layout.nodes[i]!;
      const b = layout.nodes[j]!;
      const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      assert.ok(dist > a.radius + b.radius, `nodes ${i} and ${j} do not overlap (${dist})`);
    }
  }
});

test("Anglican layout keeps harmonious bead proportions, balanced stem gaps, and distinct cruciform breathing room", () => {
  const layout = rosaryLayout("anglican");
  const cross = layout.nodes[0]!;
  const invitatory = layout.nodes[1]!;
  const cruciforms = [2, 10, 18, 26].map((idx) => layout.nodes[idx]!);
  const weeks = layout.nodes.filter((n) => n.kind === "week");

  assert.equal(weeks.length, 28);
  const weekR = weeks[0]!.radius;
  const invR = invitatory.radius;
  const cfR = cruciforms[0]!.radius;

  for (const w of weeks) assert.equal(w.radius, weekR);
  for (const c of cruciforms) assert.equal(c.radius, cfR);
  assert.ok(
    cfR > invR && invR > weekR,
    `cruciform (${cfR}) > invitatory (${invR}) > week (${weekR})`,
  );
  assert.ok(
    cfR / weekR <= 1.35,
    `cruciform/week ratio stays natural (got ${(cfR / weekR).toFixed(4)})`,
  );
  assert.ok(
    invR / weekR <= 1.25,
    `invitatory/week ratio stays natural (got ${(invR / weekR).toFixed(4)})`,
  );

  const SIMPLE_CAP_Y = 1.08;
  const ORNATE_CAP_Y = 1.12;
  const CRUCIFORM_CAP_Y = 1.145;
  const ATTACH_SCALE = 0.96;
  const CROSS_BAIL_Y = 0.54;

  // Week-to-week spacing stays cleanly above the 0.072 oval-link threshold.
  let maxWeekCapGap = 0;
  for (let w = 0; w < 4; w++) {
    const start = 3 + w * 8;
    for (let i = 0; i < 6; i++) {
      const a = layout.nodes[start + i]!;
      const b = layout.nodes[start + i + 1]!;
      const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      const attachGap = dist - ATTACH_SCALE * (a.radius + b.radius);
      assert.ok(
        attachGap > 0.09,
        `Week ${w + 1} beads ${i + 1}-${i + 2} attach gap exceeds 0.072 link threshold (got ${attachGap.toFixed(4)})`,
      );
      const capGap = dist - SIMPLE_CAP_Y * (a.radius + b.radius);
      assert.ok(
        capGap > 0.06,
        `Week ${w + 1} beads ${i + 1}-${i + 2} clear cap gap remains positive (got ${capGap.toFixed(4)})`,
      );
      if (capGap > maxWeekCapGap) maxWeekCapGap = capGap;
    }
  }

  // Cruciform-to-week gaps provide distinctly wider breathing room than week-to-week gaps.
  for (let w = 0; w < 4; w++) {
    const cfIdx = 2 + w * 8;
    const cf = layout.nodes[cfIdx]!;
    for (const nbIdx of [w === 0 ? 33 : cfIdx - 1, cfIdx + 1]) {
      const nb = layout.nodes[nbIdx]!;
      const dist = Math.hypot(nb.x - cf.x, nb.y - cf.y, nb.z - cf.z);
      const attachGap = dist - ATTACH_SCALE * (cf.radius + nb.radius);
      const capGap = dist - (CRUCIFORM_CAP_Y * cf.radius + SIMPLE_CAP_Y * nb.radius);
      assert.ok(
        attachGap > 0.22,
        `Cruciform ${w + 1} to node ${nbIdx} attach gap leaves generous chain span (got ${attachGap.toFixed(4)})`,
      );
      assert.ok(
        capGap > maxWeekCapGap * 2.5,
        `Cruciform ${w + 1} to node ${nbIdx} clear cap gap (${capGap.toFixed(4)}) exceeds week-week (${maxWeekCapGap.toFixed(4)})`,
      );
    }
  }

  // Balanced vertical stem chain spans: Cross -> Invitatory -> Cruciform 1.
  const cf1 = layout.nodes[2]!;
  assert.ok(Math.abs(cross.x) < 1e-6 && Math.abs(invitatory.x) < 1e-6 && Math.abs(cf1.x) < 1e-6);
  assert.ok(cross.y < invitatory.y && invitatory.y < cf1.y, "stem climbs Cross -> Invitatory -> Cruciform 1");

  const crossToInvAttach = invitatory.y - ATTACH_SCALE * invR - (cross.y + CROSS_BAIL_Y);
  const invToCf1Attach = cf1.y - ATTACH_SCALE * cfR - (invitatory.y + ATTACH_SCALE * invR);
  assert.ok(
    crossToInvAttach > 0.25 && invToCf1Attach > 0.25,
    `stem attach gaps generous (${crossToInvAttach.toFixed(4)}, ${invToCf1Attach.toFixed(4)})`,
  );
  assert.ok(
    Math.abs(crossToInvAttach - invToCf1Attach) < 0.04,
    `stem attach gaps balanced (${crossToInvAttach.toFixed(4)} vs ${invToCf1Attach.toFixed(4)})`,
  );

  const crossToInvClear = invitatory.y - ORNATE_CAP_Y * invR - (cross.y + CROSS_BAIL_Y);
  const invToCf1Clear = cf1.y - cfR - (invitatory.y + ORNATE_CAP_Y * invR);
  assert.ok(
    crossToInvClear > 0.25 && invToCf1Clear > 0.25,
    `stem clear cap gaps generous (${crossToInvClear.toFixed(4)}, ${invToCf1Clear.toFixed(4)})`,
  );
  assert.ok(
    Math.abs(crossToInvClear - invToCf1Clear) < 0.04,
    `stem clear cap gaps balanced (${crossToInvClear.toFixed(4)} vs ${invToCf1Clear.toFixed(4)})`,
  );
});

test("five-decade layout has 61 non-overlapping nodes, pendant tail, centerpiece medal, and five decades", () => {
  assert.equal(rosaryModelFor("five-decade"), "five-decade");
  assert.equal(rosaryModelFor("trent"), "five-decade");
  const layout = rosaryLayout("five-decade");
  assert.equal(layout.nodes.length, 61);
  assert.equal(layout.edges.length, 61);
  assert.equal(layout.nodes[0]!.kind, "crucifix");
  assert.equal(layout.nodes[1]!.kind, "large");
  assert.equal(layout.nodes[2]!.kind, "small");
  assert.equal(layout.nodes[3]!.kind, "small");
  assert.equal(layout.nodes[4]!.kind, "small");
  assert.equal(layout.nodes[5]!.kind, "large");
  assert.equal(layout.nodes[6]!.kind, "medal");
  // Pendant tail climbs vertically from crucifix to medal along x = 0.
  for (let i = 0; i < 6; i++) {
    assert.ok(layout.nodes[i]!.y < layout.nodes[i + 1]!.y, `pendant climbs ${i} -> ${i + 1}`);
    assert.ok(Math.abs(layout.nodes[i]!.x) < 1e-6, `pendant node ${i} hangs straight down`);
  }
  assert.ok(Math.abs(layout.nodes[6]!.x) < 1e-6, "centerpiece medal hangs centered");

  // Natural gravity drape: the lowest loop beads (7 and 60) sit strictly ABOVE the medal's
  // upper eyelets (medal.y + 0.20) so both strands of the loop flow smoothly downward into it.
  const medal = layout.nodes[6]!;
  const hm1 = layout.nodes[7]!;
  const hm50 = layout.nodes[60]!;
  const medalTopEyeletY = medal.y + 0.2;
  assert.ok(
    hm1.y > medalTopEyeletY + 0.15,
    `Decade 1 HM 1 (${hm1.y}) must sit well above medal top eyelet (${medalTopEyeletY})`,
  );
  assert.ok(
    hm50.y > medalTopEyeletY + 0.15,
    `Decade 5 HM 10 (${hm50.y}) must sit well above medal top eyelet (${medalTopEyeletY})`,
  );
  assert.ok(Math.abs(hm1.x + hm50.x) < 1e-6 && hm1.x < -0.35, "left/right loop strands symmetric");
  assert.ok(Math.abs(hm1.y - hm50.y) < 1e-6, "left/right entry beads at matching height");

  // Generous decade bead spacing: every adjacent pair of Hail Mary beads leaves visible room
  // for metallic chain links (>= 0.30 center-to-center, > 0.09 clear cap gap), and Our Father
  // gaps remain distinctly wider so each decade clusters cleanly.
  for (let d = 0; d < 5; d++) {
    const start = 7 + d * 11;
    for (let i = 0; i < 9; i++) {
      const a = layout.nodes[start + i]!;
      const b = layout.nodes[start + i + 1]!;
      const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      assert.ok(
        dist >= 0.3,
        `Decade ${d + 1} HM ${i + 1}-${i + 2} should have generous spacing (got ${dist.toFixed(4)})`,
      );
      const capGap = dist - 2 * (a.radius * 1.09);
      assert.ok(
        capGap > 0.09,
        `Decade ${d + 1} HM ${i + 1}-${i + 2} clear cap gap should exceed chain-link threshold (got ${capGap.toFixed(4)})`,
      );
    }
  }
  // Opening three Hail Mary beads on the pendant share the same airy spacing.
  for (const [aIdx, bIdx] of [
    [2, 3],
    [3, 4],
  ] as const) {
    const a = layout.nodes[aIdx]!;
    const b = layout.nodes[bIdx]!;
    assert.ok(b.y - a.y >= 0.3, `opening Hail Marys ${aIdx}-${bIdx} well spaced`);
  }
  // Our Father beads around the loop sit at 17, 28, 39, 50 with generous flanking chain spaces.
  for (const idx of [17, 28, 39, 50]) {
    assert.equal(layout.nodes[idx]!.kind, "large");
    const prev = layout.nodes[idx - 1]!;
    const ofBead = layout.nodes[idx]!;
    const next = layout.nodes[idx + 1]!;
    assert.ok(Math.hypot(ofBead.x - prev.x, ofBead.y - prev.y) >= 0.5, `chain space before OF ${idx}`);
    assert.ok(Math.hypot(next.x - ofBead.x, next.y - ofBead.y) >= 0.5, `chain space after OF ${idx}`);
  }
  const smallLoop = layout.nodes.slice(7).filter((n) => n.kind === "small");
  assert.equal(smallLoop.length, 50);

  for (const [a, b] of layout.edges) {
    assert.ok(a >= 0 && a < 61 && b >= 0 && b < 61 && a !== b);
  }
  for (let i = 0; i < layout.nodes.length; i++) {
    for (let j = i + 1; j < layout.nodes.length; j++) {
      const a = layout.nodes[i]!;
      const b = layout.nodes[j]!;
      const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      assert.ok(dist > a.radius + b.radius, `nodes ${i} and ${j} do not overlap (${dist})`);
    }
  }
});

test("every Anglican step (38) maps to a valid node, progresses monotonically around the loop, and every node maps back", () => {
  const steps = anglicanSteps();
  assert.equal(steps.length, 38);
  const mapped = steps.map((_, i) => stepToNodeIndex("anglican", steps, i));
  assert.ok(mapped.every((n) => n >= 0 && n < 34));

  // Stem -> loop (steps 0..34) is monotonically non-decreasing from 0 through 33.
  for (let i = 1; i <= 34; i++) {
    assert.ok(mapped[i]! >= mapped[i - 1]!, `step ${i - 1} -> ${i}: ${mapped[i - 1]} -> ${mapped[i]}`);
  }
  assert.equal(mapped[3], 2);
  assert.equal(mapped[34], 33);
  // Closing prayers return to the Cross (node 0).
  assert.deepEqual(mapped.slice(35), [0, 0, 0]);

  // Clicking any physical node lands on a valid step whose mapped node matches it.
  for (let node = 0; node < 34; node++) {
    const stepIdx = nodeToStepIndex("anglican", steps, node);
    assert.ok(stepIdx >= 0 && stepIdx < steps.length);
    assert.equal(stepToNodeIndex("anglican", steps, stepIdx), node);
  }

  // Passed nodes exclude the active node and accumulate along the loop.
  assert.equal(passedNodeIndices("anglican", steps, 0).size, 0);
  const midPassed = passedNodeIndices("anglican", steps, 12);
  assert.ok(midPassed.has(0) && midPassed.has(1) && midPassed.has(2) && midPassed.has(10));
  assert.ok(!midPassed.has(stepToNodeIndex("anglican", steps, 12)));
});

test("every Pre-Trent (69) and Trent (76) step across all four mystery sets maps validly and monotonically", () => {
  for (const kind of ["five-decade", "trent"] as const) {
    const expectedLen = kind === "trent" ? 76 : 69;
    for (const set of SETS) {
      const steps = kind === "trent" ? trentSteps(set) : fiveDecadeSteps(set);
      assert.equal(steps.length, expectedLen, `${kind}/${set} step count`);
      const mapped = steps.map((_, i) => stepToNodeIndex(kind, steps, i));
      assert.ok(mapped.every((n) => n >= 0 && n < 61), `${kind}/${set} all nodes in bounds`);

      // Opening pendant (0..7) climbs from crucifix (0) to first-decade OF (5).
      assert.equal(mapped[0], 0);
      assert.equal(mapped[1], 0);
      assert.equal(mapped[2], 1);
      assert.equal(mapped[3], 2);
      assert.equal(mapped[4], 3);
      assert.equal(mapped[5], 4);
      assert.equal(mapped[6], 5);
      assert.equal(mapped[7], 5);

      // Main five-decade loop from d1-hm1 through d5-hm10 advances monotonically 7..60.
      const firstHm = steps.findIndex((s) => s.id === "d1-hm1");
      const lastHm = steps.findIndex((s) => s.id === "d5-hm10");
      assert.equal(mapped[firstHm], 7);
      assert.equal(mapped[lastHm], 60);
      for (let i = firstHm + 1; i <= lastHm; i++) {
        assert.ok(
          mapped[i]! >= mapped[i - 1]!,
          `${kind}/${set} loop step ${i - 1} (${steps[i - 1]!.id}) -> ${i} (${steps[i]!.id})`,
        );
      }

      // Closing returns to the centerpiece medal (6) and finishes on the crucifix (0).
      const d5Gb = steps.findIndex((s) => s.id === "d5-gb");
      const collect = steps.findIndex((s) => s.id === "collect");
      assert.equal(mapped[d5Gb], 6);
      assert.equal(mapped[collect], 6);
      assert.equal(mapped[steps.length - 1], 0);

      // Every physical node (0..60) maps back to a valid step on that exact node.
      for (let node = 0; node < 61; node++) {
        const stepIdx = nodeToStepIndex(kind, steps, node);
        assert.ok(stepIdx >= 0 && stepIdx < steps.length, `${kind}/${set} node ${node}`);
        assert.equal(stepToNodeIndex(kind, steps, stepIdx), node, `${kind}/${set} roundtrip node ${node}`);
      }

      // On the final step (back at crucifix), all other 60 nodes have been passed.
      const finalPassed = passedNodeIndices(kind, steps, steps.length - 1);
      assert.equal(finalPassed.size, 60);
      assert.equal(finalPassed.has(0), false);
    }
  }
});

test("Glory be and Fatima prayer rest on the chain space between decades, leaving the next Our Father bead unlit", () => {
  const trent = trentSteps("joyful");
  const preTrent = fiveDecadeSteps("joyful");

  // Opening Glory be sits on the chain between HM for Charity (4) and First Decade OF (5).
  const gbOpen = trent.findIndex((s) => s.id === "gb-open");
  assert.deepEqual(stepTarget("trent", trent, gbOpen), { type: "chain", from: 4, to: 5 });
  assert.deepEqual(stepSpotProgress("trent", trent, gbOpen), { index: 1, total: 1 });
  const passedAtGbOpen = passedNodeIndices("trent", trent, gbOpen);
  assert.equal(passedAtGbOpen.has(4), true);
  assert.equal(passedAtGbOpen.has(5), false);

  // Decade 1 Glory be and Fatima prayer share chain space 16 -> 17 on Trent.
  const d1Gb = trent.findIndex((s) => s.id === "d1-gb");
  const d1Fatima = trent.findIndex((s) => s.id === "d1-fatima");
  const d2Of = trent.findIndex((s) => s.id === "d2-of");
  assert.deepEqual(stepTarget("trent", trent, d1Gb), { type: "chain", from: 16, to: 17 });
  assert.deepEqual(stepTarget("trent", trent, d1Fatima), { type: "chain", from: 16, to: 17 });
  assert.deepEqual(stepTarget("trent", trent, d2Of), { type: "node", node: 17 });
  assert.deepEqual(stepSpotProgress("trent", trent, d1Gb), { index: 1, total: 2 });
  assert.deepEqual(stepSpotProgress("trent", trent, d1Fatima), { index: 2, total: 2 });
  assert.deepEqual(stepSpotProgress("trent", trent, d2Of), { index: 1, total: 1 });

  // At d1-gb, node 16 (d1-hm10) is passed while node 17 (d2-of) is still upcoming.
  const passedAtD1Gb = passedNodeIndices("trent", trent, d1Gb);
  assert.equal(passedAtD1Gb.has(16), true);
  assert.equal(passedAtD1Gb.has(17), false);

  // Decade 5 Glory be and Fatima prayer sit on chain 60 -> 6 (Medal), leaving Medal unlit until Hail, holy Queen.
  const d5Gb = trent.findIndex((s) => s.id === "d5-gb");
  const d5Fatima = trent.findIndex((s) => s.id === "d5-fatima");
  const hhq = trent.findIndex((s) => s.id === "hail-holy-queen");
  assert.deepEqual(stepTarget("trent", trent, d5Gb), { type: "chain", from: 60, to: 6 });
  assert.deepEqual(stepTarget("trent", trent, d5Fatima), { type: "chain", from: 60, to: 6 });
  assert.deepEqual(stepTarget("trent", trent, hhq), { type: "node", node: 6 });
  assert.deepEqual(stepSpotProgress("trent", trent, hhq), { index: 1, total: 3 });
  const passedAtD5Gb = passedNodeIndices("trent", trent, d5Gb);
  assert.equal(passedAtD5Gb.has(60), true);
  assert.equal(passedAtD5Gb.has(6), false);

  // Pre-Trent has only Glory be on chain 16 -> 17 (1 of 1).
  const preD1Gb = preTrent.findIndex((s) => s.id === "d1-gb");
  assert.deepEqual(stepTarget("five-decade", preTrent, preD1Gb), { type: "chain", from: 16, to: 17 });
  assert.deepEqual(stepSpotProgress("five-decade", preTrent, preD1Gb), { index: 1, total: 1 });
});

test("selectNodeStep flows through every Glory be, Fatima prayer, and closing prayer while allowing direct jumps to any mystery", () => {
  // 1. Full sequential walkthrough by tapping the physical beads in order:
  //    every single step must be visited with nothing skipped.
  for (const kind of ["trent", "five-decade"] as const) {
    const steps = kind === "trent" ? trentSteps("sorrowful") : fiveDecadeSteps("sorrowful");
    let step = 0;
    const visitedIds: string[] = [steps[0]!.id];
    for (let guard = 0; guard < 120 && step < steps.length - 1; guard++) {
      const nextTarget = stepTarget(kind, steps, step + 1);
      // Simulate moving thumb to the next physical bead (for chain steps, tapping the large bead ahead).
      const tappedNode = nextTarget.type === "node" ? nextTarget.node : nextTarget.to;
      const next = selectNodeStep(kind, steps, step, tappedNode);
      assert.equal(
        next,
        step + 1,
        `${kind}: from ${steps[step]!.id} tapping node ${tappedNode} should advance to ${steps[step + 1]!.id}`,
      );
      step = next;
      visitedIds.push(steps[step]!.id);
    }
    assert.equal(visitedIds.length, steps.length, `${kind}: visited every step`);
    assert.ok(visitedIds.includes("gb-open"));
    assert.ok(visitedIds.includes("d1-gb") && visitedIds.includes("d5-gb"));
    if (kind === "trent") {
      assert.ok(visitedIds.includes("d1-fatima") && visitedIds.includes("d5-fatima"));
      assert.ok(visitedIds.includes("hail-holy-queen") && visitedIds.includes("st-michael"));
    }
    assert.equal(visitedIds[visitedIds.length - 1], "sign-close");
  }

  // Same full walkthrough for Anglican rosary (including returning to the Cross for closing prayers).
  const ang = anglicanSteps();
  let aStep = 0;
  for (let i = 0; i < ang.length - 1; i++) {
    const nextT = stepTarget("anglican", ang, aStep + 1);
    assert.equal(nextT.type, "node");
    aStep = selectNodeStep("anglican", ang, aStep, nextT.node);
    assert.equal(aStep, i + 1, `anglican step ${i} -> ${i + 1}`);
  }
  assert.equal(ang[aStep]!.id, "a-sign-close");

  // 2. Starting directly on any Mystery out of sequence (e.g. breaking up the rosary during the day):
  const trent = trentSteps("glorious");
  const expectedMysteryNodes: [number, string][] = [
    [5, "d1-of"],
    [17, "d2-of"],
    [28, "d3-of"],
    [39, "d4-of"],
    [50, "d5-of"],
  ];
  for (const [node, expectedId] of expectedMysteryNodes) {
    const landed = selectNodeStep("trent", trent, 0, node);
    assert.equal(trent[landed]!.id, expectedId, `from start, tapping node ${node} starts ${expectedId}`);
  }

  // Jumping from mid-Decade 1 straight to Mystery III lands on d3-of, not d2-gb.
  const d1Hm4 = trent.findIndex((s) => s.id === "d1-hm4");
  assert.equal(trent[selectNodeStep("trent", trent, d1Hm4, 28)]!.id, "d3-of");

  // From d1-gb on chain 16->17: tapping 16 goes back to d1-hm10, tapping 17 advances to d1-fatima,
  // and tapping 39 jumps straight to d4-of.
  const d1Gb = trent.findIndex((s) => s.id === "d1-gb");
  assert.equal(trent[selectNodeStep("trent", trent, d1Gb, 16)]!.id, "d1-hm10");
  assert.equal(trent[selectNodeStep("trent", trent, d1Gb, 17)]!.id, "d1-fatima");
  assert.equal(trent[selectNodeStep("trent", trent, d1Gb, 39)]!.id, "d4-of");
});

test("rosaryLoopBounds returns a generous safe rectangle strictly clear of every bead and the centerpiece medal", () => {
  for (const model of ["anglican", "five-decade"] as const) {
    const layout = rosaryLayout(model);
    const loop = rosaryLoopBounds(model);
    const loopNodes = model === "anglican" ? layout.nodes.slice(2) : layout.nodes.slice(7);

    // Generous positive inscribed dimensions centered inside the bead ring.
    assert.ok(loop.halfW > 0.9, `${model} halfW should be generous (${loop.halfW})`);
    assert.ok(loop.halfH > 1.0, `${model} halfH should be generous (${loop.halfH})`);
    assert.ok(Math.abs(loop.cx) < 0.05, `${model} cx sits on the symmetry axis (${loop.cx})`);

    const minLoopX = Math.min(...loopNodes.map((n) => n.x));
    const maxLoopX = Math.max(...loopNodes.map((n) => n.x));
    const minLoopY = Math.min(...loopNodes.map((n) => n.y));
    const maxLoopY = Math.max(...loopNodes.map((n) => n.y));
    assert.ok(loop.cx - loop.halfW > minLoopX, `${model} left edge inside loop`);
    assert.ok(loop.cx + loop.halfW < maxLoopX, `${model} right edge inside loop`);
    assert.ok(loop.cy - loop.halfH > minLoopY, `${model} bottom edge inside loop`);
    assert.ok(loop.cy + loop.halfH < maxLoopY, `${model} top edge inside loop`);

    if (model === "anglican") {
      const centroidY = loopNodes.reduce((sum, n) => sum + n.y, 0) / loopNodes.length;
      assert.ok(
        Math.abs(loop.cy - centroidY) < 0.05,
        `Anglican loop bounds centered at loop centroid (${loop.cy} vs ${centroidY})`,
      );
    } else {
      const medal = layout.nodes[6]!;
      assert.equal(medal.kind, "medal");
      assert.ok(
        loop.cy - loop.halfH > medal.y + medal.radius + 0.5,
        `Five-decade bottom edge sits well above centerpiece medal`,
      );
    }

    const left = loop.cx - loop.halfW;
    const right = loop.cx + loop.halfW;
    const bottom = loop.cy - loop.halfH;
    const top = loop.cy + loop.halfH;
    const corners: [number, number][] = [
      [left, bottom],
      [left, top],
      [right, bottom],
      [right, top],
    ];

    // Independent check: every node in the rosary lies strictly outside the rectangle
    // with comfortable clearance beyond its radius (at least node.radius + 0.12, and >= 0.34 in practice).
    for (const node of layout.nodes) {
      const inside = node.x >= left && node.x <= right && node.y >= bottom && node.y <= top;
      assert.equal(inside, false, `${model} node ${node.index} (${node.label}) lies outside loop rect`);

      const closestX = Math.max(left, Math.min(right, node.x));
      const closestY = Math.max(bottom, Math.min(top, node.y));
      const distToEdge = Math.hypot(node.x - closestX, node.y - closestY);
      assert.ok(
        distToEdge >= node.radius + 0.12,
        `${model} node ${node.index} clears rectangle edges by >= r + 0.12 (dist=${distToEdge}, r=${node.radius})`,
      );
      assert.ok(
        distToEdge >= node.radius + 0.34,
        `${model} node ${node.index} keeps breathing margin beyond caps/halo (dist=${distToEdge}, r=${node.radius})`,
      );

      for (const [kx, ky] of corners) {
        const cornerDist = Math.hypot(node.x - kx, node.y - ky);
        assert.ok(
          cornerDist >= node.radius + 0.12,
          `${model} node ${node.index} clears corner (${kx}, ${ky})`,
        );
      }
    }
  }
});

test("zoom camera target keeps every active bead in the lower thumb area while overview stays centered", () => {
  assert.equal(rosaryZoomProgress(1), 0);
  assert.equal(rosaryZoomProgress(0.5), 0);
  assert.equal(rosaryZoomProgress(Number.NaN), 0);
  assert.ok(rosaryZoomProgress(1.4) > 0.3 && rosaryZoomProgress(1.4) < 0.7);
  assert.equal(rosaryZoomProgress(2.0), 1);
  assert.equal(rosaryZoomProgress(ROSARY_MAX_ZOOM), 1);

  for (const model of ["anglican", "five-decade"] as const) {
    const layout = rosaryLayout(model);
    const closeup = rosaryCloseupZoom(model);
    assert.ok(closeup > ROSARY_MIN_ZOOM && closeup <= ROSARY_MAX_ZOOM);

    // At 1x overview, camera remains centered at origin regardless of active bead.
    assert.deepEqual(rosaryZoomCameraTarget(layout, 0, 1, 1, 9), { x: 0, y: 0 });
    assert.deepEqual(rosaryZoomCameraTarget(layout, 12, 13, 1, 9), { x: 0, y: 0 });

    // When zoomed in, every single node projects into the lower half of the viewport
    // (between 55% and 80% down from top), leaving the top reading band clear.
    const visH = layout.bounds.height / closeup;
    for (let i = 0; i < layout.nodes.length; i++) {
      const next = (i + 1) % layout.nodes.length;
      const target = rosaryZoomCameraTarget(layout, i, next, closeup, visH);
      const clamped = clampRosaryCameraTarget(layout, target.x, target.y);
      // Camera target for every bead stays strictly within pan bounds (never clipped).
      assert.equal(clamped.x, target.x, `${model} node ${i} target x not clipped by clamp`);
      assert.equal(clamped.y, target.y, `${model} node ${i} target y not clipped by clamp`);

      const node = layout.nodes[i]!;
      const screenFracY = 0.5 - (node.y - target.y) / visH;
      assert.ok(
        screenFracY >= 0.56 && screenFracY <= 0.78,
        `${model} node ${i} (${node.label}) should sit in lower thumb zone (got ${(screenFracY * 100).toFixed(1)}%)`,
      );
    }

    // Chain-space targets on the five-decade rosary also sit cleanly in the lower thumb zone.
    if (model === "five-decade") {
      const trent = trentSteps("joyful");
      for (const id of ["gb-open", "d1-gb", "d2-fatima", "d5-gb"]) {
        const idx = trent.findIndex((s) => s.id === id);
        const curT = stepTarget("trent", trent, idx);
        const nxtT = stepTarget("trent", trent, idx + 1);
        const target = rosaryZoomCameraTarget(layout, curT, nxtT, closeup, visH);
        const clamped = clampRosaryCameraTarget(layout, target.x, target.y);
        assert.equal(clamped.x, target.x, `${id} x not clipped`);
        assert.equal(clamped.y, target.y, `${id} y not clipped`);
        const pos = stepTargetRestPosition(layout, curT);
        const screenFracY = 0.5 - (pos.y - target.y) / visH;
        assert.ok(
          screenFracY >= 0.56 && screenFracY <= 0.78,
          `chain target ${id} sits in lower thumb zone (got ${(screenFracY * 100).toFixed(1)}%)`,
        );
      }
    }

    // Extreme manual pan values are pulled back near the rosary bounds.
    const far = clampRosaryCameraTarget(layout, 50, -50);
    assert.ok(far.x <= layout.bounds.maxX + 1.0);
    assert.ok(far.y >= layout.bounds.minY - 1.5);
  }
});

test("rosaryOverlayRect glides smoothly from inside the bead loop to a wide top reading zone above the beads", () => {
  const phones = [
    { name: "iPhone 14", w: 390, h: 520, loop: { left: 112, top: 158, width: 166, height: 188 } },
    { name: "iPhone SE", w: 375, h: 340, loop: { left: 136, top: 94, width: 103, height: 118 } },
  ];

  for (const phone of phones) {
    const atOne = rosaryOverlayRect(phone.loop, phone.w, phone.h, 1);
    assert.deepEqual(atOne, { ...phone.loop, zoomProgress: 0 });

    const mid = rosaryOverlayRect(phone.loop, phone.w, phone.h, 1.425);
    const zoomed = rosaryOverlayRect(phone.loop, phone.w, phone.h, 2.45);

    // Smooth monotonic glide upward and widening toward the top of the screen.
    assert.ok(mid.top < atOne.top && zoomed.top < mid.top, `${phone.name} top moves upward`);
    assert.ok(mid.width > atOne.width && zoomed.width > mid.width, `${phone.name} width widens`);
    assert.ok(mid.zoomProgress > 0.4 && mid.zoomProgress < 0.6, `${phone.name} midpoint progress`);
    assert.equal(zoomed.zoomProgress, 1);

    // Top reading zone fits inside canvas and ends well above the 68% active bead line.
    assert.ok(zoomed.left >= 10 && zoomed.left + zoomed.width <= phone.w - 10, `${phone.name} horizontal margins`);
    assert.ok(zoomed.top >= 8 && zoomed.top <= 16, `${phone.name} docked near top`);
    assert.ok(
      zoomed.top + zoomed.height <= Math.round(phone.h * 0.46),
      `${phone.name} bottom of prayer band (${zoomed.top + zoomed.height}) clears lower beads`,
    );
  }
});

type DesktopViewportScenario = {
  name: string;
  viewWidth: number;
  viewHeight: number;
  metrics: DesktopFramingMetrics;
};

const SPREAD_SCENARIOS: readonly DesktopViewportScenario[] = [
  {
    name: "800x768 (1024x768)",
    viewWidth: 800,
    viewHeight: 768,
    metrics: {
      overviewTop: 72,
      overviewBottom: 76,
      overviewSideFolio: true,
      zoomTop: 262,
      zoomBottom: 76,
    },
  },
  {
    name: "1056x720 (1280x720)",
    viewWidth: 1056,
    viewHeight: 720,
    metrics: {
      overviewTop: 72,
      overviewBottom: 76,
      overviewSideFolio: true,
      zoomTop: 262,
      zoomBottom: 76,
    },
  },
  {
    name: "1056x800 (1280x800)",
    viewWidth: 1056,
    viewHeight: 800,
    metrics: {
      overviewTop: 72,
      overviewBottom: 76,
      overviewSideFolio: true,
      zoomTop: 262,
      zoomBottom: 76,
    },
  },
  {
    name: "1216x900 (1440x900)",
    viewWidth: 1216,
    viewHeight: 900,
    metrics: {
      overviewTop: 72,
      overviewBottom: 76,
      overviewSideFolio: true,
      zoomTop: 262,
      zoomBottom: 76,
    },
  },
  {
    name: "1504x1117 (1728x1117)",
    viewWidth: 1504,
    viewHeight: 1117,
    metrics: {
      overviewTop: 72,
      overviewBottom: 76,
      overviewSideFolio: true,
      zoomTop: 262,
      zoomBottom: 76,
    },
  },
  {
    name: "1696x1080 (1920x1080)",
    viewWidth: 1696,
    viewHeight: 1080,
    metrics: {
      overviewTop: 72,
      overviewBottom: 76,
      overviewSideFolio: true,
      zoomTop: 262,
      zoomBottom: 76,
    },
  },
];

const TABLET_SCENARIOS: readonly DesktopViewportScenario[] = [
  {
    name: "544x1024 (768x1024 < lg)",
    viewWidth: 544,
    viewHeight: 1024,
    metrics: {
      overviewTop: 72,
      overviewBottom: 76,
      overviewSideFolio: false,
      zoomTop: 262,
      zoomBottom: 76,
    },
  },
  {
    name: "736x768 (960x768 < lg)",
    viewWidth: 736,
    viewHeight: 768,
    metrics: {
      overviewTop: 72,
      overviewBottom: 76,
      overviewSideFolio: false,
      zoomTop: 262,
      zoomBottom: 76,
    },
  },
];

const DESKTOP_SCENARIOS: readonly DesktopViewportScenario[] = [
  ...SPREAD_SCENARIOS,
  ...TABLET_SCENARIOS,
];

const MODELS: readonly RosaryModel[] = ["anglican", "five-decade"];

function assertNoNegativeZero(value: number, label: string): void {
  assert.ok(Number.isFinite(value), `${label} must be finite (got ${value})`);
  assert.equal(Object.is(value, -0), false, `${label} must not be -0`);
}

function assertSpreadFinite(spread: DesktopSpreadLayout, label: string): void {
  assertNoNegativeZero(spread.folioLeft, `${label}.folioLeft`);
  assertNoNegativeZero(spread.folioWidth, `${label}.folioWidth`);
  assertNoNegativeZero(spread.gutter, `${label}.gutter`);
  assertNoNegativeZero(spread.spineLeft, `${label}.spineLeft`);
  assertNoNegativeZero(spread.outerMargin, `${label}.outerMargin`);
  assertNoNegativeZero(spread.rosaryWidth, `${label}.rosaryWidth`);
}

function assertFramingFinite(framing: RosaryCameraFraming, label: string): void {
  assertNoNegativeZero(framing.fitWidth, `${label}.fitWidth`);
  assertNoNegativeZero(framing.fitHeight, `${label}.fitHeight`);
  assertNoNegativeZero(framing.overviewNdcX, `${label}.overviewNdcX`);
  assertNoNegativeZero(framing.overviewNdcY, `${label}.overviewNdcY`);
  assertNoNegativeZero(framing.zoomNdcX, `${label}.zoomNdcX`);
  assertNoNegativeZero(framing.zoomNdcY, `${label}.zoomNdcY`);
  if (framing.spread !== null) {
    assertSpreadFinite(framing.spread, `${label}.spread`);
  }
}

/** Mirrors RosaryCanvas desktop camera fitting (`fov = 32 deg`, `margin = 1.09`) for projection checks. */
function desktopVisibleWorldSize(
  bounds: RosaryBounds,
  viewWidth: number,
  viewHeight: number,
  framing: RosaryCameraFraming,
  zoom: number,
): { visW: number; visH: number } {
  const halfTanV = Math.tan((32 * Math.PI) / 360);
  const aspect = viewWidth / Math.max(1, viewHeight);
  const halfTanH = halfTanV * aspect;
  const heightRatio = Math.max(0.25, framing.fitHeight / Math.max(1, viewHeight));
  const widthRatio = Math.max(0.25, framing.fitWidth / Math.max(1, viewWidth));
  const distY = (bounds.height * 1.09) / (2 * halfTanV * heightRatio);
  const distX = (bounds.width * 1.09) / (2 * halfTanH * widthRatio);
  const baseCamZ = Math.max(distY, distX) + 0.4;
  const visH = 2 * (baseCamZ / zoom) * halfTanV;
  return { visW: visH * aspect, visH };
}

test("rosaryDesktopFraming computes illuminated book-spread symmetry, invariants, and safe fallbacks", () => {
  for (const scenario of SPREAD_SCENARIOS) {
    const { name, viewWidth, viewHeight, metrics } = scenario;
    const angFraming = rosaryDesktopFraming(viewWidth, viewHeight, metrics, "anglican");
    const fiveFraming = rosaryDesktopFraming(viewWidth, viewHeight, metrics, "five-decade");

    // Horizontal rosary center NDC is invariant between Anglican and Five-Decade forms
    // because symmetric spread centering yields (viewW - gutter - folioWidth) * 0.5.
    assert.equal(
      angFraming.overviewNdcX,
      fiveFraming.overviewNdcX,
      `${name} overviewNdcX invariant across Anglican vs Five-Decade`,
    );
    assert.equal(angFraming.fitWidth, fiveFraming.fitWidth, `${name} fitWidth shared`);
    assert.equal(angFraming.fitHeight, fiveFraming.fitHeight, `${name} fitHeight shared`);
    assert.equal(angFraming.overviewNdcY, fiveFraming.overviewNdcY, `${name} overviewNdcY shared`);

    for (const model of MODELS) {
      const layout = rosaryLayout(model);
      const framing = model === "anglican" ? angFraming : fiveFraming;

      assert.ok(framing.fitWidth >= 200, `${name}/${model} fitWidth >= 200`);
      assert.ok(framing.fitHeight >= 200, `${name}/${model} fitHeight >= 200`);
      assert.ok(Object.is(framing.zoomNdcX, 0), `${name}/${model} zoomNdcX is +0`);
      assert.ok(
        framing.overviewNdcY >= -0.45 && framing.overviewNdcY <= 0.25,
        `${name}/${model} overviewNdcY clamped`,
      );
      assert.ok(
        framing.zoomNdcY >= -0.36 && framing.zoomNdcY <= 0.05,
        `${name}/${model} zoomNdcY clamped`,
      );
      assert.ok(framing.overviewNdcX < 0, `${name}/${model} rosary shifts onto verso (left) page`);
      assertFramingFinite(framing, `${name}/${model} framing`);

      const spread = framing.spread;
      assert.ok(spread !== null, `${name}/${model} produces book-spread layout`);
      assert.ok(spread.folioWidth >= 320 && spread.folioWidth <= 432, `${name}/${model} folioWidth bounds`);
      assert.ok(spread.gutter >= 44 && spread.gutter <= 88, `${name}/${model} gutter bounds`);
      assert.ok(spread.rosaryWidth > 0, `${name}/${model} positive projected rosaryWidth`);

      // Overview safe dimensions, NDC, and spread geometry must be strictly invariant to
      // zoomTop/zoomBottom so base camera distance never shifts on overview <-> zoom transitions.
      const altZoom = rosaryDesktopFraming(
        viewWidth,
        viewHeight,
        { ...metrics, zoomTop: 72, zoomBottom: 96 },
        model,
      );
      assert.equal(altZoom.fitWidth, framing.fitWidth, `${name}/${model} fitWidth ignores zoom insets`);
      assert.equal(altZoom.fitHeight, framing.fitHeight, `${name}/${model} fitHeight ignores zoom insets`);
      assert.equal(altZoom.overviewNdcX, framing.overviewNdcX, `${name}/${model} overviewNdcX ignores zoom insets`);
      assert.equal(altZoom.overviewNdcY, framing.overviewNdcY, `${name}/${model} overviewNdcY ignores zoom insets`);
      assert.deepEqual(altZoom.spread, spread, `${name}/${model} spread ignores zoom insets`);

      // Verify exact 1x projection matches spread.rosaryWidth, outerMargin, spine, and folio symmetry.
      const { visW: visW1, visH: visH1 } = desktopVisibleWorldSize(
        layout.bounds,
        viewWidth,
        viewHeight,
        framing,
        1,
      );
      const ov = rosaryZoomCameraTarget(layout, 0, 1, 1, visH1, {
        visibleWidthAtZoom: visW1,
        overviewNdcX: framing.overviewNdcX,
        overviewNdcY: framing.overviewNdcY,
        zoomNdcX: framing.zoomNdcX,
        zoomNdcY: framing.zoomNdcY,
      });
      const rosaryLeft = ((layout.bounds.minX - ov.x) / (visW1 * 0.5) + 1) * 0.5 * viewWidth;
      const rosaryRight = ((layout.bounds.maxX - ov.x) / (visW1 * 0.5) + 1) * 0.5 * viewWidth;
      assert.ok(
        Math.abs(rosaryRight - rosaryLeft - spread.rosaryWidth) < 1e-6,
        `${name}/${model} spread.rosaryWidth matches exact 1x projection`,
      );
      assert.ok(
        Math.abs(rosaryLeft - spread.outerMargin) < 1e-6,
        `${name}/${model} spread.outerMargin matches projected rosary left edge`,
      );

      const leftMargin = rosaryLeft;
      const rightMargin = viewWidth - (spread.folioLeft + spread.folioWidth);
      const spreadMidpoint = (rosaryLeft + spread.folioLeft + spread.folioWidth) * 0.5;
      assert.ok(
        Math.abs(leftMargin - rightMargin) <= 1.5,
        `${name}/${model} outer margins balanced (L=${leftMargin.toFixed(2)}, R=${rightMargin.toFixed(2)})`,
      );
      assert.ok(
        Math.abs(spreadMidpoint - viewWidth * 0.5) <= 1.0,
        `${name}/${model} spread midpoint (${spreadMidpoint.toFixed(2)}) matches viewWidth/2 (${viewWidth * 0.5})`,
      );
      assert.ok(leftMargin >= 24 - 1e-6 && rightMargin >= 24 - 1e-6, `${name}/${model} clears 24px outerPad`);
      assert.ok(
        rosaryRight < spread.spineLeft && spread.spineLeft < spread.folioLeft,
        `${name}/${model} spineLeft (${spread.spineLeft}) strictly between rosaryRight (${rosaryRight.toFixed(1)}) and folioLeft (${spread.folioLeft})`,
      );

      // Hidden text (overviewSideFolio: false) keeps overview dead-center with spread: null.
      const hidden = rosaryDesktopFraming(
        viewWidth,
        viewHeight,
        { ...metrics, overviewSideFolio: false, overviewRight: 384, zoomTop: metrics.overviewTop },
        model,
      );
      assert.equal(hidden.spread, null, `${name}/${model} hidden text has null spread`);
      assert.ok(Object.is(hidden.overviewNdcX, 0), `${name}/${model} hidden text keeps overview dead-center`);
      assert.equal(hidden.fitWidth, Math.max(200, viewWidth - 32), `${name}/${model} hidden fitWidth`);
      assert.ok(
        Math.abs(hidden.zoomNdcY) < 0.05,
        `${name}/${model} hidden top band centers zoomed beads optically (got ${hidden.zoomNdcY})`,
      );

      // With top reading band visible, zoomed vertical center sits strictly inside the open band.
      assert.ok(framing.zoomNdcY < 0, `${name}/${model} zoomed band shifts active bead below center`);
      const zoomCenterPx = (1 - framing.zoomNdcY) * 0.5 * viewHeight;
      assert.ok(
        zoomCenterPx > metrics.zoomTop && zoomCenterPx < viewHeight - metrics.zoomBottom,
        `${name}/${model} zoom center ${zoomCenterPx.toFixed(1)}px inside (${metrics.zoomTop}, ${viewHeight - metrics.zoomBottom})`,
      );
    }
  }

  // Tablet (< lg) viewports with overviewSideFolio: false stay dead-center with spread: null.
  for (const tablet of TABLET_SCENARIOS) {
    for (const model of MODELS) {
      const f = rosaryDesktopFraming(tablet.viewWidth, tablet.viewHeight, tablet.metrics, model);
      assertFramingFinite(f, `${tablet.name}/${model}`);
      assert.equal(f.spread, null);
      assert.equal(f.fitWidth, tablet.viewWidth - 32);
      assert.equal(f.fitHeight, tablet.viewHeight - tablet.metrics.overviewTop - tablet.metrics.overviewBottom);
      assert.ok(Object.is(f.overviewNdcX, 0));
    }
  }

  // Narrow viewport (< 680px) with overviewSideFolio: true gracefully disables spread.
  for (const narrowW of [600, 679]) {
    for (const model of MODELS) {
      const narrow = rosaryDesktopFraming(
        narrowW,
        768,
        { overviewTop: 72, overviewBottom: 76, overviewSideFolio: true, zoomTop: 262, zoomBottom: 76 },
        model,
      );
      assertFramingFinite(narrow, `narrow-${narrowW}/${model}`);
      assert.equal(narrow.spread, null, `viewW=${narrowW} disables side-folio spread`);
      assert.ok(Object.is(narrow.overviewNdcX, 0), `viewW=${narrowW} stays horizontally centered`);
      assert.equal(narrow.fitWidth, Math.max(200, narrowW - 32));
    }
  }

  // Exact lower spread threshold (viewW = 680) activates a clean, balanced spread.
  for (const model of MODELS) {
    const minSpread = rosaryDesktopFraming(
      680,
      768,
      { overviewTop: 72, overviewBottom: 76, overviewSideFolio: true, zoomTop: 262, zoomBottom: 76 },
      model,
    );
    assertFramingFinite(minSpread, `min-spread-680/${model}`);
    const spread = minSpread.spread;
    assert.ok(spread !== null);
    assert.equal(spread.folioWidth, 320);
    assert.equal(spread.gutter, 44);
    const rightMargin = 680 - (spread.folioLeft + spread.folioWidth);
    assert.ok(Math.abs(spread.outerMargin - rightMargin) <= 1.5);
    const rosaryRight = spread.outerMargin + spread.rosaryWidth;
    assert.ok(rosaryRight < spread.spineLeft && spread.spineLeft < spread.folioLeft);
  }

  // Legacy overviewRight fallback (when overviewSideFolio is omitted) remains intact with spread: null.
  const legacyWide = rosaryDesktopFraming(
    1696,
    1080,
    { overviewTop: 72, overviewBottom: 76, overviewRight: 400, zoomTop: 262, zoomBottom: 76 },
    "anglican",
  );
  assert.equal(legacyWide.spread, null);
  assert.ok(Object.is(legacyWide.overviewNdcX, 0));

  const legacyMedFive = rosaryDesktopFraming(
    1216,
    900,
    { overviewTop: 72, overviewBottom: 76, overviewRight: 384, zoomTop: 262, zoomBottom: 76 },
    "five-decade",
  );
  const legacyMedAng = rosaryDesktopFraming(
    1216,
    900,
    { overviewTop: 72, overviewBottom: 76, overviewRight: 384, zoomTop: 262, zoomBottom: 76 },
    "anglican",
  );
  assert.equal(legacyMedFive.spread, null);
  assert.equal(legacyMedAng.spread, null);
  assert.ok(Object.is(legacyMedFive.overviewNdcX, 0));
  assert.ok(legacyMedAng.overviewNdcX < 0);

  const legacyTight = rosaryDesktopFraming(
    800,
    768,
    { overviewTop: 72, overviewBottom: 76, overviewRight: 440, zoomTop: 262, zoomBottom: 76 },
    "anglican",
  );
  assert.equal(legacyTight.spread, null);
  const legacyTightCenterPx = (legacyTight.overviewNdcX + 1) * 0.5 * 800;
  assert.ok(Math.abs(legacyTightCenterPx - (16 + legacyTight.fitWidth * 0.5)) < 1e-9);

  // Symmetric insets normalize to exact +0; extreme insets clamp; invalid inputs stay finite and safe.
  const symmetric = rosaryDesktopFraming(
    1200,
    800,
    { overviewTop: 80, overviewBottom: 80, overviewSideFolio: false, zoomTop: 80, zoomBottom: 80 },
    "anglican",
  );
  assert.equal(symmetric.spread, null);
  assert.ok(Object.is(symmetric.overviewNdcX, 0));
  assert.ok(Object.is(symmetric.overviewNdcY, 0));
  assert.ok(Object.is(symmetric.zoomNdcX, 0));
  assert.ok(Object.is(symmetric.zoomNdcY, 0));

  const extremeTop = rosaryDesktopFraming(
    1056,
    600,
    { overviewTop: 320, overviewBottom: 20, overviewSideFolio: false, zoomTop: 420, zoomBottom: 60 },
    "five-decade",
  );
  assert.equal(extremeTop.overviewNdcY, -0.45);
  assert.equal(extremeTop.zoomNdcY, -0.36);

  const extremeBottom = rosaryDesktopFraming(
    1056,
    600,
    { overviewTop: 10, overviewBottom: 300, overviewSideFolio: false, zoomTop: 0, zoomBottom: 120 },
    "five-decade",
  );
  assert.equal(extremeBottom.overviewNdcY, 0.25);
  assert.equal(extremeBottom.zoomNdcY, 0.05);

  const degenerate = rosaryDesktopFraming(
    0,
    Number.NaN,
    {
      overviewTop: -20,
      overviewBottom: Number.NaN,
      overviewSideFolio: true,
      overviewRight: -10,
      zoomTop: Number.POSITIVE_INFINITY,
      zoomBottom: -5,
    },
    "anglican",
  );
  assert.equal(degenerate.fitWidth, 200);
  assert.equal(degenerate.fitHeight, 200);
  assert.equal(degenerate.spread, null);
  assertFramingFinite(degenerate, "degenerate");

  const degenerateSpread = rosaryDesktopFraming(
    1216,
    900,
    {
      overviewTop: -20,
      overviewBottom: Number.NaN,
      overviewSideFolio: true,
      zoomTop: Number.POSITIVE_INFINITY,
      zoomBottom: -5,
    },
    "five-decade",
  );
  assert.ok(degenerateSpread.spread !== null);
  assertFramingFinite(degenerateSpread, "degenerateSpread");
});

test("tablet (< lg) 1x overview with a tall top-band card clears the upper rosary crown and bottom dock", () => {
  const tabletTopBandCases = [
    {
      name: "544x1024 (768x1024 < lg, mid top band)",
      viewWidth: 544,
      viewHeight: 1024,
      overviewTop: 380,
      overviewBottom: 78,
    },
    {
      name: "544x1024 (768x1024 < lg, tall 30dvh top band)",
      viewWidth: 544,
      viewHeight: 1024,
      overviewTop: 480,
      overviewBottom: 78,
    },
    {
      name: "736x768 (960x768 < lg, tall top band)",
      viewWidth: 736,
      viewHeight: 768,
      overviewTop: 360,
      overviewBottom: 78,
    },
  ] as const;

  for (const tc of tabletTopBandCases) {
    const metrics: DesktopFramingMetrics = {
      overviewTop: tc.overviewTop,
      overviewBottom: tc.overviewBottom,
      overviewSideFolio: false,
      zoomTop: tc.overviewTop,
      zoomBottom: tc.overviewBottom,
    };
    for (const model of MODELS) {
      const layout = rosaryLayout(model);
      const df = rosaryDesktopFraming(tc.viewWidth, tc.viewHeight, metrics, model);
      assertFramingFinite(df, `${tc.name}/${model}`);
      assert.equal(df.spread, null, `${tc.name}/${model} has no side-folio spread`);
      assert.ok(Object.is(df.overviewNdcX, 0), `${tc.name}/${model} stays horizontally centered`);
      assert.ok(
        df.overviewNdcY < -0.25 && df.overviewNdcY >= -0.45,
        `${tc.name}/${model} uses expanded lower clamp (got ${df.overviewNdcY.toFixed(4)})`,
      );

      const { visW, visH } = desktopVisibleWorldSize(
        layout.bounds,
        tc.viewWidth,
        tc.viewHeight,
        df,
        1,
      );
      const ov = rosaryZoomCameraTarget(layout, 0, 1, 1, visH, {
        visibleWidthAtZoom: visW,
        overviewNdcX: df.overviewNdcX,
        overviewNdcY: df.overviewNdcY,
        zoomNdcX: df.zoomNdcX,
        zoomNdcY: df.zoomNdcY,
      });

      const topPx = (1 - (layout.bounds.maxY - ov.y) / (visH * 0.5)) * 0.5 * tc.viewHeight;
      const bottomPx = (1 - (layout.bounds.minY - ov.y) / (visH * 0.5)) * 0.5 * tc.viewHeight;
      const leftPx = ((layout.bounds.minX - ov.x) / (visW * 0.5) + 1) * 0.5 * tc.viewWidth;
      const rightPx = ((layout.bounds.maxX - ov.x) / (visW * 0.5) + 1) * 0.5 * tc.viewWidth;

      assert.ok(
        topPx > tc.overviewTop,
        `${tc.name}/${model} 1x crown (${topPx.toFixed(1)}px) clears top band (${tc.overviewTop}px) with positive margin`,
      );
      assert.ok(
        bottomPx < tc.viewHeight - tc.overviewBottom,
        `${tc.name}/${model} 1x bottom (${bottomPx.toFixed(1)}px) clears bottom dock (${tc.viewHeight - tc.overviewBottom}px)`,
      );
      assert.ok(leftPx >= 16 && rightPx <= tc.viewWidth - 16, `${tc.name}/${model} clears horizontal edges`);
    }
  }
});

test("extended rosaryZoomCameraTarget and clampRosaryCameraTarget center and keep all desktop beads unclipped", () => {
  const trent = trentSteps("joyful");

  for (const scenario of DESKTOP_SCENARIOS) {
    const { name, viewWidth, viewHeight, metrics } = scenario;
    for (const model of MODELS) {
      const layout = rosaryLayout(model);
      const df = rosaryDesktopFraming(viewWidth, viewHeight, metrics, model);

      // At 1x overview, camera shifts the rosary origin to (overviewNdcX, overviewNdcY)
      // regardless of active bead, keeping all four bounds clear of chrome and side folio,
      // and leaving the overview camera target strictly unclipped.
      const { visW: visW1, visH: visH1 } = desktopVisibleWorldSize(
        layout.bounds,
        viewWidth,
        viewHeight,
        df,
        1,
      );
      const framingAt1 = {
        visibleWidthAtZoom: visW1,
        overviewNdcX: df.overviewNdcX,
        overviewNdcY: df.overviewNdcY,
        zoomNdcX: df.zoomNdcX,
        zoomNdcY: df.zoomNdcY,
      };
      const extraPad1 = {
        x: Math.max(Math.abs(df.overviewNdcX), Math.abs(df.zoomNdcX)) * visW1 * 0.5,
        y: Math.max(Math.abs(df.overviewNdcY), Math.abs(df.zoomNdcY)) * visH1 * 0.5,
      };
      const ovA = rosaryZoomCameraTarget(layout, 0, 1, 1, visH1, framingAt1);
      const ovB = rosaryZoomCameraTarget(layout, 12, 13, 1, visH1, framingAt1);
      assert.deepEqual(ovA, ovB, `${name}/${model} overview target independent of active bead`);
      assert.deepEqual(
        clampRosaryCameraTarget(layout, ovA.x, ovA.y, extraPad1),
        ovA,
        `${name}/${model} 1x overview camera target not clipped`,
      );
      assertNoNegativeZero(ovA.x, `${name}/${model} ovA.x`);
      assertNoNegativeZero(ovA.y, `${name}/${model} ovA.y`);

      const leftPx = ((layout.bounds.minX - ovA.x) / (visW1 * 0.5) + 1) * 0.5 * viewWidth;
      const rightPx = ((layout.bounds.maxX - ovA.x) / (visW1 * 0.5) + 1) * 0.5 * viewWidth;
      const topPx = (1 - (layout.bounds.maxY - ovA.y) / (visH1 * 0.5)) * 0.5 * viewHeight;
      const bottomPx = (1 - (layout.bounds.minY - ovA.y) / (visH1 * 0.5)) * 0.5 * viewHeight;
      assert.ok(leftPx >= 16, `${name}/${model} 1x left edge (${leftPx.toFixed(1)}px) clears margin`);
      assert.ok(topPx >= metrics.overviewTop, `${name}/${model} 1x top (${topPx.toFixed(1)}px) clears top bar`);
      assert.ok(
        bottomPx <= viewHeight - metrics.overviewBottom,
        `${name}/${model} 1x bottom (${bottomPx.toFixed(1)}px) clears bottom dock`,
      );
      if (df.spread) {
        assert.ok(
          leftPx >= 24 - 1e-6,
          `${name}/${model} 1x spread left edge (${leftPx.toFixed(1)}px) clears 24px outerPad`,
        );
        assert.ok(
          rightPx < df.spread.spineLeft && df.spread.spineLeft < df.spread.folioLeft,
          `${name}/${model} 1x spread right edge (${rightPx.toFixed(1)}px) < spine (${df.spread.spineLeft}) < folio (${df.spread.folioLeft})`,
        );
      }

      // Every node projects strictly inside the viewport safe bounds at 1x overview.
      for (let i = 0; i < layout.nodes.length; i++) {
        const node = layout.nodes[i]!;
        const nx = ((node.x - ovA.x) / (visW1 * 0.5) + 1) * 0.5 * viewWidth;
        const ny = (1 - (node.y - ovA.y) / (visH1 * 0.5)) * 0.5 * viewHeight;
        assert.ok(
          nx > 0 && nx < (df.spread ? df.spread.folioLeft : viewWidth),
          `${name}/${model} 1x node ${i} x=${nx.toFixed(1)}px unclipped`,
        );
        assert.ok(
          ny > metrics.overviewTop && ny < viewHeight - metrics.overviewBottom,
          `${name}/${model} 1x node ${i} y=${ny.toFixed(1)}px unclipped`,
        );
      }

      // Mid-zoom (zoom = 1.425 -> t = 0.5) interpolates smoothly between overview and zoom targets.
      const { visW: visWMid, visH: visHMid } = desktopVisibleWorldSize(
        layout.bounds,
        viewWidth,
        viewHeight,
        df,
        1.425,
      );
      const midFraming = {
        visibleWidthAtZoom: visWMid,
        overviewNdcX: df.overviewNdcX,
        overviewNdcY: df.overviewNdcY,
        zoomNdcX: df.zoomNdcX,
        zoomNdcY: df.zoomNdcY,
      };
      const ovMid = rosaryZoomCameraTarget(layout, 5, 6, 1, visHMid, midFraming);
      const zmMid = rosaryZoomCameraTarget(layout, 5, 6, 2.0, visHMid, midFraming);
      const halfMid = rosaryZoomCameraTarget(layout, 5, 6, 1.425, visHMid, midFraming);
      assert.ok(Math.abs(halfMid.x - (ovMid.x + zmMid.x) * 0.5) < 1e-9, `${name}/${model} mid-zoom x`);
      assert.ok(Math.abs(halfMid.y - (ovMid.y + zmMid.y) * 0.5) < 1e-9, `${name}/${model} mid-zoom y`);

      // At closeup and max zoom, every single node and chain space stays unclipped by extraPad
      // and projects horizontally near center and vertically inside the open zoomed reading band.
      const closeup = rosaryCloseupZoom(model);
      for (const zoom of [closeup, ROSARY_MAX_ZOOM]) {
        const { visW, visH } = desktopVisibleWorldSize(layout.bounds, viewWidth, viewHeight, df, zoom);
        const framing = {
          visibleWidthAtZoom: visW,
          overviewNdcX: df.overviewNdcX,
          overviewNdcY: df.overviewNdcY,
          zoomNdcX: df.zoomNdcX,
          zoomNdcY: df.zoomNdcY,
        };
        const extraPad = {
          x: Math.max(Math.abs(df.overviewNdcX), Math.abs(df.zoomNdcX)) * visW * 0.5,
          y: Math.max(Math.abs(df.overviewNdcY), Math.abs(df.zoomNdcY)) * visH * 0.5,
        };

        for (let i = 0; i < layout.nodes.length; i++) {
          const next = (i + 1) % layout.nodes.length;
          const target = rosaryZoomCameraTarget(layout, i, next, zoom, visH, framing);
          const clamped = clampRosaryCameraTarget(layout, target.x, target.y, extraPad);
          assert.deepEqual(clamped, target, `${name}/${model} z=${zoom} node ${i} not clipped`);

          if (zoom === closeup) {
            const node = layout.nodes[i]!;
            const screenFracX = 0.5 + (node.x - target.x) / visW;
            const screenFracY = 0.5 - (node.y - target.y) / visH;
            assert.ok(
              Math.abs(screenFracX - 0.5) < 0.08,
              `${name}/${model} node ${i} near horizontal center (got ${(screenFracX * 100).toFixed(1)}%)`,
            );
            const beadPxY = screenFracY * viewHeight;
            assert.ok(
              beadPxY > metrics.zoomTop && beadPxY < viewHeight - metrics.zoomBottom,
              `${name}/${model} node ${i} y=${beadPxY.toFixed(1)}px inside open zoomed band`,
            );

            // Without look-ahead (same active & next), active node projects dead-center horizontally.
            const exact = rosaryZoomCameraTarget(layout, i, i, zoom, visH, framing);
            assert.ok(Math.abs(exact.x - node.x) < 1e-12, `${name}/${model} node ${i} exact center x`);
          }
        }

        if (model === "five-decade" && zoom === closeup) {
          for (const id of ["gb-open", "d1-gb", "d2-fatima", "d5-gb"]) {
            const idx = trent.findIndex((s) => s.id === id);
            const curT = stepTarget("trent", trent, idx);
            const nxtT = stepTarget("trent", trent, idx + 1);
            const target = rosaryZoomCameraTarget(layout, curT, nxtT, zoom, visH, framing);
            const clamped = clampRosaryCameraTarget(layout, target.x, target.y, extraPad);
            assert.deepEqual(clamped, target, `${name} chain ${id} not clipped`);
            const pos = stepTargetRestPosition(layout, curT);
            const beadPxY = (0.5 - (pos.y - target.y) / visH) * viewHeight;
            assert.ok(
              beadPxY > metrics.zoomTop && beadPxY < viewHeight - metrics.zoomBottom,
              `${name} chain ${id} sits in open zoomed band`,
            );
          }
        }
      }
    }
  }
});

test("rosaryZoomCameraTarget and clampRosaryCameraTarget preserve -0-free backward compatibility and extraPad framing bounds", () => {
  for (const model of MODELS) {
    const layout = rosaryLayout(model);
    const emptyLayout = { ...layout, nodes: [] };
    const closeup = rosaryCloseupZoom(model);

    // Empty layout always yields exact +0 { x: 0, y: 0 }, with or without framing.
    for (const z of [1, 1.5, closeup]) {
      const a = rosaryZoomCameraTarget(emptyLayout, 0, 1, z, 8);
      const b = rosaryZoomCameraTarget(emptyLayout, 0, 1, z, 8, {
        visibleWidthAtZoom: 12,
        overviewNdcX: -0.2,
        overviewNdcY: 0.1,
        zoomNdcX: -0.1,
        zoomNdcY: -0.2,
      });
      assert.deepEqual(a, { x: 0, y: 0 });
      assert.deepEqual(b, { x: 0, y: 0 });
      assertNoNegativeZero(a.x, `${model} empty a.x`);
      assertNoNegativeZero(a.y, `${model} empty a.y`);
      assertNoNegativeZero(b.x, `${model} empty b.x`);
      assertNoNegativeZero(b.y, `${model} empty b.y`);
    }

    // Default 5-arg calls match explicit default framing bit-for-bit and never emit -0.
    const defaultFraming = {
      visibleWidthAtZoom: 12,
      overviewNdcX: 0,
      overviewNdcY: 0,
      zoomNdcX: 0,
      zoomNdcY: ROSARY_ZOOM_ACTIVE_NDC_Y,
    };
    for (const z of [1, 1.425, closeup]) {
      for (const [activeIdx, nextIdx] of [
        [0, 0],
        [0, 1],
        [1, 2],
        [12, 13],
      ] as const) {
        const legacy = rosaryZoomCameraTarget(layout, activeIdx, nextIdx, z, 6);
        const explicit = rosaryZoomCameraTarget(layout, activeIdx, nextIdx, z, 6, defaultFraming);
        const emptyObj = rosaryZoomCameraTarget(layout, activeIdx, nextIdx, z, 6, {});
        assert.deepEqual(
          explicit,
          legacy,
          `${model} z=${z} nodes=${activeIdx}->${nextIdx} explicit matches 5-arg`,
        );
        assert.deepEqual(
          emptyObj,
          legacy,
          `${model} z=${z} nodes=${activeIdx}->${nextIdx} {} matches 5-arg`,
        );
        assertNoNegativeZero(legacy.x, `${model} legacy.x`);
        assertNoNegativeZero(legacy.y, `${model} legacy.y`);
        assertNoNegativeZero(explicit.x, `${model} explicit.x`);
        assertNoNegativeZero(explicit.y, `${model} explicit.y`);
      }
    }

    // Explicit -0 framing inputs still return exact +0.
    const negZeroOv = rosaryZoomCameraTarget(layout, 0, 1, 1, 8, {
      visibleWidthAtZoom: 10,
      overviewNdcX: -0,
      overviewNdcY: -0,
    });
    assert.ok(Object.is(negZeroOv.x, 0) && Object.is(negZeroOv.y, 0));

    const negZeroClamp = clampRosaryCameraTarget(layout, -0, -0);
    assert.ok(Object.is(negZeroClamp.x, 0) && Object.is(negZeroClamp.y, 0));

    // clampRosaryCameraTarget treats omitted, empty, zero, and negative extraPad identically.
    const baseFar = clampRosaryCameraTarget(layout, 50, -50);
    assert.deepEqual(clampRosaryCameraTarget(layout, 50, -50, undefined), baseFar);
    assert.deepEqual(clampRosaryCameraTarget(layout, 50, -50, {}), baseFar);
    assert.deepEqual(clampRosaryCameraTarget(layout, 50, -50, { x: 0, y: 0 }), baseFar);
    assert.deepEqual(clampRosaryCameraTarget(layout, 50, -50, { x: -4, y: -3 }), baseFar);

    // Extreme rightmost bead with horizontal framing offset: 3-arg clamp clips it,
    // while 4-arg extraPad keeps it unclipped and still bounds extreme manual panning.
    let rightmost = layout.nodes[0]!;
    for (const n of layout.nodes) {
      if (n.x > rightmost.x) rightmost = n;
    }
    const visW = 7.0;
    const visH = 5.0;
    const zoomNdcX = -0.38;
    const zoomNdcY = -0.25;
    const target = rosaryZoomCameraTarget(layout, rightmost.index, rightmost.index, 3.2, visH, {
      visibleWidthAtZoom: visW,
      zoomNdcX,
      zoomNdcY,
    });
    const clipped = clampRosaryCameraTarget(layout, target.x, target.y);
    assert.ok(clipped.x < target.x, `${model} 3-arg clamp clips large horizontal framing offset`);

    const extraPad = {
      x: Math.abs(zoomNdcX) * visW * 0.5,
      y: Math.abs(zoomNdcY) * visH * 0.5,
    };
    const unclipped = clampRosaryCameraTarget(layout, target.x, target.y, extraPad);
    assert.deepEqual(unclipped, target, `${model} 4-arg extraPad leaves rightmost bead unclipped`);

    const paddedFar = clampRosaryCameraTarget(layout, 50, -50, extraPad);
    assert.ok(
      Math.abs(paddedFar.x - (layout.bounds.maxX + 0.9 + extraPad.x)) < 1e-12,
      `${model} extraPad max X bound`,
    );
    assert.ok(
      Math.abs(paddedFar.y - (layout.bounds.minY - 1.4 - extraPad.y)) < 1e-12,
      `${model} extraPad min Y bound`,
    );
  }
});
