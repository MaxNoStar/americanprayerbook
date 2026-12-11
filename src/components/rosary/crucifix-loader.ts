import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import crucifixUrl from "@/assets/crucifix.glb?url";

export type CrucifixMaterials = {
  metal: THREE.MeshStandardMaterial;
  recess: THREE.MeshStandardMaterial;
  corpus: THREE.MeshStandardMaterial;
};

let cachedTemplate: THREE.Group | null = null;
let pendingTemplate: Promise<THREE.Group> | null = null;

function sourceMaterialName(mesh: THREE.Mesh): string {
  if (typeof mesh.userData.crucifixMaterialName === "string") {
    return mesh.userData.crucifixMaterialName;
  }
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  return mat?.name ?? "";
}

function resolveMaterial(
  name: string,
  materials: CrucifixMaterials,
): THREE.MeshStandardMaterial {
  switch (name) {
    case "CrucifixCorpus":
      return materials.corpus;
    case "CrucifixRecess":
      return materials.recess;
    case "CrucifixMetal":
    default:
      return materials.metal;
  }
}

/** Returns the parsed crucifix template synchronously if already loaded. */
export function getCachedCrucifixTemplate(): THREE.Group | null {
  return cachedTemplate;
}

/**
 * Fetches and parses the bundled crucifix GLB at most once per page session.
 * Returned geometries are immutable and shared across rosary mounts and form switches;
 * callers must not dispose geometries on instances returned by `instantiateCrucifix`.
 */
export function loadCrucifixTemplate(): Promise<THREE.Group> {
  if (cachedTemplate) return Promise.resolve(cachedTemplate);
  if (pendingTemplate) return pendingTemplate;

  const loader = new GLTFLoader();
  pendingTemplate = loader
    .loadAsync(crucifixUrl)
    .then((gltf) => {
      const template = gltf.scene;
      template.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.userData.crucifixMaterialName = sourceMaterialName(obj);
        obj.castShadow = false;
        obj.receiveShadow = false;

        const geo = obj.geometry;
        if (!geo.getAttribute("normal")) {
          geo.computeVertexNormals();
        }
        // Crucifix materials use vertexColors: true; fill linear white if missing.
        if (!geo.getAttribute("color")) {
          const pos = geo.getAttribute("position");
          if (pos) {
            const ones = new Float32Array(pos.count * 3).fill(1);
            geo.setAttribute("color", new THREE.BufferAttribute(ones, 3));
          }
        }
      });
      cachedTemplate = template;
      return template;
    })
    .catch((err) => {
      pendingTemplate = null;
      throw err;
    });

  return pendingTemplate;
}

/** Begins loading the crucifix GLB eagerly without surfacing errors. */
export function preloadCrucifix(): void {
  void loadCrucifixTemplate().catch(() => undefined);
}

/**
 * Clones the cached crucifix node hierarchy while reusing its immutable BufferGeometry
 * instances, binding live Silver or Brass PBR materials by glTF material slot name.
 */
export function instantiateCrucifix(
  template: THREE.Group,
  materials: CrucifixMaterials,
): THREE.Group {
  const instance = template.clone(true);
  instance.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const matName = sourceMaterialName(obj);
    obj.material = resolveMaterial(matName, materials);
    obj.castShadow = false;
    obj.receiveShadow = false;
  });
  return instance;
}
