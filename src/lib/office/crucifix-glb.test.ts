import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const GLB_PATH = fileURLToPath(new URL("../../assets/crucifix.glb", import.meta.url));

const GLB_MAGIC = 0x46546c67; // "glTF"
const CHUNK_JSON = 0x4e4f534a; // "JSON"
const CHUNK_BIN = 0x004e4942; // "BIN\0"

const COMP_UNSIGNED_BYTE = 5121;
const COMP_UNSIGNED_SHORT = 5123;
const COMP_UNSIGNED_INT = 5125;
const COMP_FLOAT = 5126;

const REQUIRED_MATERIALS = ["CrucifixMetal", "CrucifixRecess", "CrucifixCorpus"] as const;

type GltfAccessor = {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  normalized?: boolean;
  count: number;
  type: "SCALAR" | "VEC2" | "VEC3" | "VEC4" | "MAT2" | "MAT3" | "MAT4";
  sparse?: unknown;
};

type GltfBufferView = {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
};

type GltfPrimitive = {
  attributes: Record<string, number>;
  indices?: number;
  material?: number;
  mode?: number;
};

type GltfMesh = {
  name?: string;
  primitives: GltfPrimitive[];
};

type GltfNode = {
  name?: string;
  mesh?: number;
  children?: number[];
  matrix?: number[];
  translation?: [number, number, number];
  rotation?: [number, number, number, number];
  scale?: [number, number, number];
};

type GltfDocument = {
  asset: { version: string };
  scene?: number;
  scenes?: { nodes?: number[] }[];
  nodes?: GltfNode[];
  meshes?: GltfMesh[];
  materials?: { name?: string }[];
  accessors?: GltfAccessor[];
  bufferViews?: GltfBufferView[];
  buffers?: { byteLength: number }[];
  extensionsUsed?: string[];
  extensionsRequired?: string[];
};

type ParsedGlb = {
  byteLength: number;
  gltf: GltfDocument;
  bin: DataView;
};

function parseGlb(bytes: Uint8Array): ParsedGlb {
  assert.ok(bytes.byteLength >= 28, "GLB must be at least header + two chunk headers");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const totalLength = view.getUint32(8, true);

  assert.equal(magic, GLB_MAGIC, "GLB magic must be 0x46546c67 ('glTF')");
  assert.equal(version, 2, "GLB version must be 2");
  assert.equal(totalLength, bytes.byteLength, "GLB header length must match file byte length");

  let offset = 12;
  let gltf: GltfDocument | null = null;
  let bin: DataView | null = null;

  while (offset < totalLength) {
    assert.ok(offset + 8 <= totalLength, "truncated GLB chunk header");
    const chunkLength = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    offset += 8;

    assert.equal(chunkLength % 4, 0, "GLB chunk length must be 4-byte aligned");
    assert.ok(offset + chunkLength <= totalLength, "GLB chunk exceeds file length");

    if (chunkType === CHUNK_JSON) {
      assert.equal(gltf, null, "GLB must contain only one JSON chunk");
      const text = new TextDecoder("utf-8").decode(
        bytes.subarray(offset, offset + chunkLength),
      );
      gltf = JSON.parse(text) as GltfDocument;
    } else if (chunkType === CHUNK_BIN) {
      assert.equal(bin, null, "GLB must contain only one BIN chunk");
      bin = new DataView(bytes.buffer, bytes.byteOffset + offset, chunkLength);
    }
    offset += chunkLength;
  }

  assert.equal(offset, totalLength, "GLB chunks must end exactly at totalLength");
  assert.ok(gltf, "GLB must contain a JSON chunk");
  assert.ok(bin, "GLB must contain a BIN chunk");
  assert.equal(gltf.asset?.version, "2.0", "glTF asset.version must be 2.0");

  const bufferDecl = gltf.buffers?.[0];
  assert.ok(bufferDecl, "glTF must declare buffer 0");
  assert.ok(
    bufferDecl.byteLength <= bin.byteLength,
    `buffer 0 byteLength (${bufferDecl.byteLength}) exceeds BIN chunk (${bin.byteLength})`,
  );

  return { byteLength: bytes.byteLength, gltf, bin };
}

