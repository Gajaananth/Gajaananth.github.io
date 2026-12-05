import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { experience } from "../../../data/experience";
import { SOCIALS } from "../../../data/socials";
import {
  cloneSubtreeUnique,
  disposeObject3D,
  extractAssetPrimitives,
  getBundleUrl,
} from "./citadelBundles";
import { InstancedPrimitives, type InstanceTransform } from "./InstancedPrimitives";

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
        active ? 2.6 : 0.75,
        0.1,
      );
    }
  });

  return (
    <group position={[side * 2.1, -0.3, z]}>
      <primitive object={pylonScene} />
      {active && (
        <pointLight
          position={[0, 1.8, 0.8]}
          color="#4ea8ff"
          intensity={3.0}
          distance={7}
          decay={2}
        />
      )}
    </group>
  );
}

interface ChapterBridgeTowerProps {
  lod: "high" | "low";
  activeStationId: string;
  reducedMotion: boolean;
}

export default function ChapterBridgeTower({
  lod,
  activeStationId,
  reducedMotion,
}: ChapterBridgeTowerProps) {
  const gltf = useGLTF(getBundleUrl("bridge-tower", lod));
  const isLow = lod === "low";

  const ring1Ref = useRef<THREE.Object3D | null>(null);
  const ring2Ref = useRef<THREE.Object3D | null>(null);
  const ring3Ref = useRef<THREE.Object3D | null>(null);

  const {
    spanPrims,
    pylonTpl,
    chasmPrims,
    skylineAPrims,
    skylineBPrims,
    skylineCPrims,
    beaconPrims,
    towerScene,
  } = useMemo(() => {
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

    return {
      spanPrims: span ? extractAssetPrimitives(span) : [],
      pylonTpl: pylon,
      chasmPrims: chasm ? extractAssetPrimitives(chasm) : [],
      skylineAPrims: skyA ? extractAssetPrimitives(skyA) : [],
      skylineBPrims: skyB ? extractAssetPrimitives(skyB) : [],
      skylineCPrims: skyC ? extractAssetPrimitives(skyC) : [],
      beaconPrims: beacon ? extractAssetPrimitives(beacon) : [],
      towerScene: clonedTower,
    };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      disposeObject3D(towerScene);
    };
  }, [towerScene]);

  // Spans along Long Bridge (proportional to experience spans covering -135..-155)
  const spanTransforms = useMemo<InstanceTransform[]>(() => {
    const count = Math.max(3, experience.length + 1);
    return Array.from({ length: count }, (_, i) => ({
      position: [0, 0, -137.5 - i * 5.8],
    }));
  }, []);

  const chasmTransforms = useMemo<InstanceTransform[]>(() => {
    const steps = isLow ? [-138, -146, -154] : [-136, -141, -146, -151, -156];
    const list: InstanceTransform[] = [];
    steps.forEach((z, idx) => {
      list.push({ position: [-7.2, -1.6 - (idx % 2) * 0.8, z], rotation: [0, idx * 0.8, 0] });
      list.push({ position: [7.4, -1.4 - ((idx + 1) % 2) * 0.9, z - 1.5], rotation: [0, -idx * 0.7, 0] });
    });
    return list;
  }, [isLow]);

  const { skyATr, skyBTr, skyCTr } = useMemo(() => {
    const total = isLow ? 9 : 18;
    const a: InstanceTransform[] = [];
    const b: InstanceTransform[] = [];
    const c: InstanceTransform[] = [];
    for (let i = 0; i < total; i++) {
      const tr: InstanceTransform = {
        position: [(i - (total - 1) * 0.5) * 10.5, -12, -182 - ((i * 7) % 18)],
        scale: [1.1, 1 + (i % 3) * 0.32, 1.1],
      };
      if (i % 3 === 0) a.push(tr);
      else if (i % 3 === 1) b.push(tr);
      else c.push(tr);
    }
    return { skyATr: a, skyBTr: b, skyCTr: c };
  }, [isLow]);

  const beaconTransforms = useMemo<InstanceTransform[]>(() => {
    return SOCIALS.map((_, i) => {
      const ang = ((i + 0.5) / SOCIALS.length) * Math.PI - Math.PI * 0.5;
      return {
        position: [Math.sin(ang) * 5.8, -0.45, -162 + Math.cos(ang) * 2.4],
        rotation: [0, -ang, 0],
        scale: 0.72,
      };
    });
  }, []);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    if (ring1Ref.current) ring1Ref.current.rotation.y += dt * 0.35;
    if (ring2Ref.current) ring2Ref.current.rotation.y -= dt * 0.48;
    if (ring3Ref.current) ring3Ref.current.rotation.y += dt * 0.62;
  });

  const towerActive = activeStationId === "signal-tower";

  return (
    <group>
      {/* Bridge Spans + Chasm Flanks */}
      <InstancedPrimitives primitives={spanPrims} transforms={spanTransforms} />
      <InstancedPrimitives primitives={chasmPrims} transforms={chasmTransforms} />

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

      {/* Distant Skyline Silhouettes */}
      <InstancedPrimitives primitives={skylineAPrims} transforms={skyATr} />
      <InstancedPrimitives primitives={skylineBPrims} transforms={skyBTr} />
      <InstancedPrimitives primitives={skylineCPrims} transforms={skyCTr} />

      {/* Signal Tower Spire + Rotating Rings + SOCIALS.length Beacons */}
      <group position={[0, -0.5, -165]} scale={0.68}>
        <primitive object={towerScene} />
        <pointLight
          position={[0, 12, 3]}
          color="#4ea8ff"
          intensity={towerActive ? 6.2 : 3.2}
          distance={26}
          decay={2}
        />
      </group>
      <InstancedPrimitives primitives={beaconPrims} transforms={beaconTransforms} />
    </group>
  );
}
