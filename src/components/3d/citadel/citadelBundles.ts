import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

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
  { id: "bridge-tower", minChapter: 5, maxChapter: 6 },
];

export function getBundleUrl(id: BundleId, lod: "high" | "low"): string {
  return `/models/bundle-${id}-${lod}.glb`;
}

export function shouldMountBundle(bundle: BundleMeta, activeChapterIdx: number): boolean {
  // Always keep mounted within ~1 chapter ahead or behind
  return (
    activeChapterIdx >= bundle.minChapter - 1 &&
    activeChapterIdx <= bundle.maxChapter + 1
  );
}

export function shouldDisposeBundle(bundle: BundleMeta, activeChapterIdx: number): boolean {
  // Dispose bundles that are 2+ chapters behind (or 2+ chapters ahead)
  return activeChapterIdx - bundle.maxChapter >= 2;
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

/**
 * Extracts all Mesh leaf primitives under a named GLB root with local transforms baked in
 * so multi-material assets can be cleanly rendered via <instancedMesh> batches.
 */
export function extractAssetPrimitives(rootNode: THREE.Object3D): MeshPrimitive[] {
  const primitives: MeshPrimitive[] = [];
  rootNode.updateMatrixWorld(true);
  const invRoot = rootNode.matrixWorld.clone().invert();
  const relMatrix = new THREE.Matrix4();

  rootNode.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry) {
      relMatrix.multiplyMatrices(invRoot, child.matrixWorld);
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scl = new THREE.Vector3();
      relMatrix.decompose(pos, quat, scl);
      primitives.push({
        geometry: child.geometry,
        material: child.material,
        position: pos,
        rotation: new THREE.Euler().setFromQuaternion(quat),
        scale: scl,
      });
    }
  });
  return primitives;
}

/**
 * Clones a GLB subtree with cloned materials so emissive/color highlights remain per-instance.
 */
export function cloneSubtreeUnique(src: THREE.Object3D): THREE.Object3D {
  const clone = src.clone(true);
  clone.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material) {
      if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => m.clone());
      } else {
        child.material = child.material.clone();
      }
    }
  });
  return clone;
}
