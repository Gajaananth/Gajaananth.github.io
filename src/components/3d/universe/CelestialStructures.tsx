import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import VolumetricAura from "./VolumetricAura";
import { universeState } from "./universeState";

const MONOLITHS_URL = "/models/obsidian-monoliths.glb";
const CELESTIAL_URL = "/models/celestial-ring-world.glb";
const RELAY_URL = "/models/relay-satellite.glb";

interface MonolithPlacement {
  kind: "Monolith_Spire" | "Monolith_Arch" | "Monolith_Slab";
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  bobSpeed: number;
  bobPhase: number;
}

const MONOLITH_PLACEMENTS: MonolithPlacement[] = [
  // About corridor framing
  { kind: "Monolith_Spire", position: [-5.6, -0.4, -3.2], rotation: [0.1, 0.45, -0.06], scale: 1.05, bobSpeed: 0.42, bobPhase: 0.2 },
  { kind: "Monolith_Slab", position: [5.4, 1.9, -4.6], rotation: [0.35, -0.4, 0.18], scale: 1.15, bobSpeed: 0.35, bobPhase: 1.3 },
  // Experience astral gateway
  { kind: "Monolith_Arch", position: [-1.4, -0.2, -10.8], rotation: [0.04, 0.28, 0.0], scale: 1.38, bobSpeed: 0.28, bobPhase: 2.1 },
  { kind: "Monolith_Spire", position: [6.2, -1.2, -12.5], rotation: [-0.08, -0.52, 0.05], scale: 1.25, bobSpeed: 0.38, bobPhase: 3.0 },
  // Projects monolith gallery
  { kind: "Monolith_Slab", position: [-6.0, 2.2, -18.0], rotation: [0.28, 0.55, -0.14], scale: 1.4, bobSpeed: 0.32, bobPhase: 4.1 },
  { kind: "Monolith_Spire", position: [5.8, 0.4, -20.5], rotation: [0.06, -0.35, -0.08], scale: 1.32, bobSpeed: 0.4, bobPhase: 0.9 },
  // Skills & Badges horizon arches
  { kind: "Monolith_Arch", position: [2.2, 0.6, -28.0], rotation: [-0.05, -0.32, 0.04], scale: 1.45, bobSpeed: 0.25, bobPhase: 1.8 },
  { kind: "Monolith_Spire", position: [-5.4, -0.8, -33.0], rotation: [0.12, 0.4, 0.06], scale: 1.18, bobSpeed: 0.34, bobPhase: 2.7 },
  // Contact sanctuary quiet sentinels
  { kind: "Monolith_Slab", position: [4.2, -1.5, -36.5], rotation: [0.22, -0.48, -0.1], scale: 1.1, bobSpeed: 0.26, bobPhase: 3.8 },
];

