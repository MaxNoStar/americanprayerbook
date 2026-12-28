import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { RosaryStep } from "@/data/rosary";
import {
  ROSARY_MAX_ZOOM,
  ROSARY_METALS,
  ROSARY_MIN_ZOOM,
  clampRosaryCameraTarget,
  passedNodeIndices,
  rosaryCloseupZoom,
  rosaryDesktopFraming,
  rosaryLayout,
  rosaryLoopBounds,
  rosaryModelFor,
  rosaryOverlayRect,
  rosaryZoomCameraTarget,
  sameStepTarget,
  selectNodeStep,
  stepTarget,
  type DesktopFramingMetrics,
  type RosaryCameraFraming,
  type RosaryLayout,
  type RosaryModel,
  type RosaryNode,
  type RosaryOverlayRect,
  type RosaryStepTarget,
  type RosaryZoomTargetFraming,
  type ScreenRect,
} from "@/lib/office/rosary-beads";
import { isDarkTheme } from "@/lib/office/themes";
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
import {
  getCachedCrucifixTemplate,
  instantiateCrucifix,
  loadCrucifixTemplate,
  preloadCrucifix,
  type CrucifixMaterials,
} from "./crucifix-loader";

if (typeof window !== "undefined") {
  preloadCrucifix();
}

export type LoopRect = RosaryOverlayRect;

export type RosaryZoomCommand = {
  id: number;
  kind: "toggle" | "in" | "out" | "reset";
};

export type RosaryCanvasProps = {
  kind: RosaryKind;
  steps: readonly RosaryStep[];
  stepIndex: number;
  color: RosaryColorId;
  finish: RosaryFinishId;
  metal: RosaryMetalId;
  zoomed?: boolean;
  zoomRequestId?: number;
  zoomCommand?: RosaryZoomCommand;
  desktopFraming?: DesktopFramingMetrics;
  onSelectStep: (stepIndex: number) => void;
  onAdvanceStep?: () => void;
  onLoopRect?: (rect: LoopRect) => void;
  onZoomChange?: (zoomed: boolean) => void;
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
  crucifixSlot: THREE.Group | null;
  crucifixLoaded: boolean;
  crucifixFallbackDisposables: { dispose: () => void }[];
  disposables: { dispose: () => void }[];
  restPos: THREE.Vector3[];
  pos: THREE.Vector3[];
  vel: THREE.Vector3[];
  restEdgeLengths: number[];
  neighbors: number[][];
};

const UP = new THREE.Vector3(0, 1, 0);
const RIPPLE_HIGHLIGHT = new THREE.Color(0xfff4e8);
const RIPPLE_DURATION = 0.38;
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
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = isDarkTheme(themeAttr, prefersDark);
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

type BeadCapTier = "simple" | "ornate" | "cruciform";

const BEAD_CAP_PROFILES: Record<BeadCapTier, readonly (readonly [number, number])[]> = {
  simple: [
    [0.495, 0.86],
    [0.555, 0.875],
    [0.475, 0.94],
    [0.32, 1.03],
    [0.22, 1.075],
    [0.14, 1.08],
  ],
  ornate: [
    [0.595, 0.79],
    [0.665, 0.81],
    [0.6, 0.88],
    [0.495, 0.96],
    [0.34, 1.015],
    [0.4, 1.06],
    [0.25, 1.115],
    [0.15, 1.12],
  ],
  cruciform: [
    [0.665, 0.73],
    [0.735, 0.755],
    [0.68, 0.825],
    [0.615, 0.895],
    [0.48, 0.975],
    [0.33, 1.025],
    [0.43, 1.075],
    [0.31, 1.12],
    [0.21, 1.14],
    [0.14, 1.145],
  ],
};

/**
 * Creates an outward-wound, flush-seated metallic bead-cap collar that hugs a spherical bead
 * pole along +Y. Profile points run strictly bottom-to-top (dy > 0) for outward LatheGeometry
 * normals, with the lowest skirt tucked ~0.01R inside the bead surface.
 */
function makeBeadCapGeometry(radius: number, tier: BeadCapTier): THREE.LatheGeometry {
  const pts = BEAD_CAP_PROFILES[tier].map(
    ([r, y]) => new THREE.Vector2(radius * r, radius * y),
  );
  return new THREE.LatheGeometry(pts, 24);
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

function buildFallbackCrucifix(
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
  crucifixMaterials: CrucifixMaterials,
): ModelObjects {
  const layout = rosaryLayout(model);
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const crucifixFallbackDisposables: { dispose: () => void }[] = [];
  const nodes: NodeVisual[] = [];
  const hitMeshes: THREE.Mesh[] = [];
  let crucifixSlot: THREE.Group | null = null;
  let crucifixLoaded = false;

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
  const getCollarGeo = (r: number, tier: BeadCapTier) => {
    const key = `${r.toFixed(4)}:${tier}`;
    let g = collarGeos.get(key);
    if (!g) {
      g = makeBeadCapGeometry(r, tier);
      collarGeos.set(key, g);
      disposables.push(g);
    }
    return g;
  };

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
      crucifixSlot = new THREE.Group();
      const cachedCrucifix = getCachedCrucifixTemplate();
      if (cachedCrucifix) {
        crucifixSlot.add(instantiateCrucifix(cachedCrucifix, crucifixMaterials));
        crucifixLoaded = true;
      } else {
        crucifixSlot.add(
          buildFallbackCrucifix(metalMat, accentMat, crucifixFallbackDisposables),
        );
      }
      nodeGroup.add(crucifixSlot);
    } else if (node.kind === "medal") {
      nodeGroup.add(buildCenterpieceMedal(metalMat, accentMat, disposables));
    } else {
      beadMesh = new THREE.Mesh(getSphereGeo(node.radius), beadMat);
      // Deterministic per-bead orientation keeping UV poles tucked inside the metallic caps.
      beadMesh.rotation.order = "YXZ";
      beadMesh.rotation.set(
        (seededRand(node.index * 13 + 1) - 0.5) * 0.5,
        seededRand(node.index * 29 + 5) * Math.PI * 2,
        (seededRand(node.index * 43 + 9) - 0.5) * 0.5,
      );
      nodeGroup.add(beadMesh);

      const tier: BeadCapTier =
        node.kind === "cruciform"
          ? "cruciform"
          : node.kind === "large" || node.kind === "invitatory"
            ? "ornate"
            : "simple";
      const capGeo = getCollarGeo(node.radius, tier);
      const topCap = new THREE.Mesh(capGeo, metalMat);
      const botCap = new THREE.Mesh(capGeo, metalMat);
      botCap.rotation.x = Math.PI;
      nodeGroup.add(topCap, botCap);
      collars.push(topCap, botCap);

      // Seated stem junction eyelet on Anglican Cruciform 1 (maps local +X to world -Y).
      if (node.kind === "cruciform" && node.index === 2) {
        const eyeletGeo = new THREE.TorusGeometry(0.024, 0.007, 8, 16);
        disposables.push(eyeletGeo);
        const eyelet = new THREE.Mesh(eyeletGeo, metalMat);
        eyelet.position.set(node.radius * 0.99, 0, 0);
        nodeGroup.add(eyelet);
        collars.push(eyelet);
      }
    }

    // Generous invisible hit sphere for effortless tapping and grabbing without overlapping neighbors.
    const hitRadius =
      node.kind === "cross" || node.kind === "crucifix"
        ? 0.56
        : node.kind === "medal"
          ? 0.3
          : node.kind === "small"
            ? 0.15
            : node.kind === "week"
              ? 0.185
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
    crucifixSlot,
    crucifixLoaded,
    crucifixFallbackDisposables,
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
  for (const d of obj.crucifixFallbackDisposables) d.dispose();
}

const CHAIN_HALO_RADIUS = 0.145;

