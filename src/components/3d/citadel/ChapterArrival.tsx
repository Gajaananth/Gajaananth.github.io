import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { cloneSubtreeUnique, disposeObject3D, getBundleUrl } from "./citadelBundles";

interface ChapterArrivalProps {
  lod: "high" | "low";
  reducedMotion: boolean;
}

export default function ChapterArrival({ lod, reducedMotion }: ChapterArrivalProps) {
  const gltf = useGLTF(getBundleUrl("core-arrival", lod));

  const coreGroupRef = useRef<THREE.Group>(null);
  const ringInnerRef = useRef<THREE.Object3D | null>(null);
  const ringMidRef = useRef<THREE.Object3D | null>(null);
  const ringOuterRef = useRef<THREE.Object3D | null>(null);
  const orbitalRef = useRef<THREE.Object3D | null>(null);
  const heartGlowRef = useRef<THREE.Object3D | null>(null);
  const heartMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const { coreScene, platformScene, gateScene } = useMemo(() => {
    const coreSrc = gltf.scene.getObjectByName("Asset_Core");
    const platSrc = gltf.scene.getObjectByName("Asset_ArrivalPlatform");
    const gateSrc = gltf.scene.getObjectByName("Asset_ChapterGate");

    const core = coreSrc ? cloneSubtreeUnique(coreSrc) : new THREE.Group();
    const plat = platSrc ? cloneSubtreeUnique(platSrc) : new THREE.Group();
    const gate = gateSrc ? cloneSubtreeUnique(gateSrc) : new THREE.Group();

    ringInnerRef.current = core.getObjectByName("Core_Ring_Inner") ?? null;
    ringMidRef.current = core.getObjectByName("Core_Ring_Mid") ?? null;
    ringOuterRef.current = core.getObjectByName("Core_Ring_Outer") ?? null;
    orbitalRef.current = core.getObjectByName("Core_Orbital_Notched") ?? null;
    heartGlowRef.current = core.getObjectByName("Core_Heart_Glow") ?? null;
    heartMatRef.current = null;
    if (heartGlowRef.current) {
      heartGlowRef.current.traverse((ch) => {
        if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial) {
          heartMatRef.current = ch.material;
        }
      });
    }

    return { coreScene: core, platformScene: plat, gateScene: gate };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      disposeObject3D(coreScene);
      disposeObject3D(platformScene);
      disposeObject3D(gateScene);
    };
  }, [coreScene, platformScene, gateScene]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (ringInnerRef.current) ringInnerRef.current.rotation.z += dt * 0.28;
    if (ringMidRef.current) ringMidRef.current.rotation.y -= dt * 0.2;
    if (ringOuterRef.current) ringOuterRef.current.rotation.x += dt * 0.14;
    if (orbitalRef.current) orbitalRef.current.rotation.z -= dt * 0.1;

    if (coreGroupRef.current) {
      coreGroupRef.current.position.y = 0.5 + Math.sin(t * 0.72) * 0.1;
    }

    // Two-beat cardiac heartbeat pulse on obsidian heart core
    const beatCycle = (t * 0.78) % 1;
    const beatA = Math.exp(-Math.pow((beatCycle - 0.12) * 14, 2));
    const beatB = 0.65 * Math.exp(-Math.pow((beatCycle - 0.28) * 14, 2));
    const pulse = beatA + beatB;
    if (heartGlowRef.current) {
      heartGlowRef.current.scale.setScalar(1 + pulse * 0.085);
    }
    if (heartMatRef.current) {
      heartMatRef.current.emissiveIntensity = 1.65 + pulse * 1.45;
    }
  });

  return (
    <group>
      {/* Signature Core Armillary (Z: 0) */}
      <group ref={coreGroupRef} position={[0, 0.5, 0]} scale={0.78}>
        <primitive object={coreScene} />
        <pointLight color="#3f9cff" intensity={4.8} distance={16} decay={2} />
      </group>

      {/* Arrival Dais Platform */}
      <group position={[0, -0.45, 0]}>
        <primitive object={platformScene} />
      </group>

      {/* Hero -> Archive Transition Gate (Z: -6.5) */}
      <group position={[0, -0.55, -6.5]}>
        <primitive object={gateScene} />
      </group>
    </group>
  );
}
