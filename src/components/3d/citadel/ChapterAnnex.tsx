import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { badges } from "../../../data/badges";
import {
  cloneSubtreeUnique,
  disposeObject3D,
  getBundleUrl,
  mergePlacedObjects,
} from "./citadelBundles";

interface SealLockInstanceProps {
  index: number;
  lockBarLTemplate: THREE.Object3D;
  lockBarRTemplate: THREE.Object3D;
  sealRingTemplate: THREE.Object3D;
  sealCrestTemplate: THREE.Object3D;
  active: boolean;
  reducedMotion: boolean;
}

function SealLockOverlay({
  index,
  lockBarLTemplate,
  lockBarRTemplate,
  sealRingTemplate,
  sealCrestTemplate,
  active,
  reducedMotion,
}: SealLockInstanceProps) {
  const [hovered, setHovered] = useState(false);
  const [tapped, setTapped] = useState(false);
  const unlocked = active || hovered || tapped;

  const z = -112 - index * 2.1;
  const side = index % 2 === 0 ? -1 : 1;

  const barLRef = useRef<THREE.Group>(null);
  const barRRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Group>(null);
  const crestMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const { barL, barR, ring, crest } = useMemo(() => {
    const l = cloneSubtreeUnique(lockBarLTemplate);
    const r = cloneSubtreeUnique(lockBarRTemplate);
    const rg = cloneSubtreeUnique(sealRingTemplate);
    const cr = cloneSubtreeUnique(sealCrestTemplate);

    crestMatRef.current = null;
    cr.traverse((ch) => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial) {
        if (ch.material.emissive.getHex() > 0 || ch.material.name.includes("ElectricBlue")) {
          crestMatRef.current = ch.material;
        }
      }
    });

    return { barL: l, barR: r, ring: rg, crest: cr };
  }, [lockBarLTemplate, lockBarRTemplate, sealRingTemplate, sealCrestTemplate]);

  useEffect(() => {
    return () => {
      disposeObject3D(barL);
      disposeObject3D(barR);
      disposeObject3D(ring);
      disposeObject3D(crest);
    };
  }, [barL, barR, ring, crest]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetShift = unlocked ? 0.16 : 0.0;
    const damp = reducedMotion ? 1 : 1 - Math.exp(-9 * dt);

    if (barLRef.current) {
      barLRef.current.position.x = THREE.MathUtils.lerp(barLRef.current.position.x, -targetShift, damp);
    }
    if (barRRef.current) {
      barRRef.current.position.x = THREE.MathUtils.lerp(barRRef.current.position.x, targetShift, damp);
    }
    if (ringRef.current && !reducedMotion && unlocked) {
      ringRef.current.rotation.z += dt * 0.85;
    }
    if (crestMatRef.current) {
      crestMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        crestMatRef.current.emissiveIntensity,
        unlocked ? 2.8 : 0.65,
        0.12,
      );
    }
  });

  return (
    <group
      position={[side * 2.4, -0.55, z]}
      rotation={[0, side * -0.25, 0]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      onClick={() => setTapped((v) => !v)}
    >
      <group ref={barLRef}>
        <primitive object={barL} />
      </group>
      <group ref={barRRef}>
        <primitive object={barR} />
      </group>
      <group ref={ringRef} position={[0, 1.38, 0]}>
        <group position={[0, -1.38, 0]}>
          <primitive object={ring} />
        </group>
      </group>
      <primitive object={crest} />
      {active && (
        <pointLight
          position={[0, 1.55, 1.3]}
          color="#5ec0ff"
          intensity={5.2}
          distance={7.5}
          decay={2}
        />
      )}
    </group>
  );
}

interface ChapterAnnexProps {
  lod: "high" | "low";
  activeChapterIdx: number;
  activeStationId: string;
  activeStationInChapter: number;
  reducedMotion: boolean;
  reducedInstances?: boolean;
}

