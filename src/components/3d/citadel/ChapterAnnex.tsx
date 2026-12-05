import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { badges } from "../../../data/badges";
import {
  cloneSubtreeUnique,
  disposeObject3D,
  extractAssetPrimitives,
  getBundleUrl,
} from "./citadelBundles";
import { InstancedPrimitives, type InstanceTransform } from "./InstancedPrimitives";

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
        unlocked ? 2.4 : 0.55,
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
      {/* Rotate seal ring concentrically around its center crest height (y=1.38) */}
      <group ref={ringRef} position={[0, 1.38, 0]}>
        <group position={[0, -1.38, 0]}>
          <primitive object={ring} />
        </group>
      </group>
      <primitive object={crest} />
      {active && (
        <pointLight
          position={[0, 1.45, 0.95]}
          color="#4ea8ff"
          intensity={3.0}
          distance={6.5}
          decay={2}
        />
      )}
    </group>
  );
}

interface ChapterAnnexProps {
  lod: "high" | "low";
  activeStationId: string;
  reducedMotion: boolean;
}

export default function ChapterAnnex({
  lod,
  activeStationId,
  reducedMotion,
}: ChapterAnnexProps) {
  const gltf = useGLTF(getBundleUrl("annex", lod));

  const { housingPrims, barLTpl, barRTpl, ringTpl, crestTpl } = useMemo(() => {
    const s = gltf.scene;
    const housing = s.getObjectByName("Alcove_Housing");
    return {
      housingPrims: housing ? extractAssetPrimitives(housing) : [],
      barLTpl: s.getObjectByName("Alcove_LockBar_L"),
      barRTpl: s.getObjectByName("Alcove_LockBar_R"),
      ringTpl: s.getObjectByName("Alcove_SealRing"),
      crestTpl: s.getObjectByName("Alcove_SealCrest"),
    };
  }, [gltf.scene]);

  const housingTransforms = useMemo<InstanceTransform[]>(() => {
    return badges.map((_, i) => {
      const z = -112 - i * 2.1;
      const side = i % 2 === 0 ? -1 : 1;
      return {
        position: [side * 2.4, -0.55, z],
        rotation: [0, side * -0.25, 0],
      };
    });
  }, []);

  return (
    <group>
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

      {/* Instanced Obsidian Alcove Housings (badges.length = 9) */}
      <InstancedPrimitives primitives={housingPrims} transforms={housingTransforms} />

      {/* Animatable Lock Bars & Unlocking Seal Crests */}
      {barLTpl &&
        barRTpl &&
        ringTpl &&
        crestTpl &&
        badges.map((badge, i) => (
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
        ))}
    </group>
  );
}