export default function CelestialStructures({
  isMobile = false,
  reducedMotion = false,
}: {
  isMobile?: boolean;
  reducedMotion?: boolean;
}) {
  const monolithsGltf = useGLTF(MONOLITHS_URL);
  const celestialGltf = useGLTF(CELESTIAL_URL);
  const relayGltf = useGLTF(RELAY_URL);

  const planetGroupRef = useRef<THREE.Group>(null);
  const ringInnerRef = useRef<THREE.Object3D | null>(null);
  const ringOuterRef = useRef<THREE.Object3D | null>(null);
  const monolithRefs = useRef<(THREE.Group | null)[]>([]);
  const relayBodyMeshRef = useRef<THREE.InstancedMesh>(null);
  const relayCoreMeshRef = useRef<THREE.InstancedMesh>(null);

  // Clone each placed monolith from its named root object in obsidian-monoliths.glb
  const monolithInstances = useMemo(() => {
    const activePlacements = isMobile ? MONOLITH_PLACEMENTS.slice(0, 6) : MONOLITH_PLACEMENTS;
    return activePlacements.map((cfg) => {
      const source = monolithsGltf.scene.getObjectByName(cfg.kind);
      const clone = source ? source.clone(true) : new THREE.Group();
      clone.position.set(0, 0, 0);
      clone.rotation.set(0, 0, 0);
      clone.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          child.material = child.material.clone();
          child.material.envMapIntensity = 1.35;
          if (child.name.includes("Energy")) {
            child.material.toneMapped = false;
          }
        }
      });
      return { cfg, object: clone };
    });
  }, [monolithsGltf.scene, isMobile]);

  // Clone distant celestial ring world
  const celestialScene = useMemo(() => {
    const clone = celestialGltf.scene.clone(true);
    ringInnerRef.current = clone.getObjectByName("Planet_Ring_Inner") ?? null;
    ringOuterRef.current = clone.getObjectByName("Planet_Ring_Outer") ?? null;
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        child.material = child.material.clone();
        child.material.envMapIntensity = 1.4;
        if (child.name === "Planet_Energy_Band") {
          child.material.toneMapped = false;
        }
      }
    });
    return clone;
  }, [celestialGltf.scene]);

  // Extract geometry & material from RelaySatellite for GPU instancing
  const relayAssets = useMemo(() => {
    const bodyObj = relayGltf.scene.getObjectByName("Relay_Body") as THREE.Mesh | undefined;
    const coreObj = relayGltf.scene.getObjectByName("Relay_Core") as THREE.Mesh | undefined;
    const bodyMat =
      bodyObj?.material instanceof THREE.MeshStandardMaterial
        ? bodyObj.material.clone()
        : new THREE.MeshStandardMaterial({ color: "#b8c6dc", metalness: 0.94, roughness: 0.18 });
    bodyMat.envMapIntensity = 1.5;

    const coreMat =
      coreObj?.material instanceof THREE.MeshStandardMaterial
        ? coreObj.material.clone()
        : new THREE.MeshStandardMaterial({ color: "#3b9eff", emissive: "#3b9eff", emissiveIntensity: 3.0 });
    coreMat.toneMapped = false;

    return {
      bodyGeo: bodyObj?.geometry ?? new THREE.ConeGeometry(0.18, 0.5, 6),
      coreGeo: coreObj?.geometry ?? new THREE.SphereGeometry(0.08, 8, 8),
      bodyMat,
      coreMat,
    };
  }, [relayGltf.scene]);

  const relayCount = isMobile ? 14 : 32;
  const relayOrbitDefs = useMemo(() => {
    return Array.from({ length: relayCount }, (_, i) => {
      const zCenter = -4 - (i / relayCount) * 34;
      const radius = 5.2 + (i % 5) * 2.1;
      const angle = i * 2.39996;
      const yOffset = ((i % 7) - 3) * 1.15;
      const speed = 0.08 + (i % 4) * 0.035;
      const scale = 0.42 + (i % 3) * 0.16;
      return { zCenter, radius, angle, yOffset, speed, scale };
    });
  }, [relayCount]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const coreOffsetMatrix = useMemo(() => new THREE.Matrix4().makeTranslation(0, -0.28, 0), []);
  const tempCoreMatrix = useMemo(() => new THREE.Matrix4(), []);

  useEffect(() => {
    // Initialize instanced matrices immediately so reducedMotion renders cleanly on frame 1
    if (!relayBodyMeshRef.current || !relayCoreMeshRef.current) return;
    relayOrbitDefs.forEach((def, i) => {
      dummy.position.set(
        Math.cos(def.angle) * def.radius,
        def.yOffset,
        def.zCenter + Math.sin(def.angle) * (def.radius * 0.35),
      );
      dummy.rotation.set(0.3, def.angle, 0.15);
      dummy.scale.setScalar(def.scale);
      dummy.updateMatrix();
      relayBodyMeshRef.current!.setMatrixAt(i, dummy.matrix);
      tempCoreMatrix.multiplyMatrices(dummy.matrix, coreOffsetMatrix);
      relayCoreMeshRef.current!.setMatrixAt(i, tempCoreMatrix);
    });
    relayBodyMeshRef.current.instanceMatrix.needsUpdate = true;
    relayCoreMeshRef.current.instanceMatrix.needsUpdate = true;
  }, [relayOrbitDefs, dummy, coreOffsetMatrix, tempCoreMatrix]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (planetGroupRef.current) {
      planetGroupRef.current.rotation.y += dt * 0.025;
    }
    if (ringInnerRef.current) {
      ringInnerRef.current.rotation.z += dt * 0.06;
    }
    if (ringOuterRef.current) {
      ringOuterRef.current.rotation.z -= dt * 0.035;
    }

    monolithInstances.forEach((item, idx) => {
      const grp = monolithRefs.current[idx];
      if (!grp) return;
      grp.position.y = item.cfg.position[1] + Math.sin(t * item.cfg.bobSpeed + item.cfg.bobPhase) * 0.22;
      grp.rotation.y = item.cfg.rotation[1] + Math.sin(t * 0.15 + item.cfg.bobPhase) * 0.05;
    });

    if (relayBodyMeshRef.current && relayCoreMeshRef.current) {
      const skillBoost = universeState.hoveredSkillCategory ? 1.7 : 1.0;
      relayOrbitDefs.forEach((def, i) => {
        const a = def.angle + t * def.speed * skillBoost;
        dummy.position.set(
          Math.cos(a) * def.radius,
          def.yOffset + Math.sin(t * 0.5 + i) * 0.18,
          def.zCenter + Math.sin(a) * (def.radius * 0.35),
        );
        dummy.rotation.set(t * 0.2 + i, a, 0.2);
        dummy.scale.setScalar(def.scale);
        dummy.updateMatrix();
        relayBodyMeshRef.current!.setMatrixAt(i, dummy.matrix);
        tempCoreMatrix.multiplyMatrices(dummy.matrix, coreOffsetMatrix);
        relayCoreMeshRef.current!.setMatrixAt(i, tempCoreMatrix);
      });
      relayBodyMeshRef.current.instanceMatrix.needsUpdate = true;
      relayCoreMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Distant Celestial Ring World anchoring the far horizon */}
      <group ref={planetGroupRef} position={[4.2, 2.6, -44]} scale={2.55}>
        <primitive object={celestialScene} />
        <VolumetricAura
          position={[0, 0, -1.5]}
          scale={11.5}
          colorInner="#5cb3ff"
          colorOuter="#0a245c"
          intensity={0.48}
          reducedMotion={reducedMotion}
        />
      </group>

      {/* Architectural Obsidian Monoliths along the dimensional corridor */}
      {monolithInstances.map((item, idx) => (
        <group
          key={`${item.cfg.kind}-${idx}`}
          ref={(el) => {
            monolithRefs.current[idx] = el;
          }}
          position={item.cfg.position}
          rotation={item.cfg.rotation}
          scale={item.cfg.scale}
        >
          <primitive object={item.object} />
        </group>
      ))}

      {/* Instanced Relay Satellites */}
      <instancedMesh
        ref={relayBodyMeshRef}
        args={[relayAssets.bodyGeo, relayAssets.bodyMat, relayCount]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={relayCoreMeshRef}
        args={[relayAssets.coreGeo, relayAssets.coreMat, relayCount]}
        frustumCulled={false}
      />
    </group>
  );
}

useGLTF.preload(MONOLITHS_URL);
useGLTF.preload(CELESTIAL_URL);
useGLTF.preload(RELAY_URL);
