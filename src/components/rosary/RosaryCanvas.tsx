import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { RosaryStep } from "@/data/rosary";
import {
  ROSARY_METALS,
  nodeToStepIndex,
  passedNodeIndices,
  rosaryLayout,
  rosaryModelFor,
  stepToNodeIndex,
  type RosaryLayout,
  type RosaryModel,
  type RosaryNode,
} from "@/lib/office/rosary-beads";
import type {
  RosaryColorId,
  RosaryFinishId,
  RosaryKind,
  RosaryMetalId,
} from "@/lib/office/types";
import {
  RosaryTextureCache,
  applyFinishToMaterial,
  createGlowTexture,
  createStudioEnvironment,
} from "./rosary-textures";

export type RosaryCanvasProps = {
  kind: RosaryKind;
  steps: readonly RosaryStep[];
  stepIndex: number;
  color: RosaryColorId;
  finish: RosaryFinishId;
  metal: RosaryMetalId;
  onSelectStep: (stepIndex: number) => void;
  onFallback?: () => void;
};

type NodeVisual = {
  node: RosaryNode;
  group: THREE.Group;
  beadMesh: THREE.Mesh | null;
  collars: THREE.Mesh[];
  hitMesh: THREE.Mesh;
};

type ModelObjects = {
  model: RosaryModel;
  layout: RosaryLayout;
  group: THREE.Group;
  nodes: NodeVisual[];
  hitMeshes: THREE.Mesh[];
  chainLinks: THREE.InstancedMesh;
  chainPins: THREE.InstancedMesh;
  disposables: { dispose: () => void }[];
  restPos: THREE.Vector3[];
  pos: THREE.Vector3[];
  vel: THREE.Vector3[];
  restEdgeLengths: number[];
  neighbors: number[][];
};

const UP = new THREE.Vector3(0, 1, 0);
const MAX_CHAIN_LINKS = 640;
const MAX_CHAIN_PINS = 128;

function seededRand(seed: number): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function readThemePalette(): { rubric: THREE.Color; isDark: boolean } {
  const root = document.documentElement;
  const themeAttr = root.getAttribute("data-theme");
  const isDark =
    themeAttr === "dark" ||
    (themeAttr !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const cssRubric = getComputedStyle(root).getPropertyValue("--color-rubric").trim();
  const rubric = new THREE.Color(cssRubric || (isDark ? "#d98a86" : "#8f2d3a"));
  return { rubric, isDark };
}

/** Creates a 2D Latin cross shape centered around (0, 0). */
function makeCrossShape(
  armHalfW: number,
  topY: number,
  bottomY: number,
  crossY: number,
  crossHalfSpan: number,
  crossHalfH: number,
  flare = 0.012,
): THREE.Shape {
  const s = new THREE.Shape();
  // Start at top-left of vertical beam and walk clockwise.
  s.moveTo(-armHalfW - flare, topY);
  s.lineTo(armHalfW + flare, topY);
  s.lineTo(armHalfW, topY - 0.04);
  s.lineTo(armHalfW, crossY + crossHalfH);
  s.lineTo(crossHalfSpan - 0.04, crossY + crossHalfH);
  s.lineTo(crossHalfSpan, crossY + crossHalfH + flare);
  s.lineTo(crossHalfSpan, crossY - crossHalfH - flare);
  s.lineTo(crossHalfSpan - 0.04, crossY - crossHalfH);
  s.lineTo(armHalfW, crossY - crossHalfH);
  s.lineTo(armHalfW, bottomY + 0.04);
  s.lineTo(armHalfW + flare, bottomY);
  s.lineTo(-armHalfW - flare, bottomY);
  s.lineTo(-armHalfW, bottomY + 0.04);
  s.lineTo(-armHalfW, crossY - crossHalfH);
  s.lineTo(-crossHalfSpan + 0.04, crossY - crossHalfH);
  s.lineTo(-crossHalfSpan, crossY - crossHalfH - flare);
  s.lineTo(-crossHalfSpan, crossY + crossHalfH + flare);
  s.lineTo(-crossHalfSpan + 0.04, crossY + crossHalfH);
  s.lineTo(-armHalfW, crossY + crossHalfH);
  s.lineTo(-armHalfW, topY - 0.04);
  s.closePath();
  return s;
}

/** Creates a fluted metallic bead-cap collar that hugs a bead pole along +Y. */
function makeBeadCapGeometry(radius: number, ornate: boolean): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = ornate
    ? [
        new THREE.Vector2(radius * 0.24, radius * 1.13),
        new THREE.Vector2(radius * 0.38, radius * 1.1),
        new THREE.Vector2(radius * 0.34, radius * 1.03),
        new THREE.Vector2(radius * 0.56, radius * 0.99),
        new THREE.Vector2(radius * 0.72, radius * 0.86),
        new THREE.Vector2(radius * 0.66, radius * 0.81),
      ]
    : [
        new THREE.Vector2(radius * 0.24, radius * 1.09),
        new THREE.Vector2(radius * 0.36, radius * 1.05),
        new THREE.Vector2(radius * 0.54, radius * 0.96),
        new THREE.Vector2(radius * 0.62, radius * 0.86),
      ];
  return new THREE.LatheGeometry(pts, 16);
}

/** Creates a subtly faceted cushion-lantern geometry for the four Anglican cruciform beads. */
function makeCruciformBeadGeometry(radius: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const phi = (t - 0.5) * Math.PI; // -pi/2 .. +pi/2
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    // Super-ellipsoidal cushion profile: slightly broader shoulders, crisp sculptural feel.
    const r = radius * 1.08 * Math.pow(Math.max(0.001, c), 0.72);
    const y = radius * 0.96 * Math.sign(s) * Math.pow(Math.abs(s), 0.82);
    pts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  return new THREE.LatheGeometry(pts, 14);
}