function componentSize(componentType: number): number {
  switch (componentType) {
    case COMP_UNSIGNED_BYTE:
      return 1;
    case COMP_UNSIGNED_SHORT:
      return 2;
    case COMP_UNSIGNED_INT:
    case COMP_FLOAT:
      return 4;
    default:
      throw new Error(`Unsupported glTF componentType: ${componentType}`);
  }
}

function componentCount(type: GltfAccessor["type"]): number {
  switch (type) {
    case "SCALAR":
      return 1;
    case "VEC2":
      return 2;
    case "VEC3":
      return 3;
    case "VEC4":
      return 4;
    case "MAT2":
      return 4;
    case "MAT3":
      return 9;
    case "MAT4":
      return 16;
  }
}

function readComponent(view: DataView, byteOffset: number, componentType: number): number {
  switch (componentType) {
    case COMP_UNSIGNED_BYTE:
      return view.getUint8(byteOffset);
    case COMP_UNSIGNED_SHORT:
      return view.getUint16(byteOffset, true);
    case COMP_UNSIGNED_INT:
      return view.getUint32(byteOffset, true);
    case COMP_FLOAT:
      return view.getFloat32(byteOffset, true);
    default:
      throw new Error(`Unsupported glTF componentType: ${componentType}`);
  }
}

function accessorLayout(gltf: GltfDocument, bin: DataView, accessorIndex: number) {
  const acc = gltf.accessors?.[accessorIndex];
  assert.ok(acc, `missing accessor ${accessorIndex}`);
  assert.equal(acc.sparse, undefined, `accessor ${accessorIndex} must not be sparse`);
  assert.ok(acc.bufferView !== undefined, `accessor ${accessorIndex} missing bufferView`);

  const bv = gltf.bufferViews?.[acc.bufferView];
  assert.ok(bv, `missing bufferView ${acc.bufferView}`);
  assert.equal(bv.buffer, 0, "all bufferViews must reference buffer 0");

  const comps = componentCount(acc.type);
  const cSize = componentSize(acc.componentType);
  const elemSize = comps * cSize;
  const stride = bv.byteStride ?? elemSize;
  assert.ok(stride >= elemSize, `invalid byteStride ${stride} < ${elemSize}`);

  const baseOffset = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const endOffset = acc.count > 0 ? baseOffset + (acc.count - 1) * stride + elemSize : baseOffset;
  assert.ok(
    endOffset <= bin.byteLength,
    `accessor ${accessorIndex} overflows BIN chunk (${endOffset} > ${bin.byteLength})`,
  );

  return { acc, comps, cSize, stride, baseOffset };
}

type Mat4 = Float64Array; // 16 entries, column-major (glTF convention)

function identityMat4(): Mat4 {
  const m = new Float64Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

function multiplyMat4(a: Mat4, b: Mat4): Mat4 {
  const out = new Float64Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[col * 4 + row] =
        a[0 * 4 + row]! * b[col * 4 + 0]! +
        a[1 * 4 + row]! * b[col * 4 + 1]! +
        a[2 * 4 + row]! * b[col * 4 + 2]! +
        a[3 * 4 + row]! * b[col * 4 + 3]!;
    }
  }
  return out;
}

function nodeLocalMatrix(node: GltfNode): Mat4 {
  if (node.matrix) {
    assert.equal(node.matrix.length, 16, "node.matrix must have 16 elements");
    return Float64Array.from(node.matrix);
  }
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  const [qx, qy, qz, qw] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];

  const x2 = qx + qx;
  const y2 = qy + qy;
  const z2 = qz + qz;
  const xx = qx * x2;
  const xy = qx * y2;
  const xz = qx * z2;
  const yy = qy * y2;
  const yz = qy * z2;
  const zz = qz * z2;
  const wx = qw * x2;
  const wy = qw * y2;
  const wz = qw * z2;

  const m = new Float64Array(16);
  m[0] = (1 - (yy + zz)) * sx;
  m[1] = (xy + wz) * sx;
  m[2] = (xz - wy) * sx;
  m[3] = 0;
  m[4] = (xy - wz) * sy;
  m[5] = (1 - (xx + zz)) * sy;
  m[6] = (yz + wx) * sy;
  m[7] = 0;
  m[8] = (xz + wy) * sz;
  m[9] = (yz - wx) * sz;
  m[10] = (1 - (xx + yy)) * sz;
  m[11] = 0;
  m[12] = tx;
  m[13] = ty;
  m[14] = tz;
  m[15] = 1;
  return m;
}

