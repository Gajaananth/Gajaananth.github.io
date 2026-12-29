import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

useGLTF.setDecoderPath("/draco/");

export type BundleId =
  | "core-arrival"
  | "archive"
  | "foundry"
  | "garden"
  | "annex"
  | "bridge-tower";

export interface BundleMeta {
  id: BundleId;
  minChapter: number;
  maxChapter: number;
}

export const CITADEL_BUNDLES: BundleMeta[] = [
  { id: "core-arrival", minChapter: 0, maxChapter: 0 },
  { id: "archive", minChapter: 1, maxChapter: 1 },
  { id: "foundry", minChapter: 2, maxChapter: 2 },
  { id: "garden", minChapter: 3, maxChapter: 3 },
  { id: "annex", minChapter: 4, maxChapter: 4 },
  { id: "bridge-tower", minChapter: 6, maxChapter: 7 },
];

export function getBundleUrl(id: BundleId, lod: "high" | "low"): string {
  return `/models/bundle-${id}-${lod}.glb`;
}

export function getBundleLod(
  id: BundleId,
  heroLod: "high" | "low",
  chapterLod: "high" | "low",
): "high" | "low" {
  return id === "core-arrival" || id === "bridge-tower" ? heroLod : chapterLod;
}

export function shouldMountBundle(
  bundle: BundleMeta,
  activeChapterIdx: number,
  isLowTier = false,
): boolean {
  if (isLowTier) {
    // Drop the 3rd mounted bundle on phones: mount only active chapter + next chapter ahead
    return (
      activeChapterIdx >= bundle.minChapter - 1 &&
      activeChapterIdx <= bundle.maxChapter
    );
  }
  return (
    activeChapterIdx >= bundle.minChapter - 1 &&
    activeChapterIdx <= bundle.maxChapter + 1
  );
}

export function shouldDisposeBundle(
  bundle: BundleMeta,
  activeChapterIdx: number,
  isLowTier = false,
): boolean {
  if (isLowTier) {
    return activeChapterIdx - bundle.maxChapter >= 1 || bundle.minChapter - activeChapterIdx >= 2;
  }
  return activeChapterIdx - bundle.maxChapter >= 2 || bundle.minChapter - activeChapterIdx >= 2;
}

export function clearBundleCache(id: BundleId, lod: "high" | "low"): void {
  const url = getBundleUrl(id, lod);
  useGLTF.clear(url);
}

