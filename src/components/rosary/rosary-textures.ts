import * as THREE from "three";
import { ROSARY_COLORS } from "@/lib/office/rosary-beads";
import type { RosaryColorId, RosaryFinishId } from "@/lib/office/types";

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function hash2(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Smoothly tileable 2D value noise over an integer lattice period (px, py). */
function periodicNoise(u: number, v: number, px: number, py: number, seed: number): number {
  const x = u * px;
  const y = v * py;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);

  const ix0 = ((x0 % px) + px) % px;
  const ix1 = (ix0 + 1) % px;
  const iy0 = ((y0 % py) + py) % py;
  const iy1 = (iy0 + 1) % py;

  const n00 = hash2(ix0, iy0, seed);
  const n10 = hash2(ix1, iy0, seed);
  const n01 = hash2(ix0, iy1, seed);
  const n11 = hash2(ix1, iy1, seed);

  const nx0 = n00 + (n10 - n00) * fx;
  const nx1 = n01 + (n11 - n01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

function periodicFbm(
  u: number,
  v: number,
  px: number,
  py: number,
  octaves: number,
  seed: number,
): number {
  let value = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = px;
  let fy = py;
  for (let i = 0; i < octaves; i++) {
    value += amp * periodicNoise(u, v, fx, fy, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return value / norm;
}

function colorSeed(id: RosaryColorId): number {
  let s = 17;
  for (let i = 0; i < id.length; i++) {
    s = (s * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(s) + 1;
}

export type BeadTextureBundle = {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture | null;
};

const TEXTURE_SIZE = 256;

function generateBeadBundle(color: RosaryColorId, finish: RosaryFinishId): BeadTextureBundle {
  const spec = ROSARY_COLORS[color];
  const base = hexToRgb(spec.base);
  const vein = hexToRgb(spec.vein);
  const deep = hexToRgb(spec.deep);
  const sheen = hexToRgb(spec.sheen);
  const seed = colorSeed(color);

  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
  const data = img.data;

  let bumpCanvas: HTMLCanvasElement | null = null;
  let bumpImg: ImageData | null = null;
  if (finish === "wood") {
    bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = TEXTURE_SIZE;
    bumpCanvas.height = TEXTURE_SIZE;
    bumpImg = bumpCanvas.getContext("2d")!.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
  }

  for (let y = 0; y < TEXTURE_SIZE; y++) {
    const v = y / TEXTURE_SIZE;
    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const u = x / TEXTURE_SIZE;
      let rgb: Rgb;

      if (finish === "marble") {
        // Multi-octave domain-warped veins blending base color, warm alabaster swirls, and deep mineral streaks.
        const q1 = periodicFbm(u, v, 3, 3, 4, seed + 11);
        const q2 = periodicFbm(u, v, 3, 3, 4, seed + 47);
        const warp = periodicFbm(u + 0.32 * q1, v + 0.32 * q2, 4, 4, 4, seed + 89);

        const wave = Math.sin((u * 2.0 + v * 1.0 + 2.55 * warp) * Math.PI * 2);
        const broadSwirl = Math.pow(Math.max(0, wave), 2.25);
        const deepPocket = Math.pow(Math.max(0, -wave), 1.65);

        const fineWave = Math.sin((u * 3.0 - v * 2.0 + 3.4 * q1 + 1.1 * q2) * Math.PI * 2);
        const crispVein = Math.pow(Math.max(0, 1 - Math.abs(fineWave)), 11);
        const subtleVein = Math.pow(
          Math.max(0, 1 - Math.abs(Math.sin((u * 2.0 + v * 3.0 + 2.8 * q2) * Math.PI * 2))),
          7,
        );

        rgb = mixRgb(base, deep, deepPocket * 0.62);
        rgb = mixRgb(rgb, sheen, q2 * 0.14);
        rgb = mixRgb(rgb, vein, Math.min(1, broadSwirl * 0.78 + crispVein * 0.92 + subtleVein * 0.34));
      } else if (finish === "solid") {
        // Glazed semi-precious stone with gentle natural depth variation.
        const n = periodicFbm(u, v, 3, 3, 3, seed + 5);
        const highlight = Math.max(0, (n - 0.52) * 0.32);
        const shadow = Math.max(0, (0.48 - n) * 0.35);
        rgb = mixRgb(base, deep, shadow);
        rgb = mixRgb(rgb, sheen, highlight);
      } else if (finish === "wood") {
        // Turned wood grain: silky longitudinal fibers with gentle cathedral rings.
        const warp = periodicFbm(u, v, 2, 2, 3, seed + 23);
        const grain = 0.5 + 0.5 * Math.sin((v * 5.0 + u * 2.0 + warp * 1.8) * Math.PI * 2);
        const ring = Math.pow(grain, 0.78);
        const fibers = periodicFbm(u, v, 6, 20, 3, seed + 61);
        const pores = periodicNoise(u, v, 12, 32, seed + 97);

        rgb = mixRgb(deep, base, 0.34 + ring * 0.66);
        rgb = mixRgb(rgb, vein, Math.max(0, ring - 0.52) * 0.4 + fibers * 0.12);
        rgb = mixRgb(rgb, deep, (1 - fibers) * 0.22 + (pores < 0.2 ? 0.14 : 0));

        if (bumpImg) {
          const bVal = Math.round(
            Math.max(0, Math.min(255, (ring * 0.52 + fibers * 0.38 + (pores < 0.2 ? -0.16 : 0.08)) * 255)),
          );
          const bi = (y * TEXTURE_SIZE + x) * 4;
          bumpImg.data[bi] = bVal;
          bumpImg.data[bi + 1] = bVal;
          bumpImg.data[bi + 2] = bVal;
          bumpImg.data[bi + 3] = 255;
        }
      } else {
        // Pearl: opalescent nacre swirls blending base, luminous sheen, and creamy highlight.
        const n1 = periodicFbm(u, v, 2, 2, 3, seed + 13);
        const n2 = periodicFbm(u + 0.2 * n1, v - 0.2 * n1, 3, 3, 3, seed + 41);
        const luster = 0.5 + 0.5 * Math.sin((v * 2.0 + n2 * 1.4) * Math.PI * 2);
        rgb = mixRgb(base, sheen, 0.36 + n1 * 0.28);
        rgb = mixRgb(rgb, vein, 0.22 + luster * 0.34);
      }

      const idx = (y * TEXTURE_SIZE + x) * 4;
      data[idx] = Math.round(rgb[0]);
      data[idx + 1] = Math.round(rgb[1]);
      data[idx + 2] = Math.round(rgb[2]);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  let bumpMap: THREE.CanvasTexture | null = null;
  if (bumpCanvas && bumpImg) {
    bumpCanvas.getContext("2d")!.putImageData(bumpImg, 0, 0);
    bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.anisotropy = 4;
    bumpMap.needsUpdate = true;
  }

  return { map, bumpMap };
}

/** Per-canvas texture cache keyed by `(color, finish)` with full GPU cleanup on unmount. */
export class RosaryTextureCache {
  private readonly cache = new Map<string, BeadTextureBundle>();

  get(color: RosaryColorId, finish: RosaryFinishId): BeadTextureBundle {
    const key = `${color}:${finish}`;
    let bundle = this.cache.get(key);
    if (!bundle) {
      bundle = generateBeadBundle(color, finish);
      this.cache.set(key, bundle);
    }
    return bundle;
  }

  dispose(): void {
    for (const bundle of this.cache.values()) {
      bundle.map.dispose();
      bundle.bumpMap?.dispose();
    }
    this.cache.clear();
  }
}

export function applyFinishToMaterial(
  mat: THREE.MeshPhysicalMaterial,
  bundle: BeadTextureBundle,
  finish: RosaryFinishId,
  variant: "upcoming" | "passed" | "active",
  rubricColor: THREE.Color,
): void {
  mat.map = bundle.map;
  mat.bumpMap = finish === "wood" ? bundle.bumpMap : null;
  mat.bumpScale = finish === "wood" ? 0.024 : 0;

  if (finish === "marble") {
    mat.roughness = variant === "passed" ? 0.24 : 0.18;
    mat.metalness = 0.02;
    mat.clearcoat = variant === "passed" ? 0.72 : 0.9;
    mat.clearcoatRoughness = 0.12;
    mat.iridescence = 0;
    mat.envMapIntensity = 1.15;
  } else if (finish === "solid") {
    mat.roughness = variant === "passed" ? 0.2 : 0.14;
    mat.metalness = 0.03;
    mat.clearcoat = variant === "passed" ? 0.82 : 1.0;
    mat.clearcoatRoughness = 0.08;
    mat.iridescence = 0;
    mat.envMapIntensity = 1.25;
  } else if (finish === "wood") {
    mat.roughness = variant === "passed" ? 0.64 : 0.56;
    mat.metalness = 0.0;
    mat.clearcoat = 0.12;
    mat.clearcoatRoughness = 0.45;
    mat.iridescence = 0;
    mat.envMapIntensity = 0.78;
  } else {
    mat.roughness = variant === "passed" ? 0.28 : 0.22;
    mat.metalness = 0.12;
    mat.clearcoat = variant === "passed" ? 0.65 : 0.8;
    mat.clearcoatRoughness = 0.14;
    mat.iridescence = 0.55;
    mat.iridescenceIOR = 1.35;
    mat.envMapIntensity = 1.25;
  }

  if (variant === "active") {
    mat.color.setHex(0xffffff);
    mat.emissive.copy(rubricColor);
    mat.emissiveIntensity = 0.13;
  } else if (variant === "passed") {
    mat.color.setHex(0xcbc4b8);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
  } else {
    mat.color.setHex(0xffffff);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
  }
  mat.needsUpdate = true;
}

/**
 * Builds a procedural studio softbox PMREM environment texture (zero external assets)
 * so silver, brass, marble, and pearl catch soft, warm highlights.
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const disposables: { dispose: () => void }[] = [];

  // Warm parchment-toned room dome so metallic reflections stay warm and quiet.
  const domeCanvas = document.createElement("canvas");
  domeCanvas.width = 4;
  domeCanvas.height = 64;
  const dctx = domeCanvas.getContext("2d")!;
  const grad = dctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0.0, "#f2eadb");
  grad.addColorStop(0.38, "#c2b8a8");
  grad.addColorStop(0.62, "#59534c");
  grad.addColorStop(0.84, "#35312c");
  grad.addColorStop(1.0, "#6e655b");
  dctx.fillStyle = grad;
  dctx.fillRect(0, 0, 4, 64);

  const domeTex = new THREE.CanvasTexture(domeCanvas);
  domeTex.colorSpace = THREE.SRGBColorSpace;
  const domeGeo = new THREE.SphereGeometry(18, 24, 16);
  const domeMat = new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));
  disposables.push(domeTex, domeGeo, domeMat);

  const addSoftbox = (
    w: number,
    h: number,
    pos: [number, number, number],
    rgb: [number, number, number],
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const color = new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const panel = new THREE.Mesh(geo, mat);
    panel.position.set(pos[0], pos[1], pos[2]);
    panel.lookAt(0, 0, 0);
    envScene.add(panel);
    disposables.push(geo, mat);
  };

  // Overhead-left key softbox
  addSoftbox(10, 8, [-6.5, 7.5, 7.5], [2.5, 2.4, 2.2]);
  // Cool sky fill softbox on the right
  addSoftbox(9, 7, [8.5, 2.5, 5.5], [1.3, 1.48, 1.75]);
  // Warm candle-gold back rim strip
  addSoftbox(12, 4, [0, 6.0, -9.0], [2.1, 1.9, 1.55]);
  // Gentle lower bounce card for underside bevels
  addSoftbox(12, 6, [0, -8.5, 4.5], [0.9, 0.84, 0.74]);

  const target = pmrem.fromScene(envScene, 0.035);
  for (const item of disposables) item.dispose();
  pmrem.dispose();
  return target;
}

/** Procedural soft radial glow sprite for the active rubric halo. */
export function createGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
  grad.addColorStop(0.32, "rgba(255, 255, 255, 0.42)");
  grad.addColorStop(0.68, "rgba(255, 255, 255, 0.1)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
