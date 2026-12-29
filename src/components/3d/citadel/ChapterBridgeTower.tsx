import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { experience } from "../../../data/experience";
import { SOCIALS } from "../../../data/socials";
import { CHAPTER_PALETTE } from "../../../data/chapterPalette";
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
  reducedMotion: boolean;
  chapterVisible: boolean;
}

function InscriptionPylonUnit({
  index,
  template,
  active,
  reducedMotion,
  chapterVisible,
}: PylonUnitProps) {
  const z = -152 - index * 5.2;
  const side = index % 2 === 0 ? -1 : 1;
  const glowMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const pylonGroupRef = useRef<THREE.Group>(null);

  const pylonScene = useMemo(() => {
    const clone = cloneSubtreeUnique(template, CHAPTER_PALETTE.bridgeTower.accent);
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

  useFrame((state) => {
    const onScreen = chapterVisible && Math.abs(state.camera.position.z - z) < 14;
    if (!onScreen) return;

    const pulse = active && !reducedMotion
      ? 1 + Math.sin(state.clock.getElapsedTime() * ((Math.PI * 2) / 6)) * 0.045
      : 1;
    if (glowMatRef.current) {
      const targetIntensity = active ? 3.2 : 0.85;
      glowMatRef.current.emissiveIntensity = reducedMotion
        ? targetIntensity
        : THREE.MathUtils.lerp(glowMatRef.current.emissiveIntensity, targetIntensity * pulse, 0.1);
    }
    if (pylonGroupRef.current) {
      pylonGroupRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group ref={pylonGroupRef} position={[side * 2.1, -0.3, z]}>
      <primitive object={pylonScene} />
      {active && (
        <pointLight
          position={[0, 1.9, 1.1]}
          color={CHAPTER_PALETTE.bridgeTower.accent}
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

    const accent = CHAPTER_PALETTE.bridgeTower.accent;
    const clonedTower = towerSrc ? cloneSubtreeUnique(towerSrc, accent) : new THREE.Group();
    ring1Ref.current = clonedTower.getObjectByName("Tower_Ring_1") ?? null;
    ring2Ref.current = clonedTower.getObjectByName("Tower_Ring_2") ?? null;
    ring3Ref.current = clonedTower.getObjectByName("Tower_Ring_3") ?? null;

    // Merge Bridge spans + Chasm flanks + Skyline silhouettes + Beacon Pylons into minimal batches
    const placements: { object: THREE.Object3D; matrix: THREE.Matrix4 }[] = [];
    const dummy = new THREE.Object3D();

    if (span) {
      const count = Math.max(3, experience.length + 1);
      for (let i = 0; i < count; i++) {
        dummy.position.set(0, 0, -152.5 - i * 5.8);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        placements.push({ object: span, matrix: dummy.matrix.clone() });
      }
    }

    if (chasm) {
      const steps = compactInstances ? [-153, -161, -169] : [-151, -156, -161, -166, -171];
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
      dummy.position.set((i - (totalSky - 1) * 0.5) * 10.5, -10.2, -197 - ((i * 7) % 18));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.1, 1 + (i % 3) * 0.32, 1.1);
      dummy.updateMatrix();
      placements.push({ object: tpl, matrix: dummy.matrix.clone() });
    }

    if (beacon) {
      SOCIALS.forEach((_, i) => {
        const ang = ((i + 0.5) / SOCIALS.length) * Math.PI - Math.PI * 0.5;
        dummy.position.set(Math.sin(ang) * 5.8, -0.45, -177 + Math.cos(ang) * 2.4);
        dummy.rotation.set(0, -ang, 0);
        dummy.scale.set(0.72, 0.72, 0.72);
        dummy.updateMatrix();
        placements.push({ object: beacon, matrix: dummy.matrix.clone() });
      });
    }

    return {
      mergedStaticBatches: mergePlacedObjects(placements, accent),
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

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.visible = activeChapterIdx >= 5;
    }
    if (reducedMotion || activeChapterIdx < 6) return;
    const t = state.clock.getElapsedTime();
    const bridgeVisible = Math.abs(state.camera.position.z + 158.5) < 26;
    const towerVisible = Math.abs(state.camera.position.z + 180) < 30;
    if (towerVisible && ring1Ref.current) ring1Ref.current.rotation.y = t * ((Math.PI * 2) / 6);
    if (towerVisible && ring2Ref.current) ring2Ref.current.rotation.y = -t * ((Math.PI * 2) / 7);
    if (towerVisible && ring3Ref.current) ring3Ref.current.rotation.y = t * ((Math.PI * 2) / 8);
    if (bridgeVisible && sentinelRef.current) {
      const cycle = t * ((Math.PI * 2) / 6);
      sentinelRef.current.position.set(
        Math.sin(cycle) * 2.6,
        1.75 + Math.sin(cycle * 2) * 0.3,
        -158.5 + Math.cos(cycle) * 3.8,
      );
      sentinelRef.current.rotation.y = Math.atan2(Math.cos(cycle), -Math.sin(cycle));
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
        position={[0, 2.8, -157.5]}
        reducedMotion={reducedMotion}
      />

      {/* Sentinel Drone patrolling across Long Bridge truss */}
      <group
        ref={sentinelRef}
        position={[1.8, 1.75, -158.5]}
      >
        <mesh>
          <boxGeometry args={[0.38, 0.11, 0.46]} />
          <meshStandardMaterial color="#24334d" metalness={0.32} roughness={0.52} />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <boxGeometry args={[0.58, 0.03, 0.16]} />
          <meshStandardMaterial color="#dce8f8" metalness={0.62} roughness={0.38} />
        </mesh>
        <mesh position={[0, -0.05, 0.18]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color={CHAPTER_PALETTE.bridgeTower.accent} />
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
            reducedMotion={reducedMotion}
            chapterVisible={activeChapterIdx >= 6}
          />
        ))}

      {/* Signal Tower Spire + Rotating Rings */}
      <group position={[0, -0.5, -180]} scale={[0.68, 0.918, 0.68]}>
        <primitive object={towerScene} />
        <pointLight
          position={[0, 12, 3.5]}
          color={CHAPTER_PALETTE.bridgeTower.accent}
          intensity={towerActive ? 7.8 : 4.0}
          distance={28}
          decay={2}
        />
      </group>
    </group>
  );
}