function buildAnglicanCross(
  metalMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
  disposables: { dispose: () => void }[],
): THREE.Group {
  const group = new THREE.Group();

  const outerShape = makeCrossShape(0.068, 0.5, -0.52, 0.16, 0.33, 0.068, 0.014);
  const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  outerGeo.translate(0, 0, -0.024);
  disposables.push(outerGeo);
  group.add(new THREE.Mesh(outerGeo, metalMat));

  // Raised beveled central molding on both front and back faces.
  const innerShape = makeCrossShape(0.03, 0.44, -0.46, 0.16, 0.27, 0.03, 0.006);
  const innerGeo = new THREE.ExtrudeGeometry(innerShape, {
    depth: 0.092,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  innerGeo.translate(0, 0, -0.046);
  disposables.push(innerGeo);
  group.add(new THREE.Mesh(innerGeo, accentMat));

  // Small central medallion boss where the arms meet.
  const bossGeo = new THREE.CylinderGeometry(0.048, 0.056, 0.12, 16);
  bossGeo.rotateX(Math.PI / 2);
  disposables.push(bossGeo);
  const boss = new THREE.Mesh(bossGeo, accentMat);
  boss.position.set(0, 0.16, 0);
  group.add(boss);

  // Top bail ring and collar.
  const bailGeo = new THREE.TorusGeometry(0.06, 0.016, 12, 24);
  disposables.push(bailGeo);
  const bail = new THREE.Mesh(bailGeo, metalMat);
  bail.position.set(0, 0.555, 0);
  group.add(bail);

  const collarGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.05, 12);
  disposables.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, accentMat);
  collar.position.set(0, 0.505, 0);
  group.add(collar);

  return group;
}

function buildCrucifix(
  metalMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
  disposables: { dispose: () => void }[],
): THREE.Group {
  const group = new THREE.Group();

  // Beveled Latin cross body.
  const outerShape = makeCrossShape(0.068, 0.52, -0.54, 0.17, 0.34, 0.066, 0.012);
  const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.017,
    bevelSegments: 3,
  });
  outerGeo.translate(0, 0, -0.024);
  disposables.push(outerGeo);
  group.add(new THREE.Mesh(outerGeo, metalMat));

  // Subtle recessed inner frame line along the cross.
  const trimShape = makeCrossShape(0.044, 0.48, -0.5, 0.17, 0.3, 0.042, 0.006);
  const trimGeo = new THREE.ExtrudeGeometry(trimShape, {
    depth: 0.064,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  trimGeo.translate(0, 0, -0.032);
  disposables.push(trimGeo);
  group.add(new THREE.Mesh(trimGeo, metalMat));

  // INRI scroll plaque above the corpus.
  const plaqueGeo = new THREE.BoxGeometry(0.11, 0.064, 0.022);
  disposables.push(plaqueGeo);
  const plaque = new THREE.Mesh(plaqueGeo, accentMat);
  plaque.position.set(0, 0.385, 0.046);
  group.add(plaque);

  const scrollRodGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.125, 10);
  scrollRodGeo.rotateZ(Math.PI / 2);
  disposables.push(scrollRodGeo);
  for (const dy of [-0.031, 0.031]) {
    const rod = new THREE.Mesh(scrollRodGeo, accentMat);
    rod.position.set(0, 0.385 + dy, 0.048);
    group.add(rod);
  }

  // Sculpted classical relief corpus on the front face (+Z).
  const corpus = new THREE.Group();
  corpus.position.set(0, 0, 0.052);

  // Bowed head and delicate nimbus/crown rim.
  const headGeo = new THREE.SphereGeometry(0.042, 16, 12);
  headGeo.scale(0.88, 1.08, 0.82);
  disposables.push(headGeo);
  const head = new THREE.Mesh(headGeo, accentMat);
  head.position.set(0.012, 0.255, 0.022);
  head.rotation.set(0.28, 0, -0.22);
  corpus.add(head);

  const haloGeo = new THREE.TorusGeometry(0.056, 0.008, 8, 20);
  disposables.push(haloGeo);
  const halo = new THREE.Mesh(haloGeo, accentMat);
  halo.position.set(0, 0.265, -0.004);
  corpus.add(halo);

  // Chest and tapered torso.
  const chestGeo = new THREE.CapsuleGeometry(0.04, 0.11, 8, 14);
  chestGeo.scale(1.08, 1.0, 0.62);
  disposables.push(chestGeo);
  const chest = new THREE.Mesh(chestGeo, accentMat);
  chest.position.set(0, 0.11, 0.008);
  corpus.add(chest);

  // Draped loincloth (perizonium).
  const clothGeo = new THREE.CylinderGeometry(0.044, 0.05, 0.088, 12);
  clothGeo.scale(1.05, 1.0, 0.65);
  disposables.push(clothGeo);
  const cloth = new THREE.Mesh(clothGeo, accentMat);
  cloth.position.set(0, -0.005, 0.01);
  cloth.rotation.z = -0.08;
  corpus.add(cloth);

  // Outstretched arms reaching cleanly along the crossbar to nail bosses.
  const armGeo = new THREE.CapsuleGeometry(0.018, 0.22, 6, 10);
  armGeo.rotateZ(Math.PI / 2);
  disposables.push(armGeo);
  const leftArm = new THREE.Mesh(armGeo, accentMat);
  leftArm.position.set(-0.145, 0.18, 0.006);
  leftArm.rotation.z = -0.14;
  corpus.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, accentMat);
  rightArm.position.set(0.145, 0.18, 0.006);
  rightArm.rotation.z = 0.14;
  corpus.add(rightArm);

  // Legs descending smoothly to the footrest.
  const legGeo = new THREE.CapsuleGeometry(0.019, 0.21, 6, 10);
  disposables.push(legGeo);
  const leftLeg = new THREE.Mesh(legGeo, accentMat);
  leftLeg.position.set(-0.018, -0.145, 0.004);
  leftLeg.rotation.z = 0.06;
  corpus.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, accentMat);
  rightLeg.position.set(0.016, -0.145, 0.01);
  rightLeg.rotation.z = -0.07;
  corpus.add(rightLeg);

  // Small nail bosses and footrest (suppedaneum).
  const nailGeo = new THREE.SphereGeometry(0.015, 10, 8);
  disposables.push(nailGeo);
  for (const [nx, ny] of [
    [-0.268, 0.194],
    [0.268, 0.194],
    [0, -0.255],
  ] as const) {
    const nail = new THREE.Mesh(nailGeo, metalMat);
    nail.position.set(nx, ny, 0.014);
    corpus.add(nail);
  }

  const restGeo = new THREE.BoxGeometry(0.085, 0.022, 0.042);
  disposables.push(restGeo);
  const footrest = new THREE.Mesh(restGeo, metalMat);
  footrest.position.set(0, -0.285, 0.006);
  corpus.add(footrest);

  group.add(corpus);

  // Top bail ring and collar.
  const bailGeo = new THREE.TorusGeometry(0.062, 0.016, 12, 24);
  disposables.push(bailGeo);
  const bail = new THREE.Mesh(bailGeo, metalMat);
  bail.position.set(0, 0.575, 0);
  group.add(bail);

  const collarGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.05, 12);
  disposables.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, accentMat);
  collar.position.set(0, 0.525, 0);
  group.add(collar);

  return group;
}