function haloRadiusFor(node: RosaryNode): number {
  switch (node.kind) {
    case "cross":
    case "crucifix":
      return 0.64;
    case "medal":
      return 0.31;
    case "cruciform":
      return 0.262;
    case "invitatory":
      return 0.245;
    case "large":
      return 0.205;
    case "week":
      return 0.215;
    case "small":
      return 0.158;
  }
}

function sameDesktopFraming(
  a: DesktopFramingMetrics | undefined,
  b: DesktopFramingMetrics | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.overviewTop === b.overviewTop &&
    a.overviewBottom === b.overviewBottom &&
    a.overviewSideFolio === b.overviewSideFolio &&
    a.overviewRight === b.overviewRight &&
    a.zoomTop === b.zoomTop &&
    a.zoomBottom === b.zoomBottom
  );
}

export default function RosaryCanvas({
  kind,
  steps,
  stepIndex,
  color,
  finish,
  metal,
  zoomed = false,
  zoomRequestId = 0,
  zoomCommand,
  desktopFraming,
  onSelectStep,
  onAdvanceStep,
  onLoopRect,
  onZoomChange,
  onFallback,
}: RosaryCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeTarget = stepTarget(kind, steps, stepIndex);
  const activeNode = activeTarget.type === "node" ? activeTarget.node : -1;
  const passedSet = passedNodeIndices(kind, steps, stepIndex);
  const model = rosaryModelFor(kind);

  // Live refs read by the persistent Three.js animation loop without tearing down WebGL.
  const stateRef = useRef({
    kind,
    steps,
    stepIndex,
    model,
    activeTarget,
    activeNode,
    passedSet,
    color,
    finish,
    metal,
    zoomed,
    zoomRequestId,
    zoomCommand,
    desktopFraming,
    onSelectStep,
    onAdvanceStep,
    onLoopRect,
    onZoomChange,
    onFallback,
    materialDirty: true,
    framingDirty: false,
    stepNudgePending: false,
    stepNudgeStrength: 1,
    recenterPending: false,
    ripplePendingTarget: null as RosaryStepTarget | null,
    lastTappedTargetStep: -1,
    lastPluckedNode: -1,
    prevKind: kind,
    prevSteps: steps,
    prevStepIndex: stepIndex,
    prevActiveTarget: activeTarget,
  });

  useEffect(() => {
    const s = stateRef.current;
    const sameRosary = s.prevKind === kind && s.prevSteps === steps && s.model === model;
    const stepChanged = sameRosary && s.prevStepIndex !== stepIndex;
    const targetChanged = sameRosary && !sameStepTarget(s.prevActiveTarget, activeTarget);
    const appearanceChanged = s.color !== color || s.finish !== finish || s.metal !== metal;
    const framingChanged = !sameDesktopFraming(s.desktopFraming, desktopFraming);
    s.kind = kind;
    s.steps = steps;
    s.stepIndex = stepIndex;
    s.model = model;
    s.activeTarget = activeTarget;
    s.activeNode = activeNode;
    s.passedSet = passedSet;
    s.color = color;
    s.finish = finish;
    s.metal = metal;
    s.zoomed = zoomed;
    s.zoomRequestId = zoomRequestId;
    s.zoomCommand = zoomCommand;
    s.desktopFraming = desktopFraming;
    s.onSelectStep = onSelectStep;
    s.onAdvanceStep = onAdvanceStep;
    s.onLoopRect = onLoopRect;
    s.onZoomChange = onZoomChange;
    s.onFallback = onFallback;
    if (appearanceChanged) s.materialDirty = true;
    if (framingChanged) s.framingDirty = true;
    if (stepChanged) {
      s.recenterPending = true;
      const fromTap = s.lastTappedTargetStep === stepIndex;
      const alreadyPlucked = fromTap && (s.lastPluckedNode === activeNode || s.lastPluckedNode === -2);
      s.lastTappedTargetStep = -1;
      s.lastPluckedNode = -1;
      if (!fromTap) {
        s.ripplePendingTarget = activeTarget;
      }
      if (!alreadyPlucked) {
        s.stepNudgePending = true;
        s.stepNudgeStrength = targetChanged ? 1 : 0.7;
      }
    } else if (!sameRosary) {
      s.recenterPending = true;
      s.lastTappedTargetStep = -1;
      s.lastPluckedNode = -1;
    }
    s.prevKind = kind;
    s.prevSteps = steps;
    s.prevStepIndex = stepIndex;
    s.prevActiveTarget = activeTarget;
  }, [
    kind,
    steps,
    stepIndex,
    model,
    activeTarget,
    activeNode,
    passedSet,
    color,
    finish,
    metal,
    zoomed,
    zoomRequestId,
    zoomCommand,
    desktopFraming,
    onSelectStep,
    onAdvanceStep,
    onLoopRect,
    onZoomChange,
    onFallback,
  ]);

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

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 160);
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
    const crucifixMetalMat = new THREE.MeshStandardMaterial({ vertexColors: true });
    const crucifixRecessMat = new THREE.MeshStandardMaterial({ vertexColors: true });
    const crucifixCorpusMat = new THREE.MeshStandardMaterial({ vertexColors: true });
    const crucifixMaterials: CrucifixMaterials = {
      metal: crucifixMetalMat,
      recess: crucifixRecessMat,
      corpus: crucifixCorpusMat,
    };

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

    // Expanding 3D pulse ripple ring for silent tactile step confirmation.
    const beadRippleGeo = new THREE.RingGeometry(0.9, 1.0, 48);
    const crossRippleGeo = new THREE.RingGeometry(0.945, 1.0, 64);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0x8f2d3a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const rippleRing = new THREE.Mesh(beadRippleGeo, rippleMat);
    rippleRing.visible = false;
    rippleRing.renderOrder = 2;
    rosaryRoot.add(rippleRing);

    // Invisible tap target centered on the active (or immediately upcoming) chain space.
    const chainHitGeo = new THREE.SphereGeometry(0.18, 12, 8);
    const chainHitMat = new THREE.MeshBasicMaterial({ visible: false });
    const chainHitMesh = new THREE.Mesh(chainHitGeo, chainHitMat);
    chainHitMesh.userData.isChainSpace = true;
    rosaryRoot.add(chainHitMesh);
    let chainHitActive = false;
    const chainHitPos = new THREE.Vector3();

    let theme = readThemePalette();
    let baseActiveLightIntensity = theme.isDark ? 1.55 : 1.15;
    let baseActiveEmissive = 0.13;

    const syncMaterials = () => {
      const { color: c, finish: f, metal: m } = stateRef.current;
      const bundle = textureCache.get(c, f);
      applyFinishToMaterial(upcomingMat, bundle, f, "upcoming", theme.rubric);
      applyFinishToMaterial(passedMat, bundle, f, "passed", theme.rubric);
      applyFinishToMaterial(activeMat, bundle, f, "active", theme.rubric);
      baseActiveEmissive = activeMat.emissiveIntensity;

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

      crucifixMetalMat.color.set(mSpec.base);
      crucifixMetalMat.metalness = mSpec.metalness;
      crucifixMetalMat.roughness = mSpec.roughness;
      crucifixMetalMat.envMapIntensity = theme.isDark ? 1.42 : 1.18;
      crucifixMetalMat.needsUpdate = true;

      crucifixRecessMat.color
        .set(mSpec.dark)
        .lerp(new THREE.Color(mSpec.base), 0.28);
      crucifixRecessMat.metalness = Math.max(0.72, mSpec.metalness - 0.1);
      crucifixRecessMat.roughness = Math.min(0.46, mSpec.roughness + 0.16);
      crucifixRecessMat.envMapIntensity = theme.isDark ? 1.15 : 0.98;
      crucifixRecessMat.needsUpdate = true;

      crucifixCorpusMat.color
        .set(mSpec.accent)
        .lerp(new THREE.Color(0xffffff), 0.14);
      crucifixCorpusMat.metalness = Math.min(0.96, mSpec.metalness + 0.03);
      crucifixCorpusMat.roughness = Math.max(0.14, mSpec.roughness - 0.06);
      crucifixCorpusMat.envMapIntensity = theme.isDark ? 1.58 : 1.32;
      crucifixCorpusMat.needsUpdate = true;

      haloRingMat.color.copy(theme.rubric);
      haloSpriteMat.color.copy(theme.rubric);
      haloSpriteMat.opacity = theme.isDark ? 0.56 : 0.42;
      rippleMat.color.copy(theme.rubric).lerp(RIPPLE_HIGHLIGHT, theme.isDark ? 0.34 : 0.24);
      activeLight.color.set(theme.isDark ? 0xffd2cc : 0xffe4d0);
      baseActiveLightIntensity = theme.isDark ? 1.55 : 1.15;
      activeLight.intensity = baseActiveLightIntensity;
      rimLight.intensity = theme.isDark ? 1.45 : 1.0;

      stateRef.current.materialDirty = false;
    };

    syncMaterials();

    let disposed = false;
    let modelGeneration = 0;

    const attachCrucifixAsync = (mObj: ModelObjects, generation: number) => {
      if (!mObj.crucifixSlot || mObj.crucifixLoaded) return;
      loadCrucifixTemplate()
        .then((template) => {
          if (disposed || generation !== modelGeneration || currentModel !== mObj) return;
          if (!mObj.crucifixSlot) return;
          mObj.crucifixSlot.clear();
          for (const d of mObj.crucifixFallbackDisposables) d.dispose();
          mObj.crucifixFallbackDisposables.length = 0;
          mObj.crucifixSlot.add(instantiateCrucifix(template, crucifixMaterials));
          mObj.crucifixLoaded = true;
        })
        .catch(() => {
          // Keep the procedural fallback if the bundled GLB fails to load.
        });
    };

    let currentModel = buildModelObjects(
      stateRef.current.model,
      upcomingMat,
      metalMat,
      accentMat,
      crucifixMaterials,
    );
    rosaryRoot.add(currentModel.group);
    attachCrucifixAsync(currentModel, ++modelGeneration);

    // Initialize halo directly at the starting active target.
    const initialTarget = stateRef.current.activeTarget;
    const initialNode =
      initialTarget.type === "node"
        ? (currentModel.layout.nodes[initialTarget.node] ?? currentModel.layout.nodes[0]!)
        : null;
    const haloPos = new THREE.Vector3();
    if (initialTarget.type === "node" && initialNode) {
      haloPos.set(initialNode.x, initialNode.y, initialNode.z);
    } else if (initialTarget.type === "chain") {
      const a = currentModel.layout.nodes[initialTarget.from] ?? currentModel.layout.nodes[0]!;
      const b = currentModel.layout.nodes[initialTarget.to] ?? a;
      haloPos.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5);
    }
    let haloRadius = initialNode ? haloRadiusFor(initialNode) : CHAIN_HALO_RADIUS;
    haloGroup.position.copy(haloPos);
    haloRing.geometry =
      initialNode && (initialNode.kind === "cross" || initialNode.kind === "crucifix")
        ? crossHaloGeo
        : beadHaloGeo;
    haloRing.scale.setScalar(haloRadius);
    haloSprite.scale.setScalar(haloRadius * 3.1);

    let viewWidth = Math.max(1, container.clientWidth);
    let viewHeight = Math.max(1, container.clientHeight);
    let baseCamZ = 14;
    let targetBaseCamZ = 14;
    let overviewLoopRect: ScreenRect = { left: 0, top: 0, width: 0, height: 0 };
    let lastLoopRect: LoopRect | null = null;
    const projTmp = new THREE.Vector3();

    const mobileQuery = window.matchMedia("(max-width: 767px)");
    let isMobileViewport = mobileQuery.matches;

    let zoom = ROSARY_MIN_ZOOM;
    let targetZoom = ROSARY_MIN_ZOOM;
    let camX = 0;
    let camY = 0;
    let panOffsetX = 0;
    let panOffsetY = 0;
    let reportedZoomed = false;
    let lastHandledZoomReq = 0;
    let lastHandledZoomCmdId = 0;
    let hasInitializedDesktopCam = false;

    const visibleHeightAt = (zFactor: number): number => {
      const zDist = baseCamZ / Math.max(ROSARY_MIN_ZOOM, zFactor);
      return 2 * zDist * Math.tan((camera.fov * Math.PI) / 360);
    };

    const nextTargetForActive = (): RosaryStepTarget => {
      const s = stateRef.current;
      const nextStep = Math.min(s.steps.length - 1, s.stepIndex + 1);
      return stepTarget(s.kind, s.steps, nextStep);
    };

    const computeDesktopFraming = (): RosaryCameraFraming | null => {
      const metrics = stateRef.current.desktopFraming;
      if (isMobileViewport || !metrics) return null;
      return rosaryDesktopFraming(viewWidth, viewHeight, metrics, currentModel.model);
    };

    const computeBaseCamZ = (df: RosaryCameraFraming | null): number => {
      const bounds = currentModel.layout.bounds;
      const aspect = viewWidth / Math.max(1, viewHeight);
      const vFovRad = (camera.fov * Math.PI) / 180;
      const halfTanV = Math.tan(vFovRad / 2);
      const halfTanH = halfTanV * aspect;
      if (!isMobileViewport && df) {
        const margin = 1.09;
        const heightRatio = Math.max(0.25, df.fitHeight / Math.max(1, viewHeight));
        const widthRatio = Math.max(0.25, df.fitWidth / Math.max(1, viewWidth));
        const distY = (bounds.height * margin) / (2 * halfTanV * heightRatio);
        const distX = (bounds.width * margin) / (2 * halfTanH * widthRatio);
        return Math.max(distY, distX) + 0.4;
      }
      const margin = aspect < 0.85 ? 1.04 : 1.09;
      const distY = (bounds.height * margin) / (2 * halfTanV);
      const distX = (bounds.width * margin) / (2 * halfTanH);
      return Math.max(distY, distX) + 0.4;
    };

    const computeZoomFramingArgs = (
      df: RosaryCameraFraming | null,
      visW: number,
      visH: number,
    ): {
      framing: RosaryZoomTargetFraming;
      extraPad: { x: number; y: number };
    } | null => {
      if (isMobileViewport || !df) return null;
      return {
        framing: {
          visibleWidthAtZoom: visW,
          overviewNdcX: df.overviewNdcX,
          overviewNdcY: df.overviewNdcY,
          zoomNdcX: df.zoomNdcX,
          zoomNdcY: df.zoomNdcY,
        },
        extraPad: {
          x: Math.max(Math.abs(df.overviewNdcX), Math.abs(df.zoomNdcX)) * visW * 0.5,
          y: Math.max(Math.abs(df.overviewNdcY), Math.abs(df.zoomNdcY)) * visH * 0.5,
        },
      };
    };

    const syncReportedZoom = (force = false) => {
      const nextZoomed = force
        ? targetZoom > 1.08
        : reportedZoomed
          ? targetZoom > 1.06
          : targetZoom > 1.1;
      if (force || nextZoomed !== reportedZoomed) {
        reportedZoomed = nextZoomed;
        stateRef.current.onZoomChange?.(reportedZoomed);
      }
    };

    const applyCameraPose = () => {
      const zDist = baseCamZ / Math.max(ROSARY_MIN_ZOOM, zoom);
      camera.position.set(camX, camY, zDist);
      camera.lookAt(camX, camY, 0);
      camera.updateMatrixWorld(true);
    };

    const emitLoopRect = () => {
      if (!isMobileViewport) return;
      const cb = stateRef.current.onLoopRect;
      if (!cb || viewWidth <= 1 || viewHeight <= 1) return;
      const next = rosaryOverlayRect(overviewLoopRect, viewWidth, viewHeight, zoom);
      if (
        !lastLoopRect ||
        lastLoopRect.left !== next.left ||
        lastLoopRect.top !== next.top ||
        lastLoopRect.width !== next.width ||
        lastLoopRect.height !== next.height ||
        Math.round(lastLoopRect.zoomProgress * 100) !== Math.round(next.zoomProgress * 100)
      ) {
        lastLoopRect = next;
        cb(next);
      }
    };

    const computeOverviewLoopRect = () => {
      const loop = rosaryLoopBounds(currentModel.model);
      const corners: [number, number][] = [
        [loop.cx - loop.halfW, loop.cy + loop.halfH],
        [loop.cx + loop.halfW, loop.cy + loop.halfH],
        [loop.cx - loop.halfW, loop.cy - loop.halfH],
        [loop.cx + loop.halfW, loop.cy - loop.halfH],
      ];
      let minPxX = Infinity;
      let maxPxX = -Infinity;
      let minPxY = Infinity;
      let maxPxY = -Infinity;
      for (const [wx, wy] of corners) {
        projTmp.set(wx, wy, 0).project(camera);
        const px = (projTmp.x + 1) * 0.5 * viewWidth;
        const py = (1 - projTmp.y) * 0.5 * viewHeight;
        if (px < minPxX) minPxX = px;
        if (px > maxPxX) maxPxX = px;
        if (py < minPxY) minPxY = py;
        if (py > maxPxY) maxPxY = py;
      }
      const left = Math.round(minPxX);
      const top = Math.round(minPxY);
      const right = Math.round(maxPxX);
      const bottom = Math.round(maxPxY);
      overviewLoopRect = {
        left,
        top,
        width: Math.max(0, right - left),
        height: Math.max(0, bottom - top),
      };
    };

    const fitCamera = () => {
      isMobileViewport = mobileQuery.matches;
      const aspect = viewWidth / Math.max(1, viewHeight);
      camera.aspect = aspect;
      const df = computeDesktopFraming();
      targetBaseCamZ = computeBaseCamZ(df);
      baseCamZ = targetBaseCamZ;
      stateRef.current.framingDirty = false;

      // Project the overview inner-loop bounds from the 1x canonical camera pose (used on mobile).
      camera.position.set(0, 0, baseCamZ);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      renderer.setSize(viewWidth, viewHeight, false);

      if (isMobileViewport) {
        computeOverviewLoopRect();
      }

      const visH = visibleHeightAt(zoom);
      const visW = visH * aspect;
      const desktopArgs = computeZoomFramingArgs(df, visW, visH);

      if (
        !hasInitializedDesktopCam &&
        !isMobileViewport &&
        desktopArgs &&
        viewWidth > 1 &&
        viewHeight > 1
      ) {
        hasInitializedDesktopCam = true;
        if (zoom <= 1.02) {
          const initTarget = rosaryZoomCameraTarget(
            currentModel.layout,
            stateRef.current.activeTarget,
            nextTargetForActive(),
            zoom,
            visH,
            desktopArgs.framing,
          );
          camX = initTarget.x;
          camY = initTarget.y;
        }
      }

      if (panOffsetX !== 0 || panOffsetY !== 0) {
        const effectiveZoom = Math.max(zoom, targetZoom);
        const auto = desktopArgs
          ? rosaryZoomCameraTarget(
              currentModel.layout,
              stateRef.current.activeTarget,
              nextTargetForActive(),
              effectiveZoom,
              visH,
              desktopArgs.framing,
            )
          : rosaryZoomCameraTarget(
              currentModel.layout,
              stateRef.current.activeTarget,
              nextTargetForActive(),
              effectiveZoom,
              visH,
            );
        const clamped = desktopArgs
          ? clampRosaryCameraTarget(
              currentModel.layout,
              auto.x + panOffsetX,
              auto.y + panOffsetY,
              desktopArgs.extraPad,
            )
          : clampRosaryCameraTarget(
              currentModel.layout,
              auto.x + panOffsetX,
              auto.y + panOffsetY,
            );
        panOffsetX = clamped.x - auto.x;
        panOffsetY = clamped.y - auto.y;
      }

      applyCameraPose();
      if (isMobileViewport) {
        emitLoopRect();
      }
    };
    fitCamera();

    const onMobileChange = () => {
      isMobileViewport = mobileQuery.matches;
      fitCamera();
    };
    mobileQuery.addEventListener("change", onMobileChange);

    let resizeDirty = false;
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(1, Math.round(entry.contentRect.width));
      const nextH = Math.max(1, Math.round(entry.contentRect.height));
      if (nextW === viewWidth && nextH === viewHeight) return;
      viewWidth = nextW;
      viewHeight = nextH;
      resizeDirty = true;
    });
    resizeObserver.observe(container);

    // Watch appearance / reduced-motion / coarse-pointer preferences live.
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedQuery.matches;
    const onReducedChange = () => {
      reducedMotion = reducedQuery.matches;
    };
    reducedQuery.addEventListener("change", onReducedChange);

    const coarseQuery = window.matchMedia("(pointer: coarse)");
    let coarsePointer = coarseQuery.matches;
    const onCoarseChange = () => {
      coarsePointer = coarseQuery.matches;
    };
    coarseQuery.addEventListener("change", onCoarseChange);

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

    // Ripple and glow-burst animation state.
    let rippleActive = false;
    let rippleElapsed = 0;
    let rippleTarget: RosaryStepTarget | null = null;
    let rippleBaseRadius = 0.2;
    let glowBurst = 0;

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
    const tmpBasisX = new THREE.Vector3();
    const tmpBasisZ = new THREE.Vector3();
    const chainTmpA = new THREE.Vector3();
    const chainTmpB = new THREE.Vector3();
    const liveTargetPos = new THREE.Vector3();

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
      if (node.kind === "cruciform" && node.index === 2 && otherIdx === 1) {
        out
          .set(node.radius * 0.99 * vis.group.scale.x, 0, 0)
          .applyQuaternion(vis.group.quaternion)
          .add(p);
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

    const resolveTargetPos = (
      mObj: ModelObjects,
      target: RosaryStepTarget,
      out: THREE.Vector3,
    ): THREE.Vector3 => {
      if (target.type === "node") {
        const p = mObj.pos[target.node] ?? mObj.pos[0]!;
        return out.copy(p);
      }
      attachmentPoint(mObj, target.from, target.to, chainTmpA);
      attachmentPoint(mObj, target.to, target.from, chainTmpB);
      return out.copy(chainTmpA).add(chainTmpB).multiplyScalar(0.5);
    };

    const triggerRipple = (target: RosaryStepTarget) => {
      if (reducedMotion) return;
      rippleActive = true;
      rippleElapsed = 0;
      rippleTarget = target;
      if (target.type === "node") {
        const nodeDef = currentModel.layout.nodes[target.node];
        if (!nodeDef) return;
        rippleBaseRadius = haloRadiusFor(nodeDef);
        const isCrossLike = nodeDef.kind === "cross" || nodeDef.kind === "crucifix";
        rippleRing.geometry = isCrossLike ? crossRippleGeo : beadRippleGeo;
      } else {
        rippleBaseRadius = CHAIN_HALO_RADIUS;
        rippleRing.geometry = beadRippleGeo;
      }
      glowBurst = 1;
      resolveTargetPos(currentModel, target, liveTargetPos);
      rippleRing.position.set(liveTargetPos.x, liveTargetPos.y, liveTargetPos.z - 0.03);
      rippleRing.scale.setScalar(rippleBaseRadius);
      rippleMat.opacity = 0.78;
      rippleRing.visible = true;
    };

    // Pointer interaction state.
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const dragHit = new THREE.Vector3();
    const dragLocalTarget = new THREE.Vector3();
    const dragOffset = new THREE.Vector3();
    const prevDragLocal = new THREE.Vector3();
    const releaseVel = new THREE.Vector3();
    const snapTmp = new THREE.Vector3();

    const activePointers = new Map<number, { x: number; y: number }>();
    let pinching = false;
    let pinchCooldown = false;
    let pinchStartDist = 1;
    let pinchStartZoom = ROSARY_MIN_ZOOM;
    let prevPinchMidX = 0;
    let prevPinchMidY = 0;

    let activePointerId: number | null = null;
    let activeTapLimit = 6;
    let grabbedNode = -1;
    let pressedNode = -1;
    let pressedChain = false;
    let draggingBg = false;
    let panningBg = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let maxPointerMove = 0;
    let lastBgX = 0;
    let lastBgY = 0;
    let lastTargetPointerDownAt = 0;

    let targetRotX = 0;
    let targetRotY = 0;
    let rotX = 0;
    let rotY = 0;

    const getTwoPointers = (): [{ x: number; y: number }, { x: number; y: number }] | null => {
      const iter = activePointers.values();
      const first = iter.next().value;
      const second = iter.next().value;
      if (!first || !second) return null;
      return [first, second];
    };

    const applyPanDelta = (dxPx: number, dyPx: number) => {
      const effectiveZoom = Math.max(zoom, targetZoom);
      const visH = visibleHeightAt(zoom);
      const visW = visH * (viewWidth / Math.max(1, viewHeight));
      const worldPerPx = visH / Math.max(1, viewHeight);
      const df = computeDesktopFraming();
      const desktopArgs = computeZoomFramingArgs(df, visW, visH);
      const auto = desktopArgs
        ? rosaryZoomCameraTarget(
            currentModel.layout,
            stateRef.current.activeTarget,
            nextTargetForActive(),
            effectiveZoom,
            visH,
            desktopArgs.framing,
          )
        : rosaryZoomCameraTarget(
            currentModel.layout,
            stateRef.current.activeTarget,
            nextTargetForActive(),
            effectiveZoom,
            visH,
          );
      const nextX = auto.x + panOffsetX - dxPx * worldPerPx;
      const nextY = auto.y + panOffsetY + dyPx * worldPerPx;
      const clamped = desktopArgs
        ? clampRosaryCameraTarget(currentModel.layout, nextX, nextY, desktopArgs.extraPad)
        : clampRosaryCameraTarget(currentModel.layout, nextX, nextY);
      panOffsetX = clamped.x - auto.x;
      panOffsetY = clamped.y - auto.y;
    };

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    };

    type HitTarget = { kind: "node"; index: number } | { kind: "chain" } | null;

    const hitTestTarget = (clientX: number, clientY: number, pointerType: string): HitTarget => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      pointerNdc.x = ((clientX - rect.left) / width) * 2 - 1;
      pointerNdc.y = -(((clientY - rect.top) / height) * 2 - 1);
      raycaster.setFromCamera(pointerNdc, camera);
      const targets = chainHitActive
        ? [...currentModel.hitMeshes, chainHitMesh]
        : currentModel.hitMeshes;
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hitObj = hits[0]!.object;
        if (hitObj.userData.isChainSpace) return { kind: "chain" };
        const idx = hitObj.userData.nodeIndex;
        if (typeof idx === "number") return { kind: "node", index: idx };
      }

      const isFineDesktopPointer = pointerType !== "touch" && !coarsePointer && width >= 560;
      if (isFineDesktopPointer && zoom >= 1.35) {
        return null;
      }

      const largeSnapRadius = isFineDesktopPointer ? 16 : 36;
      const beadSnapRadius = isFineDesktopPointer ? 14 : 28;
      const chainSnapRadius = isFineDesktopPointer ? 14 : 30;

      rosaryRoot.updateMatrixWorld();
      const pointerX = clientX - rect.left;
      const pointerY = clientY - rect.top;
      let bestTarget: HitTarget = null;
      let bestDist = Infinity;
      for (let i = 0; i < currentModel.nodes.length; i++) {
        snapTmp.copy(currentModel.pos[i]!).applyMatrix4(rosaryRoot.matrixWorld).project(camera);
        if (snapTmp.z < -1 || snapTmp.z > 1) continue;
        const sx = (snapTmp.x + 1) * 0.5 * width;
        const sy = (1 - snapTmp.y) * 0.5 * height;
        const dist = Math.hypot(sx - pointerX, sy - pointerY);
        const nodeKind = currentModel.nodes[i]!.node.kind;
        const snapRadius =
          nodeKind === "cross" || nodeKind === "crucifix" || nodeKind === "medal"
            ? largeSnapRadius
            : beadSnapRadius;
        if (dist <= snapRadius && dist < bestDist) {
          bestDist = dist;
          bestTarget = { kind: "node", index: i };
        }
      }
      if (chainHitActive) {
        snapTmp.copy(chainHitPos).applyMatrix4(rosaryRoot.matrixWorld).project(camera);
        if (snapTmp.z >= -1 && snapTmp.z <= 1) {
          const sx = (snapTmp.x + 1) * 0.5 * width;
          const sy = (1 - snapTmp.y) * 0.5 * height;
          const dist = Math.hypot(sx - pointerX, sy - pointerY);
          if (dist <= chainSnapRadius && dist < bestDist) {
            bestDist = dist;
            bestTarget = { kind: "chain" };
          }
        }
      }
      return bestTarget;
    };

    const updateIdleCursor = (clientX: number, clientY: number, pointerType: string) => {
      const hover = hitTestTarget(clientX, clientY, pointerType);
      canvas.style.cursor = hover ? "pointer" : targetZoom > 1.08 ? "grab" : "";
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic pointer events in tests may not support capture.
      }

      if (activePointers.size >= 2) {
        const pair = getTwoPointers();
        if (pair) {
          activePointerId = null;
          grabbedNode = -1;
          pressedNode = -1;
          pressedChain = false;
          draggingBg = false;
          panningBg = false;
          targetRotX = 0;
          targetRotY = 0;
          pinching = true;
          pinchCooldown = true;
          pinchStartDist = Math.max(12, Math.hypot(pair[1].x - pair[0].x, pair[1].y - pair[0].y));
          pinchStartZoom = targetZoom;
          prevPinchMidX = (pair[0].x + pair[1].x) * 0.5;
          prevPinchMidY = (pair[0].y + pair[1].y) * 0.5;
          canvas.style.cursor = "grabbing";
          return;
        }
      }

      if (pinchCooldown || activePointerId !== null) return;
      activePointerId = e.pointerId;
      activeTapLimit = e.pointerType === "touch" ? 10 : 6;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      maxPointerMove = 0;

      const hit = hitTestTarget(e.clientX, e.clientY, e.pointerType);
      if (hit !== null) {
        lastTargetPointerDownAt = performance.now();
      }
      if (hit?.kind === "node") {
        grabbedNode = hit.index;
        pressedNode = hit.index;
        pressedChain = false;
        draggingBg = false;
        panningBg = false;
        rosaryRoot.updateMatrixWorld();
        const worldPos = currentModel.pos[hit.index]!.clone().applyMatrix4(rosaryRoot.matrixWorld);
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);
        dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), worldPos);

        updateNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
          dragLocalTarget.copy(dragHit);
          rosaryRoot.worldToLocal(dragLocalTarget);
          dragOffset.copy(currentModel.pos[hit.index]!).sub(dragLocalTarget);
        } else {
          dragOffset.set(0, 0, 0);
        }

        prevDragLocal.copy(currentModel.pos[hit.index]!);
        releaseVel.set(0, 0, 0);
        canvas.style.cursor = "grabbing";
      } else if (hit?.kind === "chain") {
        grabbedNode = -1;
        pressedNode = -1;
        pressedChain = true;
        draggingBg = false;
        panningBg = false;
        canvas.style.cursor = "pointer";
      } else {
        grabbedNode = -1;
        pressedNode = -1;
        pressedChain = false;
        draggingBg = true;
        panningBg = targetZoom > 1.08;
        lastBgX = e.clientX;
        lastBgY = e.clientY;
        canvas.style.cursor = "grabbing";
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (pinching && activePointers.size >= 2) {
        const pair = getTwoPointers();
        if (pair) {
          const dist = Math.hypot(pair[1].x - pair[0].x, pair[1].y - pair[0].y);
          const midX = (pair[0].x + pair[1].x) * 0.5;
          const midY = (pair[0].y + pair[1].y) * 0.5;
          const nextZoom = Math.max(
            ROSARY_MIN_ZOOM,
            Math.min(ROSARY_MAX_ZOOM, pinchStartZoom * (dist / pinchStartDist)),
          );
          targetZoom = nextZoom;
          if (nextZoom > 1.06) {
            applyPanDelta(midX - prevPinchMidX, midY - prevPinchMidY);
          } else {
            panOffsetX *= 0.82;
            panOffsetY *= 0.82;
          }
          prevPinchMidX = midX;
          prevPinchMidY = midY;
          syncReportedZoom();
        }
        return;
      }

      if (pinchCooldown) return;

      if (activePointerId !== e.pointerId) {
        updateIdleCursor(e.clientX, e.clientY, e.pointerType);
        return;
      }

      const travel = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (travel > maxPointerMove) maxPointerMove = travel;

      if (pressedChain) {
        if (maxPointerMove >= activeTapLimit) {
          pressedChain = false;
        }
        return;
      }

      if (grabbedNode >= 0) {
        if (maxPointerMove < activeTapLimit) {
          // Stay in tactile press-down state while within tap travel tolerance.
          return;
        }
        pressedNode = -1;
        updateNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
          dragLocalTarget.copy(dragHit);
          rosaryRoot.worldToLocal(dragLocalTarget);
          dragLocalTarget.add(dragOffset);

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
      } else if (draggingBg) {
        const dx = e.clientX - lastBgX;
        const dy = e.clientY - lastBgY;
        lastBgX = e.clientX;
        lastBgY = e.clientY;
        if (panningBg) {
          applyPanDelta(dx, dy);
          if (!reducedMotion) {
            const maxParallax = ((isMobileViewport ? 7 : 6) * Math.PI) / 180;
            targetRotY = Math.max(-maxParallax, Math.min(maxParallax, targetRotY + dx * 0.0018));
            targetRotX = Math.max(-maxParallax, Math.min(maxParallax, targetRotX + dy * 0.0018));
          }
        } else if (!reducedMotion) {
          const maxYaw = (30 * Math.PI) / 180;
          const maxPitch = (24 * Math.PI) / 180;
          targetRotY = Math.max(-maxYaw, Math.min(maxYaw, targetRotY + dx * 0.0055));
          targetRotX = Math.max(-maxPitch, Math.min(maxPitch, targetRotX + dy * 0.0055));
        }
      }
    };

    const finishPointer = (e: PointerEvent, cancelled: boolean) => {
      activePointers.delete(e.pointerId);
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }

      if (pinching || pinchCooldown) {
        if (activePointers.size < 2) {
          pinching = false;
        }
        if (activePointers.size === 0) {
          pinchCooldown = false;
          if (targetZoom < 1.12) {
            targetZoom = ROSARY_MIN_ZOOM;
            panOffsetX = 0;
            panOffsetY = 0;
          }
          syncReportedZoom();
          if (cancelled) {
            canvas.style.cursor = targetZoom > 1.08 ? "grab" : "";
          } else {
            updateIdleCursor(e.clientX, e.clientY, e.pointerType);
          }
        }
        return;
      }

      if (activePointerId !== e.pointerId) return;

      const tapLimit = e.pointerType === "touch" ? 10 : 6;
      if (pressedChain) {
        if (!cancelled && maxPointerMove < tapLimit) {
          const s = stateRef.current;
          const nextStep = Math.min(s.steps.length - 1, s.stepIndex + 1);
          const nextT = stepTarget(s.kind, s.steps, nextStep);
          s.lastTappedTargetStep = nextStep !== s.stepIndex ? nextStep : -1;
          s.lastPluckedNode = -2;
          if (s.onAdvanceStep) {
            s.onAdvanceStep();
          } else {
            s.onSelectStep(nextStep);
          }
          if (!reducedMotion) {
            const chainT =
              s.activeTarget.type === "chain"
                ? s.activeTarget
                : nextT.type === "chain"
                  ? nextT
                  : null;
            if (chainT) {
              currentModel.vel[chainT.from]!.z += 1.2;
              currentModel.vel[chainT.to]!.z += 1.2;
            }
            triggerRipple(nextT);
          }
        }
      } else if (grabbedNode >= 0) {
        const nodeIdx = grabbedNode;
        if (!cancelled && maxPointerMove < tapLimit) {
          // Flow-aware tap: advances through active bead / chain prayers (Glory be & Fatima)
          // when stepping in order, or jumps straight to any Mystery when tapped out of sequence.
          const s = stateRef.current;
          const targetStep = selectNodeStep(s.kind, s.steps, s.stepIndex, nodeIdx);
          const destTarget = stepTarget(s.kind, s.steps, targetStep);
          s.lastTappedTargetStep = targetStep !== s.stepIndex ? targetStep : -1;
          s.lastPluckedNode = nodeIdx;
          if (targetStep === Math.min(s.steps.length - 1, s.stepIndex + 1) && s.onAdvanceStep) {
            s.onAdvanceStep();
          } else {
            s.onSelectStep(targetStep);
          }
          if (!reducedMotion) {
            currentModel.vel[nodeIdx]!.z += 2.3;
            currentModel.vel[nodeIdx]!.y -= 0.7;
            triggerRipple(destTarget);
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
      pressedNode = -1;
      pressedChain = false;
      draggingBg = false;
      panningBg = false;
      if (cancelled) {
        canvas.style.cursor = targetZoom > 1.08 ? "grab" : "";
      } else {
        updateIdleCursor(e.clientX, e.clientY, e.pointerType);
      }
    };

    const onPointerUp = (e: PointerEvent) => finishPointer(e, false);
    const onPointerCancel = (e: PointerEvent) => finishPointer(e, true);

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) {
        if (e.ctrlKey) e.preventDefault();
        return;
      }
      const rawDy =
        e.deltaMode === 1
          ? e.deltaY * 16
          : e.deltaMode === 2
            ? e.deltaY * viewHeight
            : e.deltaY;
      const dy = Math.max(-240, Math.min(240, rawDy));
      const gain = e.ctrlKey ? 0.01 : 0.0022;
      const factor = Math.exp(-dy * gain);
      const prevZoom = targetZoom;
      let nextZoom = Math.max(ROSARY_MIN_ZOOM, Math.min(ROSARY_MAX_ZOOM, targetZoom * factor));
      if (dy > 0 && nextZoom < 1.06) {
        nextZoom = ROSARY_MIN_ZOOM;
      }
      targetZoom = nextZoom;
      if (targetZoom <= 1.02) {
        panOffsetX = 0;
        panOffsetY = 0;
      }
      if (targetZoom > 1.08) {
        targetRotX = 0;
        targetRotY = 0;
      }
      if (draggingBg) {
        panningBg = targetZoom > 1.08;
      }
      e.preventDefault();
      syncReportedZoom();
      if (targetZoom !== prevZoom && activePointerId === null && !pinching) {
        updateIdleCursor(e.clientX, e.clientY, "mouse");
      }
    };

    const onDblClick = (e: MouseEvent) => {
      if (
        (lastTargetPointerDownAt > 0 && performance.now() - lastTargetPointerDownAt < 500) ||
        hitTestTarget(e.clientX, e.clientY, "mouse") !== null
      ) {
        return;
      }
      targetZoom = targetZoom > 1.08 ? ROSARY_MIN_ZOOM : rosaryCloseupZoom(currentModel.model);
      panOffsetX = 0;
      panOffsetY = 0;
      targetRotX = 0;
      targetRotY = 0;
      syncReportedZoom(true);
      canvas.style.cursor = targetZoom > 1.08 ? "grab" : "";
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("dblclick", onDblClick);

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

      if (resizeDirty) {
        resizeDirty = false;
        fitCamera();
      }

      if (isMobileViewport && !lastLoopRect && s.onLoopRect) {
        emitLoopRect();
      }

      if (currentModel.model !== s.model) {
        disposeModelObjects(currentModel, rosaryRoot);
        currentModel = buildModelObjects(
          s.model,
          upcomingMat,
          metalMat,
          accentMat,
          crucifixMaterials,
        );
        rosaryRoot.add(currentModel.group);
        attachCrucifixAsync(currentModel, ++modelGeneration);
        grabbedNode = -1;
        pressedNode = -1;
        pressedChain = false;
        panOffsetX = 0;
        panOffsetY = 0;
        if (targetZoom > 1.08) {
          targetZoom = rosaryCloseupZoom(currentModel.model);
        }
        rippleActive = false;
        rippleTarget = null;
        rippleRing.visible = false;
        rippleMat.opacity = 0;
        glowBurst = 0;
        fitCamera();
        resolveTargetPos(currentModel, s.activeTarget, haloPos);
        const initDef =
          s.activeTarget.type === "node" ? currentModel.layout.nodes[s.activeTarget.node] : null;
        haloRadius = initDef ? haloRadiusFor(initDef) : CHAIN_HALO_RADIUS;
      }

      if (s.framingDirty) {
        s.framingDirty = false;
        if (!isMobileViewport) {
          targetBaseCamZ = computeBaseCamZ(computeDesktopFraming());
        }
      }

      // Apply external zoom commands / legacy toggles and clear manual pan on step change.
      if (s.zoomCommand && s.zoomCommand.id !== lastHandledZoomCmdId) {
        lastHandledZoomCmdId = s.zoomCommand.id;
        lastHandledZoomReq = s.zoomRequestId;
        switch (s.zoomCommand.kind) {
          case "toggle":
            targetZoom =
              targetZoom > 1.08 ? ROSARY_MIN_ZOOM : rosaryCloseupZoom(currentModel.model);
            break;
          case "in":
            targetZoom =
              targetZoom <= 1.08
                ? Math.min(rosaryCloseupZoom(currentModel.model), 1.85)
                : Math.min(ROSARY_MAX_ZOOM, targetZoom * 1.35);
            break;
          case "out": {
            const next = targetZoom / 1.35;
            targetZoom = next < 1.12 ? ROSARY_MIN_ZOOM : next;
            break;
          }
          case "reset":
            targetZoom = ROSARY_MIN_ZOOM;
            break;
        }
        panOffsetX = 0;
        panOffsetY = 0;
        targetRotX = 0;
        targetRotY = 0;
        syncReportedZoom(true);
        if (activePointerId === null && !pinching && canvas.style.cursor !== "pointer") {
          canvas.style.cursor = targetZoom > 1.08 ? "grab" : "";
        }
      } else if (s.zoomRequestId !== lastHandledZoomReq) {
        lastHandledZoomReq = s.zoomRequestId;
        targetZoom = s.zoomed ? rosaryCloseupZoom(currentModel.model) : ROSARY_MIN_ZOOM;
        panOffsetX = 0;
        panOffsetY = 0;
        targetRotX = 0;
        targetRotY = 0;
        syncReportedZoom(true);
        if (activePointerId === null && !pinching && canvas.style.cursor !== "pointer") {
          canvas.style.cursor = targetZoom > 1.08 ? "grab" : "";
        }
      }
      if (s.recenterPending) {
        s.recenterPending = false;
        panOffsetX = 0;
        panOffsetY = 0;
      }

      // Gentle tactile nudge and expanding visual ripple on external step changes.
      if (s.stepNudgePending) {
        s.stepNudgePending = false;
        const strength = s.stepNudgeStrength;
        if (!reducedMotion) {
          if (s.activeTarget.type === "node" && currentModel.vel[s.activeTarget.node]) {
            currentModel.vel[s.activeTarget.node]!.z += 1.65 * strength;
            currentModel.vel[s.activeTarget.node]!.y += 0.35 * strength;
          } else if (s.activeTarget.type === "chain") {
            const vFrom = currentModel.vel[s.activeTarget.from];
            const vTo = currentModel.vel[s.activeTarget.to];
            if (vFrom) {
              vFrom.z += 0.95 * strength;
              vFrom.y += 0.2 * strength;
            }
            if (vTo) {
              vTo.z += 0.95 * strength;
              vTo.y += 0.2 * strength;
            }
          }
        }
      }
      if (s.ripplePendingTarget) {
        const pendingTarget = s.ripplePendingTarget;
        s.ripplePendingTarget = null;
        triggerRipple(pendingTarget);
      }

      // 1. Spring-chain physics update (2 substeps for smooth stability).
      const count = currentModel.nodes.length;
      const draggedNode = grabbedNode >= 0 && pressedNode < 0 ? grabbedNode : -1;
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
          // Restoring spring toward resting layout (active bead gently lifts forward; pressed bead dips back).
          for (let i = 0; i < count; i++) {
            if (i === draggedNode) continue;
            const rest = currentModel.restPos[i]!;
            const liftZ = i === s.activeNode ? 0.26 : 0;
            const pressZ = i === pressedNode ? -0.12 : 0;
            tmpTarget.set(rest.x, rest.y, rest.z + liftZ + pressZ);
            const p = currentModel.pos[i]!;
            const v = currentModel.vel[i]!;
            const springK = i === pressedNode ? 48 : kHome;
            v.x += (tmpTarget.x - p.x) * springK * h;
            v.y += (tmpTarget.y - p.y) * springK * h;
            v.z += (tmpTarget.z - p.z) * springK * h;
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
            if (a !== draggedNode) {
              currentModel.vel[a]!.addScaledVector(tmpDir, force);
            }
            if (b !== draggedNode) {
              currentModel.vel[b]!.addScaledVector(tmpDir, -force);
            }
          }

          // Integrate & damp.
          for (let i = 0; i < count; i++) {
            if (i === draggedNode) continue;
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
              if (a === draggedNode) {
                pb.addScaledVector(tmpDir, -corr);
              } else if (b === draggedNode) {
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
      const pressScaleAlpha = reducedMotion ? 1 : 1 - Math.exp(-22 * dt);
      for (let i = 0; i < count; i++) {
        const vis = currentModel.nodes[i]!;
        const isAct = i === s.activeNode;
        const isPassed = s.passedSet.has(i);
        const isPressed = !reducedMotion && i === pressedNode;

        vis.group.position.copy(currentModel.pos[i]!);

        // Gently scale active bead for unmistakable tactile presence; subtly compress on press.
        const baseScale =
          vis.node.kind === "cross" || vis.node.kind === "crucifix"
            ? isAct
              ? 1.06
              : 1.0
            : isAct
              ? 1.14
              : 1.0;
        const targetScale = isPressed ? baseScale * 0.93 : baseScale;
        const alpha = isPressed ? pressScaleAlpha : scaleAlpha;
        const nextScale = vis.group.scale.x + (targetScale - vis.group.scale.x) * alpha;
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
            tmpBasisX.copy(currentModel.pos[nbrs[0]!]!).sub(currentModel.pos[i]!);
            tmpBasisX.addScaledVector(tmpTan, -tmpBasisX.dot(tmpTan));
            if (tmpBasisX.lengthSq() > 1e-6) {
              tmpBasisX.normalize();
              tmpBasisZ.crossVectors(tmpBasisX, tmpTan).normalize();
              tmpMat.makeBasis(tmpBasisX, tmpTan, tmpBasisZ);
              vis.group.quaternion.setFromRotationMatrix(tmpMat);
            } else {
              vis.group.quaternion.setFromUnitVectors(UP, tmpTan);
            }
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

      // 4. Position invisible chain-space hit target and glide rubric halo onto active bead or chain space.
      const nextStepTarget = nextTargetForActive();
      const tappableChain =
        s.activeTarget.type === "chain"
          ? s.activeTarget
          : s.stepIndex < s.steps.length - 1 && nextStepTarget.type === "chain"
            ? nextStepTarget
            : null;
      if (tappableChain) {
        resolveTargetPos(currentModel, tappableChain, chainHitPos);
        chainHitMesh.position.copy(chainHitPos);
        chainHitActive = true;
      } else {
        chainHitActive = false;
      }

      resolveTargetPos(currentModel, s.activeTarget, liveTargetPos);
      const targetNodeDef =
        s.activeTarget.type === "node"
          ? (currentModel.layout.nodes[s.activeTarget.node] ?? currentModel.layout.nodes[0]!)
          : null;
      const haloAlpha = reducedMotion ? 1 : 1 - Math.exp(-12 * dt);
      haloPos.lerp(liveTargetPos, haloAlpha);
      const targetHaloR = targetNodeDef ? haloRadiusFor(targetNodeDef) : CHAIN_HALO_RADIUS;
      haloRadius += (targetHaloR - haloRadius) * haloAlpha;

      haloGroup.position.copy(haloPos);
      haloGroup.position.z -= 0.04;
      const wantCrossHalo =
        targetNodeDef !== null &&
        (targetNodeDef.kind === "cross" || targetNodeDef.kind === "crucifix");
      haloRing.geometry = wantCrossHalo ? crossHaloGeo : beadHaloGeo;
      haloRing.scale.setScalar(haloRadius);
      haloSprite.scale.setScalar(haloRadius * (targetNodeDef ? 3.15 : 3.4));

      // 5. Animate expanding 3D pulse ripple and specular glow burst.
      if (rippleActive) {
        if (reducedMotion || !rippleTarget) {
          rippleActive = false;
          rippleTarget = null;
          rippleRing.visible = false;
          rippleMat.opacity = 0;
        } else {
          rippleElapsed += dt;
          const t = Math.min(1, rippleElapsed / RIPPLE_DURATION);
          if (t >= 1) {
            rippleActive = false;
            rippleTarget = null;
            rippleRing.visible = false;
            rippleMat.opacity = 0;
          } else {
            resolveTargetPos(currentModel, rippleTarget, liveTargetPos);
            rippleRing.position.set(liveTargetPos.x, liveTargetPos.y, liveTargetPos.z - 0.03);
            const easeOut = 1 - Math.pow(1 - t, 3);
            const fadeOut = (1 - t) * (1 - t);
            rippleRing.scale.setScalar(rippleBaseRadius * (1 + 1.45 * easeOut));
            rippleMat.opacity = 0.78 * fadeOut;
            rippleRing.visible = true;
          }
        }
      }

      if (reducedMotion || glowBurst <= 0) {
        glowBurst = 0;
        activeLight.intensity = baseActiveLightIntensity;
        activeMat.emissiveIntensity = baseActiveEmissive;
      } else {
        glowBurst = Math.max(0, glowBurst - dt / RIPPLE_DURATION);
        const burstEase = glowBurst * glowBurst;
        activeLight.intensity = baseActiveLightIntensity + (theme.isDark ? 1.35 : 1.1) * burstEase;
        activeMat.emissiveIntensity = baseActiveEmissive + 0.34 * burstEase;
      }

      // 6. Smooth zoom, desktop framing distance, active-bead auto-follow, and mobile overlay sync.
      const zoomAlpha = reducedMotion ? 1 : 1 - Math.exp((pinching ? -28 : -9.5) * dt);
      zoom += (targetZoom - zoom) * zoomAlpha;
      if (Math.abs(targetZoom - zoom) < 0.001) zoom = targetZoom;

      if (!isMobileViewport) {
        baseCamZ += (targetBaseCamZ - baseCamZ) * zoomAlpha;
        if (Math.abs(targetBaseCamZ - baseCamZ) < 0.002) baseCamZ = targetBaseCamZ;
      }

      if (targetZoom <= 1.02) {
        panOffsetX = 0;
        panOffsetY = 0;
      }

      const df = computeDesktopFraming();
      const visH = visibleHeightAt(zoom);
      const visW = visH * (viewWidth / Math.max(1, viewHeight));
      const desktopArgs = computeZoomFramingArgs(df, visW, visH);

      const autoTarget = desktopArgs
        ? rosaryZoomCameraTarget(
            currentModel.layout,
            s.activeTarget,
            nextStepTarget,
            zoom,
            visH,
            desktopArgs.framing,
          )
        : rosaryZoomCameraTarget(
            currentModel.layout,
            s.activeTarget,
            nextStepTarget,
            zoom,
            visH,
          );

      const panWeight = zoom > 1.02 ? Math.min(1, (zoom - 1) / 0.14) : 0;
      const desired =
        panWeight > 0
          ? desktopArgs
            ? clampRosaryCameraTarget(
                currentModel.layout,
                autoTarget.x + panOffsetX * panWeight,
                autoTarget.y + panOffsetY * panWeight,
                desktopArgs.extraPad,
              )
            : clampRosaryCameraTarget(
                currentModel.layout,
                autoTarget.x + panOffsetX * panWeight,
                autoTarget.y + panOffsetY * panWeight,
              )
          : autoTarget;

      const directPan = pinching || panningBg;
      const followAlpha = reducedMotion ? 1 : 1 - Math.exp((directPan ? -26 : -7.5) * dt);
      camX += (desired.x - camX) * followAlpha;
      camY += (desired.y - camY) * followAlpha;
      if (Math.abs(desired.x - camX) < 0.0005) camX = desired.x;
      if (Math.abs(desired.y - camY) < 0.0005) camY = desired.y;

      applyCameraPose();
      if (isMobileViewport) {
        emitLoopRect();
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      mobileQuery.removeEventListener("change", onMobileChange);
      reducedQuery.removeEventListener("change", onReducedChange);
      coarseQuery.removeEventListener("change", onCoarseChange);
      darkQuery.removeEventListener("change", onThemeChange);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("dblclick", onDblClick);

      disposeModelObjects(currentModel, rosaryRoot);
      chainHitGeo.dispose();
      chainHitMat.dispose();
      beadHaloGeo.dispose();
      crossHaloGeo.dispose();
      haloRingMat.dispose();
      haloSpriteMat.dispose();
      beadRippleGeo.dispose();
      crossRippleGeo.dispose();
      rippleMat.dispose();
      glowTex.dispose();
      upcomingMat.dispose();
      passedMat.dispose();
      activeMat.dispose();
      metalMat.dispose();
      accentMat.dispose();
      passedCollarMat.dispose();
      crucifixMetalMat.dispose();
      crucifixRecessMat.dispose();
      crucifixCorpusMat.dispose();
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
      className="relative h-full w-full select-none touch-none overflow-hidden"
      role="region"
      aria-label="Interactive rosary beads"
    />
  );
}
