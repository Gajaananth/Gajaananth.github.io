import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CHAPTER_PALETTE } from "../../../data/chapterPalette";

const ACHIEVEMENT_ZS = [-134, -138.5, -143];
const TAU = Math.PI * 2;

type AchievementKind = "trophy" | "agent-core" | "builder-fan";

interface AchievementModelProps {
  index: number;
  x: number;
  kind: AchievementKind;
  active: boolean;
  chapterActive: boolean;
  reducedMotion: boolean;
}

function AchievementModel({
  index,
  x,
  kind,
  active,
  chapterActive,
  reducedMotion,
}: AchievementModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const plinthRef = useRef<THREE.Group>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const bladeRefs = useRef<(THREE.Group | null)[]>([]);
  const pulseRefs = useRef<(THREE.Mesh | null)[]>([]);
  const z = ACHIEVEMENT_ZS[index];

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root || !chapterActive || Math.abs(state.camera.position.z - z) > 13) {
      return;
    }

    if (!active) {
      root.position.y = THREE.MathUtils.damp(root.position.y, 0, 7, delta);
      if (spinRef.current) {
        spinRef.current.rotation.y = THREE.MathUtils.damp(spinRef.current.rotation.y, 0, 7, delta);
        spinRef.current.rotation.z = THREE.MathUtils.damp(spinRef.current.rotation.z, 0, 7, delta);
      }
      if (plinthRef.current) {
        plinthRef.current.rotation.y = THREE.MathUtils.damp(plinthRef.current.rotation.y, 0, 7, delta);
      }
      bladeRefs.current.forEach((blade, bladeIndex) => {
        if (blade) {
          blade.rotation.z = THREE.MathUtils.damp(
            blade.rotation.z,
            (bladeIndex - 2) * 0.07,
            7,
            delta,
          );
        }
      });
      pulseRefs.current.forEach((pulse) => {
        if (pulse) pulse.visible = false;
      });
      return;
    }

    if (reducedMotion) {
      root.position.y = 0.22;
      if (spinRef.current) spinRef.current.rotation.set(0, 0, 0);
      if (plinthRef.current) plinthRef.current.rotation.set(0, 0, 0);
      bladeRefs.current.forEach((blade, bladeIndex) => {
        if (blade) blade.rotation.z = (bladeIndex - 2) * 0.24;
      });
      pulseRefs.current.forEach((pulse) => {
        if (pulse) pulse.visible = false;
      });
      return;
    }

    const elapsed = state.clock.getElapsedTime();
    const phase = (elapsed * TAU) / 6;
    const dt = Math.min(delta, 0.05);
    root.position.y = THREE.MathUtils.damp(
      root.position.y,
      0.22 + Math.sin(phase) * 0.055,
      5,
      dt,
    );
    if (kind === "builder-fan") {
      if (spinRef.current) spinRef.current.rotation.z = phase;
    } else if (spinRef.current) {
      spinRef.current.rotation.y = phase;
    }
    if (plinthRef.current) plinthRef.current.rotation.y = phase;
    if (orbitRef.current) orbitRef.current.rotation.y = phase * 0.8;

    bladeRefs.current.forEach((blade, bladeIndex) => {
      if (blade) {
        const targetAngle = (bladeIndex - 2) * (0.24 + Math.sin(phase) * 0.025);
        blade.rotation.z = THREE.MathUtils.damp(blade.rotation.z, targetAngle, 4, dt);
      }
    });

    pulseRefs.current.forEach((pulse, pulseIndex) => {
      if (!pulse) return;
      pulse.visible = kind === "agent-core";
      if (!pulse.visible) return;
      const angle = (pulseIndex / 5) * TAU - Math.PI / 2;
      const progress = (elapsed * 0.42 + pulseIndex / 5) % 1;
      pulse.position.set(
        Math.cos(angle) * 1.15 * progress,
        1.0,
        Math.sin(angle) * 1.15 * progress,
      );
    });
  });

  const activeGlow = active ? 1.5 : 0.12;
  const accent = CHAPTER_PALETTE.achievements.accent;
  const rim = CHAPTER_PALETTE.achievements.rim;

  return (
    <group ref={rootRef} position={[x, 0, z]} visible={chapterActive}>
      <group ref={spinRef}>
        {kind === "trophy" && (
          <>
            <group ref={plinthRef} position={[0, 0.12, 0]}>
              <mesh>
                <cylinderGeometry args={[1.1, 1.18, 0.22, 24]} />
                <meshStandardMaterial
                  color="#17233a"
                  metalness={0.78}
                  roughness={0.28}
                  emissive={accent}
                  emissiveIntensity={activeGlow * 0.3}
                />
              </mesh>
              <mesh position={[0, 0.14, 0]}>
                <cylinderGeometry args={[0.8, 0.95, 0.1, 24]} />
                <meshStandardMaterial color="#52627b" metalness={0.82} roughness={0.24} />
              </mesh>
              <mesh position={[0, 0.28, 0]}>
                <cylinderGeometry args={[0.55, 0.55, 0.035, 24]} />
                <meshStandardMaterial color="#f0bd63" emissive="#ffc761" emissiveIntensity={activeGlow} />
              </mesh>
            </group>
            <group position={[0, 0.42, 0]}>
              <mesh position={[0, 0.66, 0]}>
                <cylinderGeometry args={[0.42, 0.2, 0.52, 16, 1, true]} />
                <meshStandardMaterial
                  color="#dca94f"
                  metalness={0.82}
                  roughness={0.22}
                  emissive="#f2ae3d"
                  emissiveIntensity={activeGlow}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {[-1, 1].map((side) => (
                <mesh
                  key={side}
                  position={[side * 0.43, 0.72, 0]}
                  rotation={[0, 0, side * Math.PI / 2]}
                >
                  <torusGeometry args={[0.2, 0.055, 8, 16, Math.PI]} />
                  <meshStandardMaterial color="#f2c56e" metalness={0.8} roughness={0.22} />
                </mesh>
              ))}
              <mesh position={[0, 0.28, 0]}>
                <cylinderGeometry args={[0.09, 0.14, 0.28, 12]} />
                <meshStandardMaterial color="#dca94f" metalness={0.82} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.29, 0.36, 0.12, 12]} />
                <meshStandardMaterial color="#dca94f" metalness={0.82} roughness={0.22} />
              </mesh>
              <mesh position={[0, 1.0, 0]}>
                <octahedronGeometry args={[0.16, 0]} />
                <meshStandardMaterial color="#fff0b0" emissive="#ffc761" emissiveIntensity={activeGlow} />
              </mesh>
            </group>
            <group ref={orbitRef} position={[0, 1.25, 0]}>
              {[-1, 0, 1].map((side) => (
                <mesh key={side} position={[side * 1.25, side === 0 ? 0.18 : 0, 0]}>
                  <boxGeometry args={[0.25, 0.25, 0.25]} />
                  <meshStandardMaterial
                    color={side === 0 ? "#66d9ff" : "#b5a0ff"}
                    emissive={side === 0 ? "#66d9ff" : "#b5a0ff"}
                    emissiveIntensity={activeGlow}
                    metalness={0.48}
                    roughness={0.25}
                  />
                </mesh>
              ))}
            </group>
          </>
        )}

        {kind === "agent-core" && (
          <group position={[0, 1.0, 0]}>
            <mesh>
              <sphereGeometry args={[0.52, 20, 16]} />
              <meshStandardMaterial
                color="#1a4c7a"
                emissive={accent}
                emissiveIntensity={activeGlow}
                metalness={0.52}
                roughness={0.22}
              />
            </mesh>
            <mesh>
              <torusGeometry args={[0.77, 0.035, 8, 40]} />
              <meshStandardMaterial color={rim} emissive={accent} emissiveIntensity={activeGlow} />
            </mesh>
            {Array.from({ length: 5 }, (_, nodeIndex) => {
              const angle = (nodeIndex / 5) * TAU - Math.PI / 2;
              const x = Math.cos(angle) * 1.15;
              const zOffset = Math.sin(angle) * 1.15;
              return (
                <group key={nodeIndex}>
                  <mesh position={[x * 0.5, 0, zOffset * 0.5]}>
                    <cylinderGeometry args={[0.012, 0.012, 1.15, 5]} />
                    <meshBasicMaterial color={accent} transparent opacity={active ? 0.68 : 0.12} />
                  </mesh>
                  <mesh position={[x, 0, zOffset]}>
                    <icosahedronGeometry args={[0.18, 0]} />
                    <meshStandardMaterial
                      color="#a6d9ff"
                      emissive={accent}
                      emissiveIntensity={activeGlow}
                      metalness={0.45}
                      roughness={0.24}
                    />
                  </mesh>
                </group>
              );
            })}
            {Array.from({ length: 5 }, (_, pulseIndex) => (
              <mesh
                key={`pulse-${pulseIndex}`}
                ref={(mesh) => {
                  pulseRefs.current[pulseIndex] = mesh;
                }}
                visible={false}
              >
                <sphereGeometry args={[0.07, 8, 8]} />
                <meshBasicMaterial color="#d6f4ff" />
              </mesh>
            ))}
          </group>
        )}

        {kind === "builder-fan" && (
          <group ref={plinthRef} position={[0, 0.12, 0]}>
            <mesh>
              <cylinderGeometry args={[1.0, 1.1, 0.22, 24]} />
              <meshStandardMaterial
                color="#14233b"
                metalness={0.8}
                roughness={0.28}
                emissive={accent}
                emissiveIntensity={activeGlow * 0.35}
              />
            </mesh>
            <group position={[0, 0.5, 0]}>
              {Array.from({ length: 5 }, (_, bladeIndex) => (
                <group
                  key={bladeIndex}
                  ref={(group) => {
                    bladeRefs.current[bladeIndex] = group;
                  }}
                  rotation={[0, 0, (bladeIndex - 2) * 0.07]}
                >
                  <mesh position={[0, 0.52, 0]}>
                    <boxGeometry args={[0.24, 1.0, 0.035]} />
                    <meshStandardMaterial
                      color="#72caff"
                      emissive="#2d9dff"
                      emissiveIntensity={activeGlow}
                      transparent
                      opacity={active ? 0.45 : 0.12}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              ))}
              <mesh>
                <sphereGeometry args={[0.17, 12, 12]} />
                <meshStandardMaterial
                  color="#d3f0ff"
                  emissive={accent}
                  emissiveIntensity={activeGlow}
                />
              </mesh>
            </group>
          </group>
        )}
      </group>
      {active && (
        <pointLight
          position={[0, 1.6, 0.3]}
          color={accent}
          intensity={3.5}
          distance={6}
          decay={2}
        />
      )}
    </group>
  );
}

interface ChapterAchievementsProps {
  activeChapterIdx: number;
  activeStationId: string;
  isPortrait: boolean;
  reducedMotion: boolean;
}

export default function ChapterAchievements({
  activeChapterIdx,
  activeStationId,
  isPortrait,
  reducedMotion,
}: ChapterAchievementsProps) {
  const chapterActive = activeChapterIdx === 5;
  const models: AchievementKind[] = ["trophy", "agent-core", "builder-fan"];
  const stationIds = [
    "achievement-google-cloud-ai-builder-cup-2026",
    "achievement-hackerrank-orchestrate-2026",
    "achievement-google-gen-ai-apac-builder-2026",
  ];
  const activeModelIndex = stationIds.indexOf(activeStationId);

  return (
    <group>
      {models.map((kind, index) => (
        <AchievementModel
          key={kind}
          index={index}
          x={isPortrait ? (index - 1) * 0.45 : (index % 2 === 0 ? -2.2 : 2.2)}
          kind={kind}
          active={chapterActive && activeModelIndex === index}
          chapterActive={chapterActive}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}
