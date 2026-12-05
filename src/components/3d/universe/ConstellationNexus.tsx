import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { skillCategories } from "../../../data/skills";
import { universeState } from "./universeState";

interface ConstellationNode {
  position: THREE.Vector3;
  categoryId: string;
  color: string;
}

/**
 * Interconnected 3D constellation positioned in the Skills sector (-Z = 24)
 * of the coherent universe. Reacts live when the visitor hovers or focuses
 * skill categories in the Skills section.
 */
export default function ConstellationNexus({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const targetScaleVec = useMemo(() => new THREE.Vector3(), []);

  const { nodes, edges } = useMemo(() => {
    const pts: ConstellationNode[] = [];
    const segs: { points: [THREE.Vector3, THREE.Vector3]; categoryId: string; color: string }[] = [];

    skillCategories.forEach((cat, ci) => {
      const clusterAngle = (ci / skillCategories.length) * Math.PI * 2 + 0.4;
      const cx = Math.cos(clusterAngle) * 2.5;
      const cy = Math.sin(clusterAngle * 1.5) * 0.9;
      const cz = Math.sin(clusterAngle) * 2.2;

      const clusterPts: THREE.Vector3[] = [];
      cat.items.forEach((_, ii) => {
        const a = (ii / cat.items.length) * Math.PI * 2;
        const p = new THREE.Vector3(
          cx + Math.cos(a) * 0.85,
          cy + (ii - (cat.items.length - 1) / 2) * 0.42,
          cz + Math.sin(a) * 0.85,
        );
        pts.push({ position: p, categoryId: cat.id, color: cat.color });
        clusterPts.push(p);
      });

      for (let i = 0; i < clusterPts.length; i++) {
        segs.push({
          points: [clusterPts[i], clusterPts[(i + 1) % clusterPts.length]],
          categoryId: cat.id,
          color: cat.color,
        });
      }
      // Link cluster center toward nexus origin
      segs.push({
        points: [clusterPts[0], new THREE.Vector3(0, 0, 0)],
        categoryId: cat.id,
        color: "#4a8fe7",
      });
    });

    return { nodes: pts, edges: segs };
  }, []);

  useFrame((state, delta) => {
    const activeCat = universeState.hoveredSkillCategory;
    const t = state.clock.getElapsedTime();

    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y += Math.min(delta, 0.05) * (activeCat ? 0.12 : 0.045);
      groupRef.current.position.y = 0.6 + Math.sin(t * 0.38) * 0.14;
    }

    meshRefs.current.forEach((mesh, i) => {
      const node = nodes[i];
      if (!mesh || !node) return;
      const isSelected = activeCat === node.categoryId;
      const isDimmed = activeCat !== null && !isSelected;
      const targetScale = isSelected ? 1.75 : isDimmed ? 0.65 : 1.0;
      targetScaleVec.setScalar(targetScale);
      mesh.scale.lerp(targetScaleVec, 0.12);
    });
  });

  return (
    <group ref={groupRef} position={[-0.6, 0.6, -24.5]}>
      {/* Central metallic nexus octahedron */}
      <mesh>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial color="#b8c9e0" metalness={0.95} roughness={0.18} envMapIntensity={1.6} />
      </mesh>

      {edges.map((edge, idx) => (
        <Line
          key={idx}
          points={edge.points}
          color={edge.color}
          lineWidth={1}
          transparent
          opacity={0.32}
        />
      ))}

      {nodes.map((n, idx) => (
        <mesh
          key={idx}
          position={n.position}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
        >
          <octahedronGeometry args={[0.11, 0]} />
          <meshStandardMaterial
            color={n.color}
            emissive={n.color}
            emissiveIntensity={1.4}
            metalness={0.35}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