export function preloadBundle(id: BundleId, lod: "high" | "low"): void {
  const url = getBundleUrl(id, lod);
  useGLTF.preload(url);
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        for (const key of Object.keys(m)) {
          const val = (m as unknown as Record<string, unknown>)[key];
          if (val && typeof val === "object" && "isTexture" in val) {
            (val as THREE.Texture).dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

export interface MeshPrimitive {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: THREE.Vector3;
}

function normalizeForMerge(
  geom: THREE.BufferGeometry,
  transform: THREE.Matrix4,
  needsColor: boolean,
): THREE.BufferGeometry {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  // Keep only core vertex attributes used by Citadel PBR materials so buckets always match
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== "position" && attr !== "normal" && attr !== "color") {
      g.deleteAttribute(attr);
    }
  }

  for (const name of ["position", "normal", "color"] as const) {
    const attr = g.getAttribute(name);
    if (!attr) continue;

    const values = new Float32Array(attr.count * 3);
    for (let i = 0; i < attr.count; i++) {
      const offset = i * 3;
      values[offset] = attr.getX(i);
      values[offset + 1] = attr.getY(i);
      values[offset + 2] = attr.getZ(i);
    }
    g.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
  }

  if (!g.getAttribute("normal")) g.computeVertexNormals();
  g.applyMatrix4(transform);

  const posAttr = g.getAttribute("position");
  if (needsColor && !g.getAttribute("color") && posAttr) {
    const count = posAttr.count;
    const white = new Float32Array(count * 3);
    white.fill(1.0);
    g.setAttribute("color", new THREE.BufferAttribute(white, 3));
  }
  if (!needsColor) g.deleteAttribute("color");
  return g;
}

export interface MergedMeshBatch {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

/**
 * Merges static placed Object3D transforms cleanly per shared material
 * so tiled walls, trusses, bridge spans, and skylights draw in 1 call per material.
 */
export function mergePlacedObjects(
  placements: { object: THREE.Object3D; matrix: THREE.Matrix4 }[],
  accent?: string,
): MergedMeshBatch[] {
  const buckets = new Map<
    string,
    { material: THREE.Material; geoms: { geom: THREE.BufferGeometry; mat: THREE.Matrix4 }[]; hasColor: boolean }
  >();

  for (const item of placements) {
    item.object.updateMatrixWorld(true);
    const invRoot = item.object.matrixWorld.clone().invert();
    item.object.traverse((child) => {
      if (!(child instanceof THREE.Mesh) || !child.geometry) return;
      const mat = Array.isArray(child.material) ? child.material[0] : child.material;
      if (!mat) return;
      const key = `${mat.name || mat.uuid}_${mat instanceof THREE.MeshStandardMaterial ? mat.emissive.getHexString() : ""}`;
      let entry = buckets.get(key);
      if (!entry) {
        entry = {
          material: mat,
          geoms: [],
          hasColor: Boolean(child.geometry.getAttribute("color")),
        };
        buckets.set(key, entry);
      } else if (child.geometry.getAttribute("color")) {
        entry.hasColor = true;
      }
      const worldMat = new THREE.Matrix4().multiplyMatrices(item.matrix, new THREE.Matrix4().multiplyMatrices(invRoot, child.matrixWorld));
      entry.geoms.push({ geom: child.geometry, mat: worldMat });
    });
  }

  const out: MergedMeshBatch[] = [];
  for (const entry of buckets.values()) {
    const prepped = entry.geoms.map((g) => normalizeForMerge(g.geom, g.mat, entry.hasColor));
    const merged = mergeGeometries(prepped, false);
    prepped.forEach((g) => g.dispose());
    if (merged) {
      const mat = tuneCitadelMaterial(entry.material, entry.hasColor, accent);
      out.push({ geometry: merged, material: mat });
    }
  }
  return out;
}

export function tuneCitadelMaterial<T extends THREE.Material>(
  mat: T,
  hasColorAttr: boolean,
  accent?: string,
): T {
  if (mat instanceof THREE.MeshStandardMaterial) {
    mat.vertexColors = hasColorAttr;
    if (mat.name.includes("BrushedSilver")) {
      mat.envMapIntensity = 1.35;
      mat.metalness = Math.min(mat.metalness, 0.62);
      mat.roughness = Math.max(mat.roughness, 0.36);
      mat.color.setHex(0xdbe7f8);
    } else if (mat.name.includes("Obsidian")) {
      mat.color.set("#1b2940");
      mat.metalness = Math.min(mat.metalness, 0.34);
      mat.envMapIntensity = 1.05;
      mat.roughness = Math.max(mat.roughness, 0.44);
    } else if (mat.name.includes("Slate")) {
      mat.color.set("#2b3b57");
      mat.metalness = Math.min(mat.metalness, 0.32);
      mat.envMapIntensity = 1.05;
      mat.roughness = Math.max(mat.roughness, 0.44);
    } else if (mat.name.includes("Recess")) {
      mat.color.set("#17243a");
      mat.metalness = Math.min(mat.metalness, 0.18);
      mat.envMapIntensity = 0.8;
      mat.roughness = Math.max(mat.roughness, 0.58);
    }
    if (mat.name.includes("ElectricBlue") || mat.name.includes("CoreHeartGlow")) {
      const tint = accent ?? "#4ca8ff";
      mat.color.set(tint);
      mat.emissive.set(tint);
    }
    mat.needsUpdate = true;
  }
  return mat;
}

/**
 * Merges static child meshes of a single template per material into a lightweight Group
 * while preserving named Socket_* empty anchors for child attachment.
 */
export function buildMergedSubmeshGroup(src: THREE.Object3D, accent?: string): THREE.Group {
  const batches = mergePlacedObjects([{ object: src, matrix: new THREE.Matrix4() }], accent);
  const group = new THREE.Group();
  group.name = src.name;
  for (const batch of batches) {
    const clonedMat = tuneCitadelMaterial(
      batch.material.clone(),
      Boolean(batch.geometry.getAttribute("color")),
      accent,
    );
    const mesh = new THREE.Mesh(batch.geometry, clonedMat);
    group.add(mesh);
  }
  src.updateMatrixWorld(true);
  const invRoot = src.matrixWorld.clone().invert();
  src.traverse((child) => {
    if (child.name.startsWith("Socket_")) {
      const anchor = new THREE.Group();
      anchor.name = child.name;
      const localMat = new THREE.Matrix4().multiplyMatrices(invRoot, child.matrixWorld);
      localMat.decompose(anchor.position, anchor.quaternion, anchor.scale);
      group.add(anchor);
    }
  });
  return group;
}

/**
 * Merges all child meshes of one reusable asset per material so instancing an asset
 * takes only 1 instanced draw call per material instead of 1 per sub-mesh.
 */
export function extractAssetPrimitives(rootNode: THREE.Object3D, accent?: string): MeshPrimitive[] {
  const batches = mergePlacedObjects([{ object: rootNode, matrix: new THREE.Matrix4() }], accent);
  return batches.map((b) => ({
    geometry: b.geometry,
    material: b.material,
    position: new THREE.Vector3(0, 0, 0),
    rotation: new THREE.Euler(0, 0, 0),
    scale: new THREE.Vector3(1, 1, 1),
  }));
}

/**
 * Clones a GLB subtree with cloned materials so emissive/color highlights remain per-instance.
 */
export function cloneSubtreeUnique(src: THREE.Object3D, accent?: string): THREE.Object3D {
  const clone = src.clone(true);
  clone.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material) {
      const hasCol = Boolean(child.geometry?.getAttribute("color"));
      if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => tuneCitadelMaterial(m.clone(), hasCol, accent));
      } else {
        child.material = tuneCitadelMaterial(child.material.clone(), hasCol, accent);
      }
    }
  });
  return clone;
}
