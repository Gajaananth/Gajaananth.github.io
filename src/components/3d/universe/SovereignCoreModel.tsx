import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import VolumetricAura from "./VolumetricAura";
import { universeState } from "./universeState";

const CORE_URL = "/models/sovereign-core.glb";

interface SovereignCoreModelProps {
  position?: [number, number, number];
  scale?: number;
  reducedMotion?: boolean;
}

export default function SovereignCoreModel({
  position = [0, 0, 0],
  scale = 1,
  reducedMotion = false,
}: SovereignCoreModelProps) {
  const gltf = useGLTF(CORE_URL);
  const rootRef = useRef<THREE.Group>(null);
  const coreHeartRef = useRef<THREE.Object3D | null>(null);
  const coreShellRef = useRef<THREE.Object3D | null>(null);
  const collarRef = useRef<THREE.Object3D | null>(null);
  const gimbalInnerRef = useRef<THREE.Object3D | null>(null);
  const gimbalMidRef = useRef<THREE.Object3D | null>(null);
  const gimbalOuterRef = useRef<THREE.Object3D | null>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    coreHeartRef.current = clone.getObjectByName("Core_Heart") ?? null;
    coreShellRef.current = clone.getObjectByName("Core_Crystal") ?? null;
    collarRef.current = clone.getObjectByName("Core_Energy_Collar") ?? null;
    gimbalInnerRef.current = clone.getObjectByName("Gimbal_Inner") ?? null;
    gimbalMidRef.current = clone.getObjectByName("Gimbal_Mid") ?? null;
    gimbalOuterRef.current = clone.getObjectByName("Gimbal_Outer") ?? null;

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        child.material = child.material.clone();
        child.material.envMapIntensity = 1.45;
        if (child.name === "Core_Heart" || child.name === "Core_Energy_Collar") {
          child.material.toneMapped = false;
        }
      }
    });
    return clone;
  }, [gltf.scene]);

  useFrame((state, delta) => {
    const dt = reducedMotion ? 0 : Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const hoverBoost = universeState.coreHovered ? 1.85 : 1.0;

    if (rootRef.current && !reducedMotion) {
      rootRef.current.position.y = position[1] + Math.sin(t * 0.55) * 0.16;
      rootRef.current.rotation.y += dt * 0.08 * hoverBoost;
    }

    if (coreHeartRef.current && !reducedMotion) {
      coreHeartRef.current.rotation.y -= dt * 0.45 * hoverBoost;
      const pulse = 1 + Math.sin(t * 1.8) * 0.04;
      coreHeartRef.current.scale.setScalar(pulse);
    }

    if (coreShellRef.current && !reducedMotion) {
      coreShellRef.current.rotation.z += dt * 0.12;
    }

    if (collarRef.current && !reducedMotion) {
      collarRef.current.rotation.z -= dt * 0.35 * hoverBoost;
    }

    if (gimbalInnerRef.current && !reducedMotion) {
      gimbalInnerRef.current.rotation.z += dt * 0.24 * hoverBoost;
      gimbalInnerRef.current.rotation.x += dt * 0.08;
    }

    if (gimbalMidRef.current && !reducedMotion) {
      gimbalMidRef.current.rotation.y -= dt * 0.16 * hoverBoost;
      gimbalMidRef.current.rotation.z -= dt * 0.09;
    }

    if (gimbalOuterRef.current && !reducedMotion) {
      gimbalOuterRef.current.rotation.x += dt * 0.09 * hoverBoost;
      gimbalOuterRef.current.rotation.y += dt * 0.11 * hoverBoost;
    }

    if (lightRef.current) {
      const targetIntensity = universeState.coreHovered ? 8.5 : 5.2 + Math.sin(t * 1.4) * 0.7;
      lightRef.current.intensity = THREE.MathUtils.lerp(lightRef.current.intensity, targetIntensity, 0.08);
    }
  });

  return (
    <group
      ref={rootRef}
      position={position}
      scale={scale}
      onPointerOver={() => {
        universeState.coreHovered = true;
      }}
      onPointerOut={() => {
        universeState.coreHovered = false;
      }}
    >
      <primitive object={clonedScene} />
      <pointLight ref={lightRef} color="#3b9eff" intensity={5.2} distance={14} decay={2} />
      <VolumetricAura position={[0, 0, -0.4]} scale={6.8} intensity={0.62} reducedMotion={reducedMotion} />
    </group>
  );
}

useGLTF.preload(CORE_URL);