export default function ChapterAnnex({
  lod,
  activeChapterIdx,
  activeStationId,
  activeStationInChapter,
  reducedMotion,
  reducedInstances,
}: ChapterAnnexProps) {
  const gltf = useGLTF(getBundleUrl("annex", lod));
  const compactInstances = reducedInstances ?? lod === "low";
  const groupRef = useRef<THREE.Group>(null);

  const { mergedHousings, barLTpl, barRTpl, ringTpl, crestTpl } = useMemo(() => {
    const s = gltf.scene;
    const housing = s.getObjectByName("Alcove_Housing");
    const placements: { object: THREE.Object3D; matrix: THREE.Matrix4 }[] = [];
    if (housing) {
      const dummy = new THREE.Object3D();
      badges.forEach((_, i) => {
        const z = -112 - i * 2.1;
        const side = i % 2 === 0 ? -1 : 1;
        dummy.position.set(side * 2.4, -0.55, z);
        dummy.rotation.set(0, side * -0.25, 0);
        dummy.updateMatrix();
        placements.push({ object: housing, matrix: dummy.matrix.clone() });
      });
    }

    return {
      mergedHousings: mergePlacedObjects(placements),
      barLTpl: s.getObjectByName("Alcove_LockBar_L"),
      barRTpl: s.getObjectByName("Alcove_LockBar_R"),
      ringTpl: s.getObjectByName("Alcove_SealRing"),
      crestTpl: s.getObjectByName("Alcove_SealCrest"),
    };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      mergedHousings.forEach((b) => b.geometry.dispose());
    };
  }, [mergedHousings]);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.visible = activeChapterIdx >= 3 && activeChapterIdx <= 5;
    }
  });

  const centerSealIdx =
    activeChapterIdx < 4
      ? 0
      : activeChapterIdx > 4
        ? badges.length - 1
        : Math.max(0, Math.min(badges.length - 1, activeStationInChapter));

  return (
    <group ref={groupRef}>
      {/* Enclosed Credential Vault Annex Chamber */}
      <group position={[0, 0, -121]}>
        <mesh position={[0, -0.75, 0]}>
          <boxGeometry args={[8.0, 0.3, 25]} />
          <meshStandardMaterial color="#070c18" metalness={0.78} roughness={0.38} />
        </mesh>
        <mesh position={[-3.95, 1.9, 0]}>
          <boxGeometry args={[0.4, 5.4, 25]} />
          <meshStandardMaterial color="#091020" metalness={0.72} roughness={0.44} />
        </mesh>
        <mesh position={[3.95, 1.9, 0]}>
          <boxGeometry args={[0.4, 5.4, 25]} />
          <meshStandardMaterial color="#091020" metalness={0.72} roughness={0.44} />
        </mesh>
        <mesh position={[0, 4.7, 0]}>
          <boxGeometry args={[8.4, 0.4, 25]} />
          <meshStandardMaterial color="#0a1326" metalness={0.75} roughness={0.4} />
        </mesh>
      </group>

      {/* Merged Obsidian Alcove Housings (badges.length = 9 drawn in <= 3 calls) */}
      {mergedHousings.map((b, idx) => (
        <mesh key={idx} geometry={b.geometry} material={b.material} frustumCulled={false} />
      ))}

      {/* Animatable Lock Bars & Unlocking Seal Crests ONLY for active + neighbor seals (cuts draw calls) */}
      {barLTpl &&
        barRTpl &&
        ringTpl &&
        crestTpl &&
        badges.map((badge, i) => {
          const maxDelta = compactInstances ? 1 : 2;
          if (Math.abs(i - centerSealIdx) > maxDelta) return null;
          return (
            <SealLockOverlay
              key={badge.id}
              index={i}
              lockBarLTemplate={barLTpl}
              lockBarRTemplate={barRTpl}
              sealRingTemplate={ringTpl}
              sealCrestTemplate={crestTpl}
              active={activeStationId === `seal-${badge.id}`}
              reducedMotion={reducedMotion}
            />
          );
        })}
    </group>
  );
}
