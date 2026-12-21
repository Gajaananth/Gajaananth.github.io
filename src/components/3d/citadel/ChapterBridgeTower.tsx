import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { experience } from "../../../data/experience";
import { SOCIALS } from "../../../data/socials";
import {
  cloneSubtreeUnique,
  disposeObject3D,
  getBundleUrl,
  mergePlacedObjects,
} from "./citadelBundles";
import { HiddenGlyphMesh } from "./HiddenGlyphMesh";

interface PylonUnitProps {
  index: number;
  template: THREE.Object3D;
  active: boolean;
}

function InscriptionPylonUnit({ index, template, active }: PylonUnitProps) {
  const z = -137 - index * 5.2;
  const side = index % 2 === 0 ? -1 : 1;
  const glowMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const pylonScene = useMemo(() => {
    const clone = cloneSubtreeUnique(template);
    glowMatRef.current = null;
    clone.traverse((ch) => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial) {
        if (ch.material.emissive.getHex() > 0 || ch.material.name.includes("ElectricBlue")) {
          glowMatRef.current = ch.material;
        }
      }
    });
    return clone;
  }, [template]);

  useEffect(() => {
    return () => {
      disposeObject3D(pylonScene);
    };
  }, [pylonScene]);

  useFrame(() => {
    if (glowMatRef.current) {
      glowMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        glowMatRef.current.emissiveIntensity,
        active ? 3.2 : 0.85,
        0.1,
      );
    }
  });

  return (
    <group position={[side * 2.1, -0.3, z]}>
      <primitive object={pylonScene} />
      {active && (
        <pointLight
          position={[0, 1.9, 1.1]}
          color="#5ec0ff"
          intensity={5.0}
          distance={8.5}
          decay={2}
        />
      )}
    </group>
  );
}

interface ChapterBridgeTowerProps {
  lod: "high" | "low";
  activeChapterIdx: number;
  activeStationId: string;
  reducedMotion: boolean;
  reducedInstances?: boolean;
}