function buildCenterpieceMedal(
  metalMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
  disposables: { dispose: () => void }[],
): THREE.Group {
  const group = new THREE.Group();

  // Scalloped oval medallion perimeter (12 soft scallops).
  const shape = new THREE.Shape();
  const steps = 72;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const scallop = 1 + 0.048 * Math.cos(a * 12);
    const x = 0.165 * scallop * Math.cos(a);
    const y = 0.215 * scallop * Math.sin(a);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.018);
  disposables.push(bodyGeo);
  group.add(new THREE.Mesh(bodyGeo, metalMat));

  // Raised oval rim on front and back.
  const rimGeo = new THREE.TorusGeometry(0.145, 0.012, 10, 32);
  rimGeo.scale(0.95, 1.24, 0.7);
  disposables.push(rimGeo);
  for (const dz of [-0.032, 0.032]) {
    const rim = new THREE.Mesh(rimGeo, accentMat);
    rim.position.set(0, 0, dz);
    group.add(rim);
  }

  // Embossed cross & rays on both faces.
  const crossShape = makeCrossShape(0.018, 0.115, -0.115, 0.024, 0.08, 0.018, 0.004);
  const crossGeo = new THREE.ExtrudeGeometry(crossShape, {
    depth: 0.082,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  crossGeo.translate(0, 0, -0.041);
  disposables.push(crossGeo);
  group.add(new THREE.Mesh(crossGeo, accentMat));

  // Four small corner studs around the central cross.
  const studGeo = new THREE.SphereGeometry(0.014, 10, 8);
  disposables.push(studGeo);
  for (const [sx, sy] of [
    [-0.055, 0.088],
    [0.055, 0.088],
    [-0.055, -0.058],
    [0.055, -0.058],
  ] as const) {
    const stud = new THREE.Mesh(studGeo, accentMat);
    stud.position.set(sx, sy, 0.04);
    group.add(stud);
  }

  // Three junction eyelets: top-left loop, top-right loop, bottom pendant tail.
  const eyeGeo = new THREE.TorusGeometry(0.032, 0.01, 10, 18);
  disposables.push(eyeGeo);
  const eyelets: [number, number, number][] = [
    [-0.105, 0.2, 0],
    [0.105, 0.2, 0],
    [0, -0.232, 0],
  ];
  for (const [ex, ey, ez] of eyelets) {
    const eye = new THREE.Mesh(eyeGeo, metalMat);
    eye.position.set(ex, ey, ez);
    group.add(eye);
  }

  return group;
}

function buildModelObjects(
  model: RosaryModel,
  beadMat: THREE.MeshPhysicalMaterial,
  metalMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
): ModelObjects {
  const layout = rosaryLayout(model);
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const nodes: NodeVisual[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  // Shared bead and collar geometries per radius/kind.
  const sphereGeos = new Map<number, THREE.SphereGeometry>();
  const collarGeos = new Map<string, THREE.LatheGeometry>();
  const getSphereGeo = (r: number) => {
    let g = sphereGeos.get(r);
    if (!g) {
      g = new THREE.SphereGeometry(r, 28, 20);
      sphereGeos.set(r, g);
      disposables.push(g);
    }
    return g;
  };
  const getCollarGeo = (r: number, ornate: boolean) => {
    const key = `${r}:${ornate ? "o" : "s"}`;
    let g = collarGeos.get(key);
    if (!g) {
      g = makeBeadCapGeometry(r, ornate);
      collarGeos.set(key, g);
      disposables.push(g);
    }
    return g;
  };

  let cruciformGeo: THREE.LatheGeometry | null = null;
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hitMat);

  for (const node of layout.nodes) {
    const nodeGroup = new THREE.Group();
    nodeGroup.position.set(node.x, node.y, node.z);

    let beadMesh: THREE.Mesh | null = null;
    const collars: THREE.Mesh[] = [];

    if (node.kind === "cross") {
      nodeGroup.add(buildAnglicanCross(metalMat, accentMat, disposables));
    } else if (node.kind === "crucifix") {
      nodeGroup.add(buildCrucifix(metalMat, accentMat, disposables));
    } else if (node.kind === "medal") {
      nodeGroup.add(buildCenterpieceMedal(metalMat, accentMat, disposables));
    } else if (node.kind === "cruciform") {
      if (!cruciformGeo) {
        cruciformGeo = makeCruciformBeadGeometry(node.radius);
        disposables.push(cruciformGeo);
      }
      beadMesh = new THREE.Mesh(cruciformGeo, beadMat);
      beadMesh.rotation.set(0, seededRand(node.index * 17 + 3) * Math.PI * 2, 0);
      nodeGroup.add(beadMesh);

      const capGeo = getCollarGeo(node.radius, true);
      const topCap = new THREE.Mesh(capGeo, metalMat);
      const botCap = new THREE.Mesh(capGeo, metalMat);
      botCap.rotation.x = Math.PI;
      nodeGroup.add(topCap, botCap);
      collars.push(topCap, botCap);
    } else {
      beadMesh = new THREE.Mesh(getSphereGeo(node.radius), beadMat);
      // Deterministic per-bead orientation keeping UV poles tucked near the metallic caps.
      beadMesh.rotation.set(
        (seededRand(node.index * 13 + 1) - 0.5) * 0.65,
        seededRand(node.index * 29 + 5) * Math.PI * 2,
        (seededRand(node.index * 43 + 9) - 0.5) * 0.65,
      );
      nodeGroup.add(beadMesh);

      const ornate = node.kind === "large" || node.kind === "invitatory";
      const capGeo = getCollarGeo(node.radius, ornate);
      const topCap = new THREE.Mesh(capGeo, metalMat);
      const botCap = new THREE.Mesh(capGeo, metalMat);
      botCap.rotation.x = Math.PI;
      nodeGroup.add(topCap, botCap);
      collars.push(topCap, botCap);
    }

    // Generous invisible hit sphere for effortless tapping and grabbing.
    const hitRadius =
      node.kind === "cross" || node.kind === "crucifix"
        ? 0.56
        : node.kind === "medal"
          ? 0.3
          : Math.max(0.175, node.radius * 1.55);
    const hitGeo = new THREE.SphereGeometry(hitRadius, 12, 8);
    disposables.push(hitGeo);
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData.nodeIndex = node.index;
    nodeGroup.add(hitMesh);
    hitMeshes.push(hitMesh);

    group.add(nodeGroup);
    nodes.push({ node, group: nodeGroup, beadMesh, collars, hitMesh });
  }

  // Instanced elongated oval metallic links for the dynamic chain.
  const linkGeo = new THREE.TorusGeometry(0.017, 0.0056, 8, 16);
  linkGeo.scale(0.68, 1.48, 0.68);
  disposables.push(linkGeo);
  const chainLinks = new THREE.InstancedMesh(linkGeo, metalMat, MAX_CHAIN_LINKS);
  chainLinks.frustumCulled = false;
  chainLinks.count = 0;
  group.add(chainLinks);

  // Slender connecting pin for tight gaps between adjacent small Hail Mary beads.
  const pinGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 1, 8);
  disposables.push(pinGeo);
  const chainPins = new THREE.InstancedMesh(pinGeo, metalMat, MAX_CHAIN_PINS);
  chainPins.frustumCulled = false;
  chainPins.count = 0;
  group.add(chainPins);

  const restPos = layout.nodes.map((n) => new THREE.Vector3(n.x, n.y, n.z));
  const pos = restPos.map((v) => v.clone());
  const vel = restPos.map(() => new THREE.Vector3());
  const restEdgeLengths = layout.edges.map(([a, b]) => restPos[a]!.distanceTo(restPos[b]!));

  const neighbors: number[][] = Array.from({ length: layout.nodes.length }, () => []);
  for (const [a, b] of layout.edges) {
    neighbors[a]!.push(b);
    neighbors[b]!.push(a);
  }

  return {
    model,
    layout,
    group,
    nodes,
    hitMeshes,
    chainLinks,
    chainPins,
    disposables,
    restPos,
    pos,
    vel,
    restEdgeLengths,
    neighbors,
  };
}