function transformPoint(m: Mat4, x: number, y: number, z: number): [number, number, number] {
  return [
    m[0]! * x + m[4]! * y + m[8]! * z + m[12]!,
    m[1]! * x + m[5]! * y + m[9]! * z + m[13]!,
    m[2]! * x + m[6]! * y + m[10]! * z + m[14]!,
  ];
}

function collectMeshInstances(gltf: GltfDocument): { meshIndex: number; worldMatrix: Mat4 }[] {
  const instances: { meshIndex: number; worldMatrix: Mat4 }[] = [];
  const nodes = gltf.nodes ?? [];
  const sceneIdx = gltf.scene ?? 0;
  const roots = gltf.scenes?.[sceneIdx]?.nodes ?? [];

  const visit = (nodeIdx: number, parentWorld: Mat4) => {
    const node = nodes[nodeIdx];
    assert.ok(node, `missing node ${nodeIdx}`);
    const world = multiplyMat4(parentWorld, nodeLocalMatrix(node));
    if (node.mesh !== undefined) {
      instances.push({ meshIndex: node.mesh, worldMatrix: world });
    }
    for (const childIdx of node.children ?? []) {
      visit(childIdx, world);
    }
  };

  for (const rootIdx of roots) {
    visit(rootIdx, identityMat4());
  }
  return instances;
}

const parsed = parseGlb(readFileSync(GLB_PATH));

test("crucifix GLB has valid glTF 2.0 binary container, size budget, and uncompressed buffers", () => {
  assert.ok(
    parsed.byteLength < 700_000,
    `crucifix.glb is ${parsed.byteLength} bytes, exceeding 700,000 byte budget`,
  );
  const used = new Set([
    ...(parsed.gltf.extensionsUsed ?? []),
    ...(parsed.gltf.extensionsRequired ?? []),
  ]);
  assert.ok(
    !used.has("KHR_draco_mesh_compression"),
    "crucifix.glb must not use Draco compression so Mac SceneKit loader reads raw buffers directly",
  );
});

test("crucifix GLB defines and assigns all three required material slots", () => {
  const { gltf } = parsed;
  const materialNames = (gltf.materials ?? []).map((m) => m.name ?? "");
  for (const required of REQUIRED_MATERIALS) {
    assert.ok(
      materialNames.includes(required),
      `missing required material '${required}' (found: ${materialNames.join(", ")})`,
    );
  }

  const assigned = new Set<string>();
  const instances = collectMeshInstances(gltf);
  assert.ok(instances.length > 0, "default scene must contain at least one mesh node");

  for (const { meshIndex } of instances) {
    const mesh = gltf.meshes?.[meshIndex];
    assert.ok(mesh, `missing mesh ${meshIndex}`);
    assert.ok(mesh.primitives.length > 0, `mesh ${meshIndex} has no primitives`);
    for (const prim of mesh.primitives) {
      assert.ok(prim.material !== undefined, `mesh ${meshIndex} primitive has no material`);
      const matName = gltf.materials?.[prim.material]?.name ?? "";
      assigned.add(matName);
    }
  }

  for (const required of REQUIRED_MATERIALS) {
    assert.ok(
      assigned.has(required),
      `required material '${required}' is not assigned to any scene mesh primitive`,
    );
  }
});