export default function ChapterBridgeTower({
  lod,
  activeChapterIdx,
  activeStationId,
  reducedMotion,
  reducedInstances,
}: ChapterBridgeTowerProps) {
  const gltf = useGLTF(getBundleUrl("bridge-tower", lod));
  const compactInstances = reducedInstances ?? lod === "low";
  const groupRef = useRef<THREE.Group>(null);

  const ring1Ref = useRef<THREE.Object3D | null>(null);
  const ring2Ref = useRef<THREE.Object3D | null>(null);
  const ring3Ref = useRef<THREE.Object3D | null>(null);

  const { mergedStaticBatches, pylonTpl, towerScene } = useMemo(() => {
    const s = gltf.scene;
    const span = s.getObjectByName("Asset_BridgeSpan");
    const pylon = s.getObjectByName("Asset_InscriptionPylon");
    const chasm = s.getObjectByName("Bridge_ChasmFlank");
    const skyA = s.getObjectByName("Skyline_Silhouette_A");
    const skyB = s.getObjectByName("Skyline_Silhouette_B");
    const skyC = s.getObjectByName("Skyline_Silhouette_C");
    const beacon = s.getObjectByName("Asset_BeaconPylon");
    const towerSrc = s.getObjectByName("Asset_SignalTower");

    const clonedTower = towerSrc ? cloneSubtreeUnique(towerSrc) : new THREE.Group();
    ring1Ref.current = clonedTower.getObjectByName("Tower_Ring_1") ?? null;
    ring2Ref.current = clonedTower.getObjectByName("Tower_Ring_2") ?? null;
    ring3Ref.current = clonedTower.getObjectByName("Tower_Ring_3") ?? null;

    // Merge Bridge spans + Chasm flanks + Skyline silhouettes + Beacon Pylons into minimal batches
    const placements: { object: THREE.Object3D; matrix: THREE.Matrix4 }[] = [];
    const dummy = new THREE.Object3D();

    if (span) {
      const count = Math.max(3, experience.length + 1);
      for (let i = 0; i < count; i++) {
        dummy.position.set(0, 0, -137.5 - i * 5.8);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        placements.push({ object: span, matrix: dummy.matrix.clone() });
      }
    }

    if (chasm) {
      const steps = compactInstances ? [-138, -146, -154] : [-136, -141, -146, -151, -156];
      steps.forEach((z, idx) => {
        dummy.position.set(-7.2, -1.6 - (idx % 2) * 0.8, z);
        dummy.rotation.set(0, idx * 0.8, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        placements.push({ object: chasm, matrix: dummy.matrix.clone() });

        dummy.position.set(7.4, -1.4 - ((idx + 1) % 2) * 0.9, z - 1.5);
        dummy.rotation.set(0, -idx * 0.7, 0);
        dummy.updateMatrix();
        placements.push({ object: chasm, matrix: dummy.matrix.clone() });
      });
    }

    const totalSky = compactInstances ? 9 : 18;
    const skyTemplates = [skyA, skyB, skyC];
    for (let i = 0; i < totalSky; i++) {
      const tpl = skyTemplates[i % 3];
      if (!tpl) continue;
      dummy.position.set((i - (totalSky - 1) * 0.5) * 10.5, -10.2, -182 - ((i * 7) % 18));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.1, 1 + (i % 3) * 0.32, 1.1);
      dummy.updateMatrix();
      placements.push({ object: tpl, matrix: dummy.matrix.clone() });
    }

    if (beacon) {
      SOCIALS.forEach((_, i) => {
        const ang = ((i + 0.5) / SOCIALS.length) * Math.PI - Math.PI * 0.5;
        dummy.position.set(Math.sin(ang) * 5.8, -0.45, -162 + Math.cos(ang) * 2.4);
        dummy.rotation.set(0, -ang, 0);
        dummy.scale.set(0.72, 0.72, 0.72);
        dummy.updateMatrix();
        placements.push({ object: beacon, matrix: dummy.matrix.clone() });
      });
    }

    return {
      mergedStaticBatches: mergePlacedObjects(placements),
      pylonTpl: pylon,
      towerScene: clonedTower,
    };
  }, [gltf.scene, compactInstances]);

  useEffect(() => {
    return () => {
      mergedStaticBatches.forEach((b) => b.geometry.dispose());
      disposeObject3D(towerScene);
    };
  }, [mergedStaticBatches, towerScene]);

  const sentinelRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.visible = activeChapterIdx >= 4;
    }
    if (reducedMotion || activeChapterIdx < 4) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    if (ring1Ref.current) ring1Ref.current.rotation.y += dt * 0.35;
    if (ring2Ref.current) ring2Ref.current.rotation.y -= dt * 0.48;
    if (ring3Ref.current) ring3Ref.current.rotation.y += dt * 0.62;
    if (sentinelRef.current) {
      sentinelRef.current.position.set(
        Math.sin(t * 0.55) * 2.3,
        1.75 + Math.sin(t * 1.4) * 0.22,
        -143.5 + Math.cos(t * 0.42) * 3.4,
      );
      sentinelRef.current.rotation.y = Math.atan2(Math.cos(t * 0.55), -Math.sin(t * 0.42));
    }
  });

  const towerActive = activeStationId === "signal-tower";

  return (
    <group ref={groupRef}>
      {/* Merged Bridge Spans, Chasm Flanks, Skylines & Social Beacons (<= 5 draw calls total) */}
      {mergedStaticBatches.map((b, idx) => (
        <mesh key={idx} geometry={b.geometry} material={b.material} frustumCulled={false} />
      ))}

      {/* Hidden Bridge Glyph */}
      <HiddenGlyphMesh
        position={[0, 2.8, -142.5]}
        reducedMotion={reducedMotion}
      />

      {/* Sentinel Drone patrolling across Long Bridge truss */}
      <group
        ref={sentinelRef}
        position={[1.8, 1.75, -143.5]}
      >
        <mesh>
          <boxGeometry args={[0.38, 0.11, 0.46]} />
          <meshStandardMaterial color="#121e34" metalness={0.82} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <boxGeometry args={[0.58, 0.03, 0.16]} />
          <meshStandardMaterial color="#cbd8eb" metalness={0.9} roughness={0.28} />
        </mesh>
        <mesh position={[0, -0.05, 0.18]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color="#5ec8ff" />
        </mesh>
      </group>

      {/* Experience Inscription Pylons (experience.length) */}
      {pylonTpl &&
        experience.map((exp, i) => (
          <InscriptionPylonUnit
            key={exp.id}
            index={i}
            template={pylonTpl}
            active={activeStationId === `span-${exp.id}`}
          />
        ))}

      {/* Signal Tower Spire + Rotating Rings */}
      <group position={[0, -0.5, -165]} scale={0.68}>
        <primitive object={towerScene} />
        <pointLight
          position={[0, 12, 3.5]}
          color="#5cc2ff"
          intensity={towerActive ? 7.8 : 4.0}
          distance={28}
          decay={2}
        />
      </group>
    </group>
  );
}