function disposeModelObjects(obj: ModelObjects, parent: THREE.Object3D): void {
  parent.remove(obj.group);
  for (const d of obj.disposables) d.dispose();
}

function haloRadiusFor(node: RosaryNode): number {
  switch (node.kind) {
    case "cross":
    case "crucifix":
      return 0.64;
    case "medal":
      return 0.31;
    case "cruciform":
      return 0.3;
    case "invitatory":
      return 0.255;
    case "large":
      return 0.205;
    case "week":
      return 0.215;
    case "small":
      return 0.158;
  }
}

export default function RosaryCanvas({
  kind,
  steps,
  stepIndex,
  color,
  finish,
  metal,
  onSelectStep,
  onFallback,
}: RosaryCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeNode = stepToNodeIndex(kind, steps, stepIndex);
  const passedSet = passedNodeIndices(kind, steps, stepIndex);
  const model = rosaryModelFor(kind);

  // Live refs read by the persistent Three.js animation loop without tearing down WebGL.
  const stateRef = useRef({
    kind,
    steps,
    stepIndex,
    model,
    activeNode,
    passedSet,
    color,
    finish,
    metal,
    onSelectStep,
    onFallback,
    materialDirty: true,
    stepNudgePending: false,
    prevActiveNode: activeNode,
  });

  useEffect(() => {
    const s = stateRef.current;
    const nodeChanged = s.prevActiveNode !== activeNode && s.model === model;
    const appearanceChanged = s.color !== color || s.finish !== finish || s.metal !== metal;
    s.kind = kind;
    s.steps = steps;
    s.stepIndex = stepIndex;
    s.model = model;
    s.activeNode = activeNode;
    s.passedSet = passedSet;
    s.color = color;
    s.finish = finish;
    s.metal = metal;
    s.onSelectStep = onSelectStep;
    s.onFallback = onFallback;
    if (appearanceChanged) s.materialDirty = true;
    if (nodeChanged) s.stepNudgePending = true;
    s.prevActiveNode = activeNode;
  }, [kind, steps, stepIndex, model, activeNode, passedSet, color, finish, metal, onSelectStep, onFallback]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      stateRef.current.onFallback?.();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.touchAction = "none";
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stateRef.current.onFallback?.();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    const scene = new THREE.Scene();
    const envTarget = createStudioEnvironment(renderer);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 0, 14);

    // Three-point studio lighting balanced for both parchment and dark themes.
    const hemiLight = new THREE.HemisphereLight(0xfdf5e6, 0x7a7064, 0.55);
    const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.55);
    keyLight.position.set(4.5, 6.5, 8.5);
    const fillLight = new THREE.DirectionalLight(0xd8e6f8, 0.68);
    fillLight.position.set(-5.8, 1.5, 5.2);
    const rimLight = new THREE.DirectionalLight(0xffe7c2, 1.05);
    rimLight.position.set(0.5, 4.2, -6.5);
    scene.add(hemiLight, keyLight, fillLight, rimLight);

    const rosaryRoot = new THREE.Group();
    scene.add(rosaryRoot);

    const textureCache = new RosaryTextureCache();
    const glowTex = createGlowTexture();

    const upcomingMat = new THREE.MeshPhysicalMaterial();
    const passedMat = new THREE.MeshPhysicalMaterial();
    const activeMat = new THREE.MeshPhysicalMaterial();
    const metalMat = new THREE.MeshStandardMaterial();
    const accentMat = new THREE.MeshStandardMaterial();
    const passedCollarMat = new THREE.MeshStandardMaterial();

    // Glowing rubric halo ring + soft radial glow sprite + warm local light.
    const haloGroup = new THREE.Group();
    const beadHaloGeo = new THREE.TorusGeometry(1, 0.078, 16, 48);
    const crossHaloGeo = new THREE.TorusGeometry(1, 0.032, 16, 64);
    const haloRingMat = new THREE.MeshBasicMaterial({
      color: 0x8f2d3a,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const haloRing = new THREE.Mesh(beadHaloGeo, haloRingMat);
    haloGroup.add(haloRing);

    const haloSpriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x8f2d3a,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const haloSprite = new THREE.Sprite(haloSpriteMat);
    haloSprite.position.z = -0.06;
    haloGroup.add(haloSprite);

    const activeLight = new THREE.PointLight(0xffe6cc, 1.25, 2.8, 2);
    activeLight.position.set(0, 0, 0.7);
    haloGroup.add(activeLight);
    rosaryRoot.add(haloGroup);

    let theme = readThemePalette();

    const syncMaterials = () => {
      const { color: c, finish: f, metal: m } = stateRef.current;
      const bundle = textureCache.get(c, f);
      applyFinishToMaterial(upcomingMat, bundle, f, "upcoming", theme.rubric);
      applyFinishToMaterial(passedMat, bundle, f, "passed", theme.rubric);
      applyFinishToMaterial(activeMat, bundle, f, "active", theme.rubric);

      const mSpec = ROSARY_METALS[m];
      metalMat.color.set(mSpec.base);
      metalMat.metalness = mSpec.metalness;
      metalMat.roughness = mSpec.roughness;
      metalMat.envMapIntensity = theme.isDark ? 1.38 : 1.15;
      metalMat.needsUpdate = true;

      accentMat.color.set(mSpec.accent);
      accentMat.metalness = Math.min(0.96, mSpec.metalness + 0.03);
      accentMat.roughness = Math.max(0.14, mSpec.roughness - 0.06);
      accentMat.envMapIntensity = theme.isDark ? 1.5 : 1.25;
      accentMat.needsUpdate = true;

      passedCollarMat.color.set(mSpec.base).lerp(theme.rubric, 0.28);
      passedCollarMat.metalness = mSpec.metalness * 0.9;
      passedCollarMat.roughness = mSpec.roughness + 0.05;
      passedCollarMat.envMapIntensity = theme.isDark ? 1.25 : 1.05;
      passedCollarMat.needsUpdate = true;

      haloRingMat.color.copy(theme.rubric);
      haloSpriteMat.color.copy(theme.rubric);
      haloSpriteMat.opacity = theme.isDark ? 0.56 : 0.42;
      activeLight.color.set(theme.isDark ? 0xffd2cc : 0xffe4d0);
      activeLight.intensity = theme.isDark ? 1.55 : 1.15;
      rimLight.intensity = theme.isDark ? 1.45 : 1.0;

      stateRef.current.materialDirty = false;
    };

    syncMaterials();

    let currentModel = buildModelObjects(stateRef.current.model, upcomingMat, metalMat, accentMat);
    rosaryRoot.add(currentModel.group);

    // Initialize halo directly at the starting active node.
    const initialNode =
      currentModel.layout.nodes[stateRef.current.activeNode] ?? currentModel.layout.nodes[0]!;
    const haloPos = new THREE.Vector3(initialNode.x, initialNode.y, initialNode.z);
    let haloRadius = haloRadiusFor(initialNode);
    haloGroup.position.copy(haloPos);
    haloRing.geometry =
      initialNode.kind === "cross" || initialNode.kind === "crucifix" ? crossHaloGeo : beadHaloGeo;
    haloRing.scale.setScalar(haloRadius);
    haloSprite.scale.setScalar(haloRadius * 3.1);

    let viewWidth = Math.max(1, container.clientWidth);
    let viewHeight = Math.max(1, container.clientHeight);

    const fitCamera = () => {
      const bounds = currentModel.layout.bounds;
      const aspect = viewWidth / Math.max(1, viewHeight);
      camera.aspect = aspect;
      const vFovRad = (camera.fov * Math.PI) / 180;
      const halfTanV = Math.tan(vFovRad / 2);
      const halfTanH = halfTanV * aspect;
      const margin = 1.09;
      const distY = (bounds.height * margin) / (2 * halfTanV);
      const distX = (bounds.width * margin) / (2 * halfTanH);
      camera.position.set(0, 0, Math.max(distY, distX) + 0.4);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(viewWidth, viewHeight, false);
    };
    fitCamera();

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      viewWidth = Math.max(1, Math.round(entry.contentRect.width));
      viewHeight = Math.max(1, Math.round(entry.contentRect.height));
      fitCamera();
    });
    resizeObserver.observe(container);

    // Watch appearance / reduced-motion preference live.
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedQuery.matches;
    const onReducedChange = () => {
      reducedMotion = reducedQuery.matches;
    };
    reducedQuery.addEventListener("change", onReducedChange);

    const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const onThemeChange = () => {
      theme = readThemePalette();
      stateRef.current.materialDirty = true;
    };
    darkQuery.addEventListener("change", onThemeChange);
    const themeObserver = new MutationObserver(onThemeChange);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    // Pointer interaction state.
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const dragHit = new THREE.Vector3();
    const dragLocalTarget = new THREE.Vector3();
    const prevDragLocal = new THREE.Vector3();
    const releaseVel = new THREE.Vector3();

    let activePointerId: number | null = null;
    let grabbedNode = -1;
    let draggingBg = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let maxPointerMove = 0;
    let lastBgX = 0;
    let lastBgY = 0;

    let targetRotX = 0;
    let targetRotY = 0;
    let rotX = 0;
    let rotY = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    };

    const hitTestBead = (clientX: number, clientY: number): number => {
      updateNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(currentModel.hitMeshes, false);
      if (hits.length === 0) return -1;
      const idx = hits[0]!.object.userData.nodeIndex;
      return typeof idx === "number" ? idx : -1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      maxPointerMove = 0;

      const hit = hitTestBead(e.clientX, e.clientY);
      if (hit >= 0) {
        grabbedNode = hit;
        draggingBg = false;
        const worldPos = currentModel.pos[hit]!.clone().applyMatrix4(rosaryRoot.matrixWorld);
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);
        dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), worldPos);
        prevDragLocal.copy(currentModel.pos[hit]!);
        releaseVel.set(0, 0, 0);
        canvas.style.cursor = "grabbing";
      } else {
        grabbedNode = -1;
        draggingBg = true;
        lastBgX = e.clientX;
        lastBgY = e.clientY;
        canvas.style.cursor = "grabbing";
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) {
        const hover = hitTestBead(e.clientX, e.clientY);
        canvas.style.cursor = hover >= 0 ? "grab" : "default";
        return;
      }

      const travel = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (travel > maxPointerMove) maxPointerMove = travel;

      if (grabbedNode >= 0) {
        updateNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
          dragLocalTarget.copy(dragHit);
          rosaryRoot.worldToLocal(dragLocalTarget);

          // Keep drag within a graceful physical leash from rest position.
          const rest = currentModel.restPos[grabbedNode]!;
          const delta = dragLocalTarget.clone().sub(rest);
          const maxPull = 1.65;
          if (delta.length() > maxPull) {
            delta.setLength(maxPull);
            dragLocalTarget.copy(rest).add(delta);
          }

          releaseVel.copy(dragLocalTarget).sub(prevDragLocal).multiplyScalar(14);
          prevDragLocal.copy(dragLocalTarget);

          if (!reducedMotion) {
            currentModel.pos[grabbedNode]!.copy(dragLocalTarget);
            currentModel.vel[grabbedNode]!.set(0, 0, 0);
          }
        }
      } else if (draggingBg && !reducedMotion) {
        const dx = e.clientX - lastBgX;
        const dy = e.clientY - lastBgY;
        lastBgX = e.clientX;
        lastBgY = e.clientY;
        const maxYaw = (30 * Math.PI) / 180;
        const maxPitch = (24 * Math.PI) / 180;
        targetRotY = Math.max(-maxYaw, Math.min(maxYaw, targetRotY + dx * 0.0055));
        targetRotX = Math.max(-maxPitch, Math.min(maxPitch, targetRotX + dy * 0.0055));
      }
    };

    const finishPointer = (e: PointerEvent, cancelled: boolean) => {
      if (activePointerId !== e.pointerId) return;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }

      if (grabbedNode >= 0) {
        const nodeIdx = grabbedNode;
        if (!cancelled && maxPointerMove < 6) {
          // Click/tap selects this bead's prayer and gives a subtle tactile pluck.
          const { kind: k, steps: st, onSelectStep: select } = stateRef.current;
          const targetStep = nodeToStepIndex(k, st, nodeIdx);
          select(targetStep);
          if (!reducedMotion) {
            currentModel.vel[nodeIdx]!.z += 2.3;
            currentModel.vel[nodeIdx]!.y -= 0.7;
          }
        } else if (!reducedMotion) {
          currentModel.vel[nodeIdx]!.copy(releaseVel).clampLength(0, 6.5);
        }
      }

      if (draggingBg) {
        targetRotX = 0;
        targetRotY = 0;
      }

      activePointerId = null;
      grabbedNode = -1;
      draggingBg = false;
      canvas.style.cursor = "default";
    };

    const onPointerUp = (e: PointerEvent) => finishPointer(e, false);
    const onPointerCancel = (e: PointerEvent) => finishPointer(e, true);

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);

    // Scratch math objects reused each frame to avoid GC churn.
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const tmpMid = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpRoll = new THREE.Quaternion();
    const tmpFinalQuat = new THREE.Quaternion();
    const tmpScale = new THREE.Vector3();
    const tmpMat = new THREE.Matrix4();
    const tmpTarget = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();

    const attachmentPoint = (
      mObj: ModelObjects,
      nodeIdx: number,
      otherIdx: number,
      out: THREE.Vector3,
    ): THREE.Vector3 => {
      const vis = mObj.nodes[nodeIdx]!;
      const node = vis.node;
      const p = mObj.pos[nodeIdx]!;
      const q = mObj.pos[otherIdx]!;

      if (node.kind === "cross" || node.kind === "crucifix") {
        const bailY = node.kind === "crucifix" ? 0.56 : 0.54;
        out.set(0, bailY, 0).applyQuaternion(vis.group.quaternion).add(p);
        return out;
      }
      if (node.kind === "medal") {
        if (otherIdx === 5) {
          out.set(0, -0.228, 0).applyQuaternion(vis.group.quaternion).add(p);
        } else if (otherIdx === 7) {
          out.set(-0.105, 0.198, 0).applyQuaternion(vis.group.quaternion).add(p);
        } else {
          out.set(0.105, 0.198, 0).applyQuaternion(vis.group.quaternion).add(p);
        }
        return out;
      }
      out.copy(q).sub(p);
      if (out.lengthSq() > 1e-8) {
        out.normalize().multiplyScalar(node.radius * 0.96).add(p);
      } else {
        out.copy(p);
      }
      return out;
    };

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.033);

      const s = stateRef.current;

      if (s.materialDirty) {
        syncMaterials();
      }

      if (currentModel.model !== s.model) {
        disposeModelObjects(currentModel, rosaryRoot);
        currentModel = buildModelObjects(s.model, upcomingMat, metalMat, accentMat);
        rosaryRoot.add(currentModel.group);
        grabbedNode = -1;
        fitCamera();
        const n = currentModel.layout.nodes[s.activeNode] ?? currentModel.layout.nodes[0]!;
        haloPos.set(n.x, n.y, n.z);
        haloRadius = haloRadiusFor(n);
      }

      // Gentle tactile nudge when stepping forward/backward to a new bead.
      if (s.stepNudgePending) {
        s.stepNudgePending = false;
        if (!reducedMotion && currentModel.vel[s.activeNode]) {
          currentModel.vel[s.activeNode]!.z += 1.65;
          currentModel.vel[s.activeNode]!.y += 0.35;
        }
      }

      // 1. Spring-chain physics update (2 substeps for smooth stability).
      const count = currentModel.nodes.length;
      if (reducedMotion) {
        for (let i = 0; i < count; i++) {
          const rest = currentModel.restPos[i]!;
          const liftZ = i === s.activeNode ? 0.24 : 0;
          currentModel.pos[i]!.set(rest.x, rest.y, rest.z + liftZ);
          currentModel.vel[i]!.set(0, 0, 0);
        }
        rotX = 0;
        rotY = 0;
      } else {
        const substeps = 2;
        const h = dt / substeps;
        const kHome = 18;
        const kChain = 78;
        const damp = Math.exp(-5.8 * h);

        for (let step = 0; step < substeps; step++) {
          // Restoring spring toward resting layout (active bead gently lifts forward).
          for (let i = 0; i < count; i++) {
            if (i === grabbedNode) continue;
            const rest = currentModel.restPos[i]!;
            const liftZ = i === s.activeNode ? 0.26 : 0;
            tmpTarget.set(rest.x, rest.y, rest.z + liftZ);
            const p = currentModel.pos[i]!;
            const v = currentModel.vel[i]!;
            v.x += (tmpTarget.x - p.x) * kHome * h;
            v.y += (tmpTarget.y - p.y) * kHome * h;
            v.z += (tmpTarget.z - p.z) * kHome * h;
          }

          // Neighbor chain coupling along every physical edge.
          for (let e = 0; e < currentModel.layout.edges.length; e++) {
            const [a, b] = currentModel.layout.edges[e]!;
            const pa = currentModel.pos[a]!;
            const pb = currentModel.pos[b]!;
            tmpDir.copy(pb).sub(pa);
            const dist = tmpDir.length();
            if (dist < 1e-5) continue;
            const restLen = currentModel.restEdgeLengths[e]!;
            const stretch = dist - restLen;
            const force = (stretch * kChain * h) / dist;
            if (a !== grabbedNode) {
              currentModel.vel[a]!.addScaledVector(tmpDir, force);
            }
            if (b !== grabbedNode) {
              currentModel.vel[b]!.addScaledVector(tmpDir, -force);
            }
          }

          // Integrate & damp.
          for (let i = 0; i < count; i++) {
            if (i === grabbedNode) continue;
            const v = currentModel.vel[i]!;
            v.multiplyScalar(damp);
            currentModel.pos[i]!.addScaledVector(v, h);
          }

          // Soft inextensibility guard so pulling a bead ripples its neighbors without snapping chain gaps.
          for (let e = 0; e < currentModel.layout.edges.length; e++) {
            const [a, b] = currentModel.layout.edges[e]!;
            const pa = currentModel.pos[a]!;
            const pb = currentModel.pos[b]!;
            tmpDir.copy(pb).sub(pa);
            const dist = tmpDir.length();
            const maxLen = currentModel.restEdgeLengths[e]! * 1.24;
            if (dist > maxLen && dist > 1e-5) {
              const corr = (dist - maxLen) / dist;
              if (a === grabbedNode) {
                pb.addScaledVector(tmpDir, -corr);
              } else if (b === grabbedNode) {
                pa.addScaledVector(tmpDir, corr);
              } else {
                pa.addScaledVector(tmpDir, corr * 0.5);
                pb.addScaledVector(tmpDir, -corr * 0.5);
              }
            }
          }
        }

        // Smooth 3D inspection tilt of the rosary group.
        const tiltAlpha = 1 - Math.exp(-8.5 * dt);
        rotX += (targetRotX - rotX) * tiltAlpha;
        rotY += (targetRotY - rotY) * tiltAlpha;
      }

      rosaryRoot.rotation.set(rotX, rotY, 0);

      // 2. Sync node meshes, bead materials, collars, and natural pendant orientation.
      const scaleAlpha = reducedMotion ? 1 : 1 - Math.exp(-11 * dt);
      for (let i = 0; i < count; i++) {
        const vis = currentModel.nodes[i]!;
        const isAct = i === s.activeNode;
        const isPassed = s.passedSet.has(i);

        vis.group.position.copy(currentModel.pos[i]!);

        // Gently scale active bead for unmistakable tactile presence.
        const targetScale =
          vis.node.kind === "cross" || vis.node.kind === "crucifix"
            ? isAct
              ? 1.06
              : 1.0
            : isAct
              ? 1.14
              : 1.0;
        const nextScale = vis.group.scale.x + (targetScale - vis.group.scale.x) * scaleAlpha;
        vis.group.scale.setScalar(nextScale);

        if (vis.beadMesh) {
          vis.beadMesh.material = isAct ? activeMat : isPassed ? passedMat : upcomingMat;
          const collarMat = isAct ? accentMat : isPassed ? passedCollarMat : metalMat;
          for (const collar of vis.collars) {
            collar.material = collarMat;
          }
        }

        // Orient bead collars along the chain tangent, or tilt cross/crucifix like a hanging pendant.
        const nbrs = currentModel.neighbors[i]!;
        if (vis.node.kind === "cross" || vis.node.kind === "crucifix") {
          const anchor = currentModel.pos[1]!;
          tmpDir.copy(anchor).sub(currentModel.pos[0]!);
          const swingZ = Math.atan2(-tmpDir.x, Math.max(0.2, tmpDir.y)) * 0.72;
          const swingX = Math.atan2(tmpDir.z, Math.max(0.2, tmpDir.y)) * 0.45;
          vis.group.rotation.set(swingX, 0, swingZ);
        } else if (vis.node.kind === "medal") {
          tmpMid.copy(currentModel.pos[7]!).add(currentModel.pos[60]!).multiplyScalar(0.5);
          tmpDir.copy(tmpMid).sub(currentModel.pos[5]!);
          const tiltZ = Math.max(-0.25, Math.min(0.25, -tmpDir.x * 0.2));
          vis.group.rotation.set(0, 0, tiltZ);
        } else if (nbrs.length >= 3) {
          // Anglican Cruciform 1 joins the vertical stem (nbrs[0]) to the loop (nbrs[1], nbrs[2]).
          tmpTan.copy(currentModel.pos[nbrs[2]!]!).sub(currentModel.pos[nbrs[1]!]!);
          if (tmpTan.lengthSq() > 1e-6) {
            tmpTan.normalize();
            vis.group.quaternion.setFromUnitVectors(UP, tmpTan);
          }
        } else if (nbrs.length === 2) {
          tmpTan.copy(currentModel.pos[nbrs[1]!]!).sub(currentModel.pos[nbrs[0]!]!);
          if (tmpTan.lengthSq() > 1e-6) {
            tmpTan.normalize();
            vis.group.quaternion.setFromUnitVectors(UP, tmpTan);
          }
        } else if (nbrs.length === 1) {
          tmpTan.copy(currentModel.pos[nbrs[0]!]!).sub(currentModel.pos[i]!);
          if (tmpTan.lengthSq() > 1e-6) {
            tmpTan.normalize();
            vis.group.quaternion.setFromUnitVectors(UP, tmpTan);
          }
        }
      }

      // 3. Rebuild dynamic 3D linked chain instances along every edge.
      let linkIdx = 0;
      let pinIdx = 0;
      const linkStep = 0.044;

      for (let e = 0; e < currentModel.layout.edges.length; e++) {
        const [a, b] = currentModel.layout.edges[e]!;
        attachmentPoint(currentModel, a, b, tmpA);
        attachmentPoint(currentModel, b, a, tmpB);

        tmpDir.copy(tmpB).sub(tmpA);
        const segLen = tmpDir.length();
        if (segLen < 0.008) continue;

        tmpDir.divideScalar(segLen);
        tmpQuat.setFromUnitVectors(UP, tmpDir);

        if (segLen < 0.072) {
          // Compact spacer pin between tight adjacent small beads.
          if (pinIdx < MAX_CHAIN_PINS) {
            tmpMid.copy(tmpA).add(tmpB).multiplyScalar(0.5);
            tmpScale.set(1, segLen + 0.015, 1);
            tmpMat.compose(tmpMid, tmpQuat, tmpScale);
            currentModel.chainPins.setMatrixAt(pinIdx++, tmpMat);
          }
        } else {
          // Interlocking oval metallic chain links alternating 90 deg twist.
          const countLinks = Math.max(1, Math.min(18, Math.round(segLen / linkStep)));
          for (let k = 0; k < countLinks && linkIdx < MAX_CHAIN_LINKS; k++) {
            const t = (k + 0.5) / countLinks;
            tmpMid.copy(tmpA).lerp(tmpB, t);
            tmpRoll.setFromAxisAngle(UP, (k % 2) * (Math.PI / 2));
            tmpFinalQuat.copy(tmpQuat).multiply(tmpRoll);
            tmpScale.set(1, 1, 1);
            tmpMat.compose(tmpMid, tmpFinalQuat, tmpScale);
            currentModel.chainLinks.setMatrixAt(linkIdx++, tmpMat);
          }
        }
      }

      currentModel.chainLinks.count = linkIdx;
      currentModel.chainLinks.instanceMatrix.needsUpdate = true;
      currentModel.chainPins.count = pinIdx;
      currentModel.chainPins.instanceMatrix.needsUpdate = true;

      // 4. Smoothly glide rubric halo onto the active node.
      const targetNodePos = currentModel.pos[s.activeNode] ?? currentModel.pos[0]!;
      const targetNodeDef = currentModel.layout.nodes[s.activeNode] ?? currentModel.layout.nodes[0]!;
      const haloAlpha = reducedMotion ? 1 : 1 - Math.exp(-12 * dt);
      haloPos.lerp(targetNodePos, haloAlpha);
      const targetHaloR = haloRadiusFor(targetNodeDef);
      haloRadius += (targetHaloR - haloRadius) * haloAlpha;

      haloGroup.position.copy(haloPos);
      haloGroup.position.z -= 0.04;
      const wantCrossHalo = targetNodeDef.kind === "cross" || targetNodeDef.kind === "crucifix";
      haloRing.geometry = wantCrossHalo ? crossHaloGeo : beadHaloGeo;
      haloRing.scale.setScalar(haloRadius);
      haloSprite.scale.setScalar(haloRadius * 3.15);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      reducedQuery.removeEventListener("change", onReducedChange);
      darkQuery.removeEventListener("change", onThemeChange);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);

      disposeModelObjects(currentModel, rosaryRoot);
      beadHaloGeo.dispose();
      crossHaloGeo.dispose();
      haloRingMat.dispose();
      haloSpriteMat.dispose();
      glowTex.dispose();
      upcomingMat.dispose();
      passedMat.dispose();
      activeMat.dispose();
      metalMat.dispose();
      accentMat.dispose();
      passedCollarMat.dispose();
      textureCache.dispose();
      envTarget.dispose();
      renderer.dispose();

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full select-none overflow-hidden"
      role="region"
      aria-label="Interactive rosary beads"
    />
  );
}