test("crucifix GLB primitives have valid geometry, normals, AO vertex colors, and triangle budget", () => {
  const { gltf, bin } = parsed;
  const instances = collectMeshInstances(gltf);

  let totalTriangles = 0;
  let minAo = Infinity;
  let maxAo = -Infinity;

  for (const { meshIndex } of instances) {
    const mesh = gltf.meshes![meshIndex]!;
    for (const prim of mesh.primitives) {
      assert.ok(
        prim.mode === undefined || prim.mode === 4,
        `primitive mode must be TRIANGLES (4), got ${prim.mode}`,
      );

      assert.ok(prim.attributes.POSITION !== undefined, "primitive missing POSITION");
      assert.ok(prim.attributes.NORMAL !== undefined, "primitive missing NORMAL");
      assert.ok(prim.attributes.COLOR_0 !== undefined, "primitive missing COLOR_0");

      const posLayout = accessorLayout(gltf, bin, prim.attributes.POSITION);
      const normLayout = accessorLayout(gltf, bin, prim.attributes.NORMAL);
      const colLayout = accessorLayout(gltf, bin, prim.attributes.COLOR_0);

      assert.equal(posLayout.acc.type, "VEC3");
      assert.equal(posLayout.acc.componentType, COMP_FLOAT);
      assert.equal(normLayout.acc.type, "VEC3");
      assert.equal(normLayout.acc.componentType, COMP_FLOAT);
      assert.equal(normLayout.acc.count, posLayout.acc.count);
      assert.ok(colLayout.acc.type === "VEC3" || colLayout.acc.type === "VEC4");
      assert.ok(
        colLayout.acc.componentType === COMP_UNSIGNED_BYTE ||
          colLayout.acc.componentType === COMP_UNSIGNED_SHORT ||
          colLayout.acc.componentType === COMP_FLOAT,
        `unexpected COLOR_0 componentType ${colLayout.acc.componentType}`,
      );
      assert.equal(colLayout.acc.count, posLayout.acc.count);

      const vertexCount = posLayout.acc.count;
      assert.ok(vertexCount > 0, "primitive must have vertices");

      for (let i = 0; i < vertexCount; i++) {
        const pOff = posLayout.baseOffset + i * posLayout.stride;
        const px = bin.getFloat32(pOff, true);
        const py = bin.getFloat32(pOff + 4, true);
        const pz = bin.getFloat32(pOff + 8, true);
        assert.ok(
          Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz),
          "non-finite vertex position",
        );

        const nOff = normLayout.baseOffset + i * normLayout.stride;
        const nx = bin.getFloat32(nOff, true);
        const ny = bin.getFloat32(nOff + 4, true);
        const nz = bin.getFloat32(nOff + 8, true);
        const nLen = Math.hypot(nx, ny, nz);
        assert.ok(
          Number.isFinite(nLen) && nLen > 0.9 && nLen < 1.1,
          `degenerate or non-unit normal length ${nLen}`,
        );

        const cOff = colLayout.baseOffset + i * colLayout.stride;
        for (let ch = 0; ch < 3; ch++) {
          const raw = readComponent(
            bin,
            cOff + ch * colLayout.cSize,
            colLayout.acc.componentType,
          );
          let val: number;
          if (colLayout.acc.componentType === COMP_UNSIGNED_BYTE) {
            val = raw / 255;
          } else if (colLayout.acc.componentType === COMP_UNSIGNED_SHORT) {
            val = raw / 65535;
          } else {
            val = raw;
          }
          assert.ok(
            Number.isFinite(val) && val >= -0.001 && val <= 1.001,
            `COLOR_0 channel out of range: ${val}`,
          );
          if (val < minAo) minAo = val;
          if (val > maxAo) maxAo = val;
        }
      }

      if (prim.indices !== undefined) {
        const idxLayout = accessorLayout(gltf, bin, prim.indices);
        assert.equal(idxLayout.acc.type, "SCALAR");
        assert.ok(
          idxLayout.acc.componentType === COMP_UNSIGNED_BYTE ||
            idxLayout.acc.componentType === COMP_UNSIGNED_SHORT ||
            idxLayout.acc.componentType === COMP_UNSIGNED_INT,
        );
        assert.ok(idxLayout.acc.count > 0 && idxLayout.acc.count % 3 === 0);
        for (let i = 0; i < idxLayout.acc.count; i++) {
          const idx = readComponent(
            bin,
            idxLayout.baseOffset + i * idxLayout.stride,
            idxLayout.acc.componentType,
          );
          assert.ok(
            idx >= 0 && idx < vertexCount,
            `triangle index ${idx} out of bounds [0, ${vertexCount})`,
          );
        }
        totalTriangles += idxLayout.acc.count / 3;
      } else {
        assert.ok(vertexCount % 3 === 0);
        totalTriangles += vertexCount / 3;
      }
    }
  }

  assert.ok(
    totalTriangles >= 6_000 && totalTriangles <= 28_000,
    `triangle count ${totalTriangles} outside expected range [6000, 28000]`,
  );
  assert.ok(
    minAo >= 0.25,
    `minimum COLOR_0 AO value ${minAo.toFixed(3)} is below 0.25 (risk of pitch-black seams)`,
  );
  assert.ok(
    maxAo - minAo >= 0.05,
    `COLOR_0 AO appears flat/trivial (range ${minAo.toFixed(3)}..${maxAo.toFixed(3)})`,
  );
});

