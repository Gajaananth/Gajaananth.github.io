import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface HiddenGlyphMeshProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  reducedMotion?: boolean;
}

export function HiddenGlyphMesh({
  position,
  rotation = [0, 0, 0],
  reducedMotion = false,
}: HiddenGlyphMeshProps) {
  const [hovered, setHovered] = useState(false);
  const [found, setFound] = useState(false);
  const coreRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (coreRef.current && !reducedMotion) {
      coreRef.current.rotation.y += dt * (hovered ? 1.8 : 0.45);
      coreRef.current.position.y = Math.sin(state.clock.getElapsedTime() * 1.6) * 0.03;
    }
    if (matRef.current) {
      const target = hovered ? 3.2 : found ? 1.65 : 0.72;
      matRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        matRef.current.emissiveIntensity,
        target,
        0.12,
      );
    }
  });

  const activate = () => {
    setFound(true);
  };

  return (
    <group position={position} rotation={rotation}>
      <mesh
        ref={coreRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          activate();
        }}
        onPointerOut={() => setHovered(false)}
        onClick={(e) => {
          e.stopPropagation();
          activate();
        }}
      >
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial
          ref={matRef}
          color="#5ec4ff"
          emissive="#3fa4ff"
          emissiveIntensity={0.72}
          metalness={0.35}
          roughness={0.22}
        />
      </mesh>
    </group>
  );
}
