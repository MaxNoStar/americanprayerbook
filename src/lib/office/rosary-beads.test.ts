import assert from "node:assert/strict";
import { test } from "node:test";
import { anglicanSteps, fiveDecadeSteps, trentSteps } from "../../data/rosary.ts";
import {
  ROSARY_COLORS,
  ROSARY_COLOR_IDS,
  ROSARY_MAX_ZOOM,
  ROSARY_METALS,
  ROSARY_MIN_ZOOM,
  clampRosaryCameraTarget,
  nodeToStepIndex,
  passedNodeIndices,
  rosaryCloseupZoom,
  rosaryLayout,
  rosaryLoopBounds,
  rosaryModelFor,
  rosaryOverlayRect,
  rosaryZoomCameraTarget,
  rosaryZoomProgress,
  stepToNodeIndex,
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
  // Pendant tail climbs vertically from crucifix to medal.
  for (let i = 0; i < 6; i++) {
    assert.ok(layout.nodes[i]!.y < layout.nodes[i + 1]!.y, `pendant climbs ${i} -> ${i + 1}`);
  }
  // Our Father beads around the loop sit at 17, 28, 39, 50.
  for (const idx of [17, 28, 39, 50]) {
    assert.equal(layout.nodes[idx]!.kind, "large");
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