test("crucifix GLB bounds match rosary node 0 contract and Corpus sits proudly on +Z", () => {
  const { gltf, bin } = parsed;
  const instances = collectMeshInstances(gltf);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  let corpusCount = 0;
  let corpusPositiveZ = 0;
  let corpusZSum = 0;
  let corpusMaxZ = -Infinity;
  let metalCount = 0;
  let metalZSum = 0;

  for (const { meshIndex, worldMatrix } of instances) {
    const mesh = gltf.meshes![meshIndex]!;
    for (const prim of mesh.primitives) {
      const matName =
        prim.material !== undefined ? (gltf.materials?.[prim.material]?.name ?? "") : "";
      const posLayout = accessorLayout(gltf, bin, prim.attributes.POSITION!);

      for (let i = 0; i < posLayout.acc.count; i++) {
        const pOff = posLayout.baseOffset + i * posLayout.stride;
        const [x, y, z] = transformPoint(
          worldMatrix,
          bin.getFloat32(pOff, true),
          bin.getFloat32(pOff + 4, true),
          bin.getFloat32(pOff + 8, true),
        );

        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;

        if (matName === "CrucifixCorpus") {
          corpusCount++;
          corpusZSum += z;
          if (z > 0) corpusPositiveZ++;
          if (z > corpusMaxZ) corpusMaxZ = z;
        } else if (matName === "CrucifixMetal") {
          metalCount++;
          metalZSum += z;
        }
      }
    }
  }

  assert.ok(minX >= -0.38 && maxX <= 0.38, `X bounds [${minX.toFixed(3)}, ${maxX.toFixed(3)}] exceed [-0.38, 0.38]`);
  assert.ok(minY >= -0.58 && maxY <= 0.66, `Y bounds [${minY.toFixed(3)}, ${maxY.toFixed(3)}] exceed [-0.58, 0.66]`);
  assert.ok(minZ >= -0.10 && maxZ <= 0.20, `Z bounds [${minZ.toFixed(3)}, ${maxZ.toFixed(3)}] exceed [-0.10, 0.20]`);
  assert.ok(maxX - minX >= 0.5, `crucifix width ${(maxX - minX).toFixed(3)} is unexpectedly narrow`);
  assert.ok(maxY - minY >= 0.9, `crucifix height ${(maxY - minY).toFixed(3)} is unexpectedly short`);

  assert.ok(corpusCount > 0 && metalCount > 0);
  const corpusMeanZ = corpusZSum / corpusCount;
  const metalMeanZ = metalZSum / metalCount;
  const corpusFrontRatio = corpusPositiveZ / corpusCount;

  assert.ok(
    corpusMeanZ > 0.015 && corpusMeanZ > metalMeanZ,
    `CrucifixCorpus mean Z (${corpusMeanZ.toFixed(4)}) must sit proudly in front of CrucifixMetal (${metalMeanZ.toFixed(4)})`,
  );
  assert.ok(
    corpusFrontRatio > 0.85,
    `CrucifixCorpus must face +Z (only ${(corpusFrontRatio * 100).toFixed(1)}% of vertices have z > 0)`,
  );
  assert.ok(
    corpusMaxZ >= 0.05,
    `CrucifixCorpus max Z (${corpusMaxZ.toFixed(4)}) should project proudly on +Z`,
  );
});

test("CrucifixRecess has camera-facing front (+Z) and outward back (-Z) recess triangles without inverted winding", () => {
  const { gltf, bin } = parsed;
  const instances = collectMeshInstances(gltf);

  let frontCount = 0;
  let frontArea = 0;
  let backCount = 0;
  let backArea = 0;

  for (const { meshIndex, worldMatrix } of instances) {
    const mesh = gltf.meshes![meshIndex]!;
    for (const prim of mesh.primitives) {
      const matName =
        prim.material !== undefined ? (gltf.materials?.[prim.material]?.name ?? "") : "";
      if (matName !== "CrucifixRecess") continue;

      const posLayout = accessorLayout(gltf, bin, prim.attributes.POSITION!);
      const normLayout = accessorLayout(gltf, bin, prim.attributes.NORMAL!);
      const idxLayout =
        prim.indices !== undefined ? accessorLayout(gltf, bin, prim.indices) : null;
      const triCount = idxLayout ? idxLayout.acc.count / 3 : posLayout.acc.count / 3;

      const indexAt = (k: number) =>
        idxLayout
          ? readComponent(
              bin,
              idxLayout.baseOffset + k * idxLayout.stride,
              idxLayout.acc.componentType,
            )
          : k;

      const posAt = (vi: number) => {
        const pOff = posLayout.baseOffset + vi * posLayout.stride;
        return transformPoint(
          worldMatrix,
          bin.getFloat32(pOff, true),
          bin.getFloat32(pOff + 4, true),
          bin.getFloat32(pOff + 8, true),
        );
      };

      const normZAt = (vi: number) => {
        const nOff = normLayout.baseOffset + vi * normLayout.stride;
        const nx = bin.getFloat32(nOff, true);
        const ny = bin.getFloat32(nOff + 4, true);
        const nz = bin.getFloat32(nOff + 8, true);
        return worldMatrix[2]! * nx + worldMatrix[6]! * ny + worldMatrix[10]! * nz;
      };

      for (let t = 0; t < triCount; t++) {
        const i0 = indexAt(t * 3);
        const i1 = indexAt(t * 3 + 1);
        const i2 = indexAt(t * 3 + 2);

        const a = posAt(i0);
        const b = posAt(i1);
        const c = posAt(i2);

        const e1x = b[0] - a[0];
        const e1y = b[1] - a[1];
        const e1z = b[2] - a[2];
        const e2x = c[0] - a[0];
        const e2y = c[1] - a[1];
        const e2z = c[2] - a[2];

        const cx = e1y * e2z - e1z * e2y;
        const cy = e1z * e2x - e1x * e2z;
        const cz = e1x * e2y - e1y * e2x;
        const crossLen = Math.hypot(cx, cy, cz);
        if (crossLen < 1e-10) continue;

        const geomNz = cz / crossLen;
        const avgNz = (normZAt(i0) + normZAt(i1) + normZAt(i2)) / 3;
        const centroidZ = (a[2] + b[2] + c[2]) / 3;
        const area = crossLen * 0.5;

        if (centroidZ > 0.005 && geomNz > 0.5 && avgNz > 0.5) {
          frontCount++;
          frontArea += area;
        } else if (centroidZ < -0.005 && geomNz < -0.5 && avgNz < -0.5) {
          backCount++;
          backArea += area;
        }
      }
    }
  }

  assert.ok(
    frontCount >= 80 && frontArea >= 0.04,
    `CrucifixRecess front (+Z) camera-facing coverage too small (tris=${frontCount}, area=${frontArea.toFixed(4)}) — front recess normals/winding may be inverted`,
  );
  assert.ok(
    backCount >= 80 && backArea >= 0.04,
    `CrucifixRecess back (-Z) outward coverage too small (tris=${backCount}, area=${backArea.toFixed(4)}) — back recess normals/winding may be inverted`,
  );
});
