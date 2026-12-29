import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { projects } from "../../../data/projects";
import { skillCategories } from "../../../data/skills";
import { badges } from "../../../data/badges";
import { achievements } from "../../../data/achievements";
import { experience } from "../../../data/experience";
import { SOCIALS } from "../../../data/socials";
import { CITADEL_STATIONS, getProjectMachine } from "../../../data/stations";
import {
  buildCitadelSplines,
  citadelState,
  subscribeStationChange,
} from "./citadelSpline";

interface GreyboxProps {
  isMobile?: boolean;
  reducedMotion?: boolean;
}

const CHAPTER_GATES = [-6.5, -30.5, -86.5, -108.5, -127.5, -141.5, -166.5];

/**
 * Minimal architectural doorway gate silhouette separating Citadel chapters.
 */
function ChapterGate({ z }: { z: number }) {
  return (
    <group position={[0, 0, z]}>
      <mesh position={[-3.4, 2.2, 0]}>
        <boxGeometry args={[0.8, 6.2, 1.1]} />
        <meshStandardMaterial color="#0d1526" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[3.4, 2.2, 0]}>
        <boxGeometry args={[0.8, 6.2, 1.1]} />
        <meshStandardMaterial color="#0d1526" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[0, 5.1, 0]}>
        <boxGeometry args={[8.2, 0.85, 1.25]} />
        <meshStandardMaterial color="#15233e" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Subtle threshold light seam */}
      <mesh position={[0, 4.64, 0.56]}>
        <boxGeometry args={[5.8, 0.07, 0.08]} />
        <meshBasicMaterial color="#4ea8ff" />
      </mesh>
    </group>
  );
}

/**
 * Unique per-project payload prop so no two adjacent vaults look alike.
 */
function ProjectPayloadProp({ propKind, accent, active }: { propKind: string; accent: string; active: boolean }) {
  const emissiveIntensity = active ? 1.5 : 0.45;
  switch (propKind) {
    case "ledger-cylinder":
      return (
        <group position={[0, 0.45, 0]}>
          <mesh position={[-0.25, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.72, 12]} />
            <meshStandardMaterial color="#9cb6da" emissive={accent} emissiveIntensity={emissiveIntensity} metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0.25, 0.12, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.92, 12]} />
            <meshStandardMaterial color="#9cb6da" emissive={accent} emissiveIntensity={emissiveIntensity} metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      );
    case "prism-triad":
      return (
        <group position={[0, 0.55, 0]}>
          {[-0.35, 0, 0.35].map((x, k) => (
            <mesh key={k} position={[x, k === 1 ? 0.2 : 0, 0]} rotation={[0.2, k * 0.6, 0]}>
              <octahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial color="#cfe4ff" emissive={accent} emissiveIntensity={emissiveIntensity} metalness={0.5} roughness={0.2} />
            </mesh>
          ))}
        </group>
      );
    case "map-pin-ring":
      return (
        <group position={[0, 0.42, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.58, 0.04, 8, 28]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <coneGeometry args={[0.14, 0.36, 8]} />
            <meshStandardMaterial color="#dceaff" emissive={accent} emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      );
    case "archive-plinths":
      return (
        <group position={[0, 0.35, 0]}>
          <mesh position={[-0.28, 0.15, 0]}>
            <boxGeometry args={[0.35, 0.75, 0.35]} />
            <meshStandardMaterial color="#9bb5d8" emissive={accent} emissiveIntensity={emissiveIntensity * 0.8} metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0.28, 0.28, 0]}>
            <boxGeometry args={[0.35, 1.0, 0.35]} />
            <meshStandardMaterial color="#9bb5d8" emissive={accent} emissiveIntensity={emissiveIntensity} metalness={0.75} roughness={0.3} />
          </mesh>
        </group>
      );
    case "sos-mast":
      return (
        <group position={[0, 0.65, 0]}>
          <mesh>
            <cylinderGeometry args={[0.06, 0.12, 1.35, 8]} />
            <meshStandardMaterial color="#dceaff" emissive={accent} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh position={[0, 0.68, 0]}>
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={emissiveIntensity * 1.4} />
          </mesh>
        </group>
      );
    case "task-orbit":
      return (
        <group position={[0, 0.55, 0]}>
          <mesh>
            <icosahedronGeometry args={[0.28, 0]} />
            <meshStandardMaterial color="#dceaff" emissive={accent} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh rotation={[0.6, 0.3, 0]}>
            <torusGeometry args={[0.56, 0.03, 8, 24]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      );
    case "brand-pylon":
      return (
        <mesh position={[0, 0.62, 0]} rotation={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.14, 0.32, 1.15, 6]} />
          <meshStandardMaterial color="#e0ecff" emissive={accent} emissiveIntensity={emissiveIntensity} metalness={0.85} roughness={0.2} />
        </mesh>
      );
    case "glass-panels":
      return (
        <group position={[0, 0.55, 0]}>
          {[-0.28, 0.28].map((x, k) => (
            <mesh key={k} position={[x, k * 0.12, 0]} rotation={[0, k === 0 ? 0.35 : -0.35, 0]}>
              <boxGeometry args={[0.42, 0.72, 0.05]} />
              <meshStandardMaterial color="#b4d6ff" emissive={accent} emissiveIntensity={emissiveIntensity * 0.9} transparent opacity={0.85} />
            </mesh>
          ))}
        </group>
      );
    case "stock-shuttle":
      return (
        <group position={[0, 0.32, 0]}>
          <mesh position={[-0.36, 0, 0]}>
            <boxGeometry args={[0.38, 0.32, 0.44]} />
            <meshStandardMaterial color="#cde2ff" emissive={accent} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh position={[0.36, 0.08, 0]}>
            <boxGeometry args={[0.38, 0.46, 0.44]} />
            <meshStandardMaterial color="#9bbce8" emissive={accent} emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      );
    case "dispatch-cube":
      return (
        <mesh position={[0, 0.6, 0]} rotation={[0.35, 0.6, 0.2]}>
          <boxGeometry args={[0.46, 0.46, 0.46]} />
          <meshStandardMaterial color="#bcd9ff" emissive={accent} emissiveIntensity={emissiveIntensity} metalness={0.7} roughness={0.25} />
        </mesh>
      );
    case "tiered-pedestal":
      return (
        <group position={[0, 0.25, 0]}>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.44, 0.48, 0.24, 16]} />
            <meshStandardMaterial color="#dceaff" emissive={accent} emissiveIntensity={emissiveIntensity * 0.8} />
          </mesh>
          <mesh position={[0, 0.26, 0]}>
            <cylinderGeometry args={[0.28, 0.32, 0.24, 16]} />
            <meshStandardMaterial color="#eef6ff" emissive={accent} emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      );
    default:
      return (
        <group position={[0, 0.42, 0]}>
          {[0, 0.22, 0.44].map((y, k) => (
            <mesh key={k} position={[(k - 1) * 0.16, y, 0]} rotation={[0.15, k * 0.5, 0]}>
              <boxGeometry args={[0.52 - k * 0.08, 0.07, 0.38]} />
              <meshStandardMaterial color="#c4defc" emissive={accent} emissiveIntensity={emissiveIntensity} />
            </mesh>
          ))}
        </group>
      );
  }
}

/**
 * Distinct greybox silhouette for each Foundry Vault station (5 archetypes + unique prop).
 */
function FoundryVaultBay({
  index,
  projectId,
  active,
  reducedMotion,
}: {
  index: number;
  projectId: string;
  active: boolean;
  reducedMotion: boolean;
}) {
  const z = -34 - index * 4.2;
  const side = index % 2 === 0 ? -1 : 1;
  const spec = getProjectMachine(projects[index]);
  const animRef = useRef<THREE.Group>(null);
  const armShoulderRef = useRef<THREE.Group>(null);
  const armElbowRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.getElapsedTime() + spec.posePhase;
    const speed = active ? 1.3 : 0.45;
    if (animRef.current) {
      if (spec.archetype === "vault-forge" || spec.archetype === "neural-core") {
        animRef.current.rotation.y = t * 0.35 * speed;
      } else if (spec.archetype === "drone-swarm") {
        animRef.current.position.y = Math.sin(t * 1.4 * speed) * 0.14;
        animRef.current.rotation.y = t * 0.45 * speed;
      } else if (spec.archetype === "signal-conveyor") {
        animRef.current.position.x = Math.sin(t * 1.1 * speed) * 0.45;
      }
    }
    if (armShoulderRef.current && armElbowRef.current) {
      armShoulderRef.current.rotation.z = 0.28 + Math.sin(t * 0.8 * speed) * 0.22;
      armElbowRef.current.rotation.z = -0.65 + Math.cos(t * 0.95 * speed) * 0.25;
    }
  });

  return (
    <group key={projectId} position={[side * 3.15, 0, z]} rotation={[0, side * -0.35 + spec.posePhase * 0.08, 0]}>
      {/* Machine Base Plinth */}
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[1.25, 1.45, 0.35, 12]} />
        <meshStandardMaterial color="#10182b" metalness={0.8} roughness={0.35} />
      </mesh>

      {spec.archetype === "vault-forge" && (
        <group ref={animRef} position={[0, 0.55, 0]}>
          <mesh rotation={[0.4, 0, 0]}>
            <torusGeometry args={[1.05, 0.06, 8, 32]} />
            <meshStandardMaterial color="#cbd8eb" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh rotation={[-0.5, 0.7, 0]}>
            <torusGeometry args={[0.84, 0.055, 8, 28]} />
            <meshStandardMaterial color={spec.accentHex} emissive={spec.accentHex} emissiveIntensity={active ? 1.1 : 0.3} />
          </mesh>
        </group>
      )}

      {spec.archetype === "neural-core" && (
        <group ref={animRef} position={[0, 0.85, 0]}>
          <mesh rotation={[0.5, 0.4, 0]}>
            <torusGeometry args={[0.92, 0.04, 8, 28]} />
            <meshStandardMaterial color={spec.accentHex} emissive={spec.accentHex} emissiveIntensity={active ? 1.2 : 0.4} />
          </mesh>
          <mesh rotation={[-0.6, -0.3, 0]}>
            <torusGeometry args={[1.15, 0.035, 8, 28]} />
            <meshStandardMaterial color="#b9cbe2" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      )}

      {spec.archetype === "assembly-arm" && (
        <group position={[0.75, -0.15, -0.35]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.24, 0.32, 0.5, 10]} />
            <meshStandardMaterial color="#7d95b5" metalness={0.85} roughness={0.3} />
          </mesh>
          {/* Joint 1: Shoulder -> Lower Boom */}
          <group ref={armShoulderRef} position={[0, 0.5, 0]} rotation={[0, 0, 0.3]}>
            <mesh position={[0, 0.55, 0]}>
              <boxGeometry args={[0.18, 1.1, 0.18]} />
              <meshStandardMaterial color="#b8c9e0" metalness={0.88} roughness={0.25} />
            </mesh>
            {/* Joint 2: Elbow -> Upper Forearm */}
            <group ref={armElbowRef} position={[0, 1.1, 0]} rotation={[0, 0, -0.65]}>
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[0.14, 0.9, 0.14]} />
                <meshStandardMaterial color="#d2e0f2" metalness={0.9} roughness={0.2} />
              </mesh>
              {/* Joint 3: Wrist & Head */}
              <mesh position={[0, 0.94, 0]}>
                <coneGeometry args={[0.14, 0.26, 6]} />
                <meshStandardMaterial color={spec.accentHex} emissive={spec.accentHex} emissiveIntensity={active ? 1.4 : 0.4} />
              </mesh>
            </group>
          </group>
        </group>
      )}

      {spec.archetype === "drone-swarm" && (
        <group ref={animRef} position={[0, 1.15, 0]}>
          {[0, 1, 2].map((dIdx) => {
            const a = (dIdx / 3) * Math.PI * 2;
            return (
              <group key={dIdx} position={[Math.cos(a) * 0.82, (dIdx % 2) * 0.18, Math.sin(a) * 0.82]}>
                <mesh>
                  <boxGeometry args={[0.36, 0.1, 0.24]} />
                  <meshStandardMaterial color="#c9d7ea" metalness={0.88} roughness={0.22} />
                </mesh>
                <mesh position={[0, -0.08, 0]}>
                  <sphereGeometry args={[0.06, 8, 8]} />
                  <meshStandardMaterial color={spec.accentHex} emissive={spec.accentHex} emissiveIntensity={active ? 1.6 : 0.5} />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {spec.archetype === "signal-conveyor" && (
        <group position={[0, 0.12, 0]}>
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[1.95, 0.1, 0.68]} />
            <meshStandardMaterial color="#182742" metalness={0.82} roughness={0.3} />
          </mesh>
          <group ref={animRef}>
            <mesh position={[0, 0.05, 0]}>
              <boxGeometry args={[0.45, 0.16, 0.52]} />
              <meshStandardMaterial color="#cbd8eb" emissive={spec.accentHex} emissiveIntensity={active ? 0.9 : 0.25} />
            </mesh>
          </group>
        </group>
      )}

      <ProjectPayloadProp propKind={spec.propKind} accent={spec.accentHex} active={active} />

      {active && <pointLight position={[0, 1.6, 0]} color={spec.accentHex} intensity={3.2} distance={9} decay={2} />}
    </group>
  );
}

export default function CitadelGreyboxScene({
  isMobile = false,
  reducedMotion = false,
}: GreyboxProps) {
  const { camera, size } = useThree();
  const isPortrait = size.height > size.width;
  const [activeStationId, setActiveStationId] = useState(
    () => CITADEL_STATIONS[citadelState.activeStationIndex]?.id ?? "hero-core",
  );

  useEffect(() => {
    return subscribeStationChange((_, st) => {
      setActiveStationId(st.id);
    });
  }, []);

  const fogRef = useRef<THREE.FogExp2>(null);
  const coreGroupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const ringCRef = useRef<THREE.Mesh>(null);
  const gardenDroneRef = useRef<THREE.Group>(null);
  const gardenArmRef = useRef<THREE.Group>(null);
  const skylineMeshRef = useRef<THREE.InstancedMesh>(null);

  const splines = useMemo(() => buildCitadelSplines(isPortrait), [isPortrait]);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0.35, 0), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const pointerOffset = useMemo(() => new THREE.Vector2(), []);
  const colorA = useMemo(() => new THREE.Color(), []);
  const colorB = useMemo(() => new THREE.Color(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  const skylineDefs = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const x = (i - 8.5) * 9.5;
        const h = 16 + ((i * 19) % 30);
        const z = -193 - ((i * 7) % 18);
        return { x, y: h * 0.5 - 12, z, w: 3.6 + (i % 3) * 1.6, h, d: 3.6 };
      }),
    [],
  );

  useEffect(() => {
    if (!skylineMeshRef.current) return;
    skylineDefs.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s.w, s.h, s.d);
      dummy.updateMatrix();
      skylineMeshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    skylineMeshRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy, skylineDefs]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const splineT = Math.max(0, Math.min(1, citadelState.splineT));
    const stIdx = Math.max(0, Math.min(CITADEL_STATIONS.length - 1, citadelState.activeStationIndex));
    const st = CITADEL_STATIONS[stIdx];
    const nextSt = CITADEL_STATIONS[Math.min(CITADEL_STATIONS.length - 1, stIdx + 1)];

    splines.positionCurve.getPointAt(splineT, targetPos);
    splines.lookCurve.getPointAt(splineT, targetLook);

    if (!isMobile && !reducedMotion) {
      pointerOffset.x = THREE.MathUtils.lerp(pointerOffset.x, state.pointer.x * 0.35, 0.06);
      pointerOffset.y = THREE.MathUtils.lerp(pointerOffset.y, state.pointer.y * 0.22, 0.06);
      targetPos.x += pointerOffset.x;
      targetPos.y += pointerOffset.y;
    }

    const boost = performance.now() < citadelState.flyBoostUntil ? 9.5 : 5.5;
    const damp = reducedMotion ? 1 : 1 - Math.exp(-boost * dt);

    camera.position.lerp(targetPos, damp);
    currentLook.lerp(targetLook, damp);
    camera.lookAt(currentLook);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isPortrait ? st.portraitFov : st.landscapeFov;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, damp);
        camera.updateProjectionMatrix();
      }
    }

    if (fogRef.current) {
      colorA.set(st.fogColor);
      colorB.set(nextSt.fogColor);
      fogRef.current.color.copy(colorA).lerp(colorB, 0.25);
      fogRef.current.density = THREE.MathUtils.lerp(fogRef.current.density, st.fogDensity, damp);
    }

    if (!reducedMotion) {
      if (ringARef.current) ringARef.current.rotation.z += dt * 0.22;
      if (ringBRef.current) ringBRef.current.rotation.y -= dt * 0.16;
      if (ringCRef.current) ringCRef.current.rotation.x += dt * 0.12;
      if (coreGroupRef.current) coreGroupRef.current.position.y = 0.45 + Math.sin(t * 0.7) * 0.12;
      if (gardenDroneRef.current) {
        gardenDroneRef.current.position.set(
          Math.sin(t * 0.75) * 2.5,
          2.1 + Math.sin(t * 1.4) * 0.22,
          -97 + Math.cos(t * 0.75) * 2.6,
        );
        gardenDroneRef.current.rotation.y = t * 0.75 + Math.PI * 0.5;
      }
      if (gardenArmRef.current) {
        gardenArmRef.current.rotation.y = Math.sin(t * 0.45) * 0.65;
      }
    }
  });

  return (
    <>
      <color attach="background" args={["#02040a"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#030714", 0.023]} />

      <ambientLight intensity={0.45} color="#84a8dc" />
      <directionalLight position={[8, 16, 10]} intensity={1.5} color="#dcebff" />
      <directionalLight position={[-10, 6, -60]} intensity={0.8} color="#3a8dff" />

      {/* Chapter Transition Gates */}
      {CHAPTER_GATES.map((z) => (
        <ChapterGate key={`gate-${z}`} z={z} />
      ))}

      {/* 1. ARRIVAL — Greybox Core Armillary (Z: 0) */}
      <group ref={coreGroupRef} position={[0, 0.45, 0]}>
        <mesh>
          <octahedronGeometry args={[0.74, 0]} />
          <meshStandardMaterial color="#121a2e" emissive="#2a7fff" emissiveIntensity={1.2} roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh ref={ringARef} rotation={[0.5, 0.2, 0]}>
          <torusGeometry args={[1.38, 0.06, 10, 40]} />
          <meshStandardMaterial color="#b9c9e0" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh ref={ringBRef} rotation={[-0.4, 0.7, 0.3]}>
          <torusGeometry args={[1.88, 0.08, 10, 48]} />
          <meshStandardMaterial color="#21304f" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh ref={ringCRef} rotation={[1.0, -0.3, 0.4]}>
          <torusGeometry args={[2.48, 0.055, 10, 56]} />
          <meshStandardMaterial color="#cbd8eb" metalness={0.92} roughness={0.2} />
        </mesh>
        <pointLight color="#3f9cff" intensity={4.8} distance={16} decay={2} />
      </group>

      {/* 2. ENCLOSED ARCHIVE HALLS (Z: -8 to -29) */}
      <group position={[0, 0, -18.5]}>
        <mesh position={[0, -0.8, 0]}>
          <boxGeometry args={[8.4, 0.3, 23]} />
          <meshStandardMaterial color="#090f1d" metalness={0.7} roughness={0.45} />
        </mesh>
        <mesh position={[-4.2, 2.1, 0]}>
          <boxGeometry args={[0.4, 5.8, 23]} />
          <meshStandardMaterial color="#0b1325" metalness={0.65} roughness={0.45} />
        </mesh>
        <mesh position={[4.2, 2.1, 0]}>
          <boxGeometry args={[0.4, 5.8, 23]} />
          <meshStandardMaterial color="#0b1325" metalness={0.65} roughness={0.45} />
        </mesh>
        <mesh position={[0, 5.1, 0]}>
          <boxGeometry args={[8.8, 0.4, 23]} />
          <meshStandardMaterial color="#0c1529" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>
      {/* Relic 0 & Relic 1 Monolith Frames */}
      {[0, 1].map((idx) => {
        const z = -12.5 - idx * 8.0;
        const side = idx === 0 ? -1 : 1;
        const isActive = activeStationId === `relic-${idx}`;
        return (
          <group key={`relic-${idx}`} position={[side * 2.5, 1.15, z - 2.2]} rotation={[0, side * -0.25, 0]}>
            <mesh>
              <boxGeometry args={[2.1, 2.9, 0.3]} />
              <meshStandardMaterial color="#15233e" emissive="#256ee0" emissiveIntensity={isActive ? 0.65 : 0.15} metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.18]}>
              <torusGeometry args={[0.85, 0.04, 8, 32]} />
              <meshStandardMaterial color="#cbd8eb" emissive="#4ea8ff" emissiveIntensity={isActive ? 0.9 : 0.2} />
            </mesh>
          </group>
        );
      })}

      {/* 3. ENCLOSED FOUNDRY HALL (Z: -31 to -85) + 12 SEQUENTIAL VAULT STATIONS */}
      <group position={[0, 0, -58]}>
        <mesh position={[0, -0.75, 0]}>
          <boxGeometry args={[10.8, 0.35, 55]} />
          <meshStandardMaterial color="#090f1d" metalness={0.75} roughness={0.4} />
        </mesh>
        <mesh position={[-5.4, 2.4, 0]}>
          <boxGeometry args={[0.45, 6.4, 55]} />
          <meshStandardMaterial color="#0b1223" metalness={0.7} roughness={0.45} />
        </mesh>
        <mesh position={[5.4, 2.4, 0]}>
          <boxGeometry args={[0.45, 6.4, 55]} />
          <meshStandardMaterial color="#0b1223" metalness={0.7} roughness={0.45} />
        </mesh>
        <mesh position={[0, 5.6, 0]}>
          <boxGeometry args={[11.2, 0.45, 55]} />
          <meshStandardMaterial color="#0d162c" metalness={0.75} roughness={0.4} />
        </mesh>
      </group>
      {projects.map((proj, i) => (
        <FoundryVaultBay
          key={proj.id}
          index={i}
          projectId={proj.id}
          active={activeStationId === `vault-${proj.id}`}
          reducedMotion={reducedMotion}
        />
      ))}

      {/* 4. THE NEURAL GARDEN (Z: -88 to -107) */}
      <group position={[0, 0, -97]}>
        {skillCategories.map((cat, idx) => {
          const angle = (idx / skillCategories.length) * Math.PI * 2 + 0.35;
          const cx = Math.cos(angle) * 2.7;
          const cz = Math.sin(angle) * 2.7;
          const isActive = activeStationId === `garden-${cat.id}`;
          return (
            <group key={cat.id} position={[cx, 1.0, cz]}>
              <mesh>
                <icosahedronGeometry args={[isActive ? 0.55 : 0.38, 0]} />
                <meshStandardMaterial
                  color={cat.color}
                  emissive={cat.color}
                  emissiveIntensity={isActive ? 1.5 : 0.35}
                />
              </mesh>
              <mesh position={[0, -0.7, 0]}>
                <cylinderGeometry args={[0.12, 0.25, 1.2, 8]} />
                <meshStandardMaterial color="#182742" metalness={0.8} roughness={0.3} />
              </mesh>
            </group>
          );
        })}
        {/* Tending 3-Joint Robotic Arm Silhouette */}
        <group ref={gardenArmRef} position={[0, -0.4, 0]}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.25, 0.35, 1.0, 10]} />
            <meshStandardMaterial color="#8fa5c4" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[0.45, 1.3, 0]} rotation={[0, 0, -0.5]}>
            <boxGeometry args={[0.16, 1.2, 0.16]} />
            <meshStandardMaterial color="#cbd8eb" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </group>
      {/* Patrol Drone Silhouette */}
      <group ref={gardenDroneRef} position={[2.5, 2.1, -97]}>
        <mesh>
          <boxGeometry args={[0.58, 0.14, 0.36]} />
          <meshStandardMaterial color="#cbd8eb" metalness={0.88} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial color="#4ea8ff" emissive="#4ea8ff" emissiveIntensity={1.4} />
        </mesh>
      </group>

      {/* 4B. ENCLOSED CREDENTIAL VAULT ANNEX (Z: -110 to -132) */}
      <group position={[0, 0, -121]}>
        <mesh position={[0, -0.75, 0]}>
          <boxGeometry args={[7.8, 0.3, 24]} />
          <meshStandardMaterial color="#090f1d" metalness={0.75} roughness={0.4} />
        </mesh>
        <mesh position={[-3.9, 1.9, 0]}>
          <boxGeometry args={[0.4, 5.4, 24]} />
          <meshStandardMaterial color="#0b1326" metalness={0.7} roughness={0.45} />
        </mesh>
        <mesh position={[3.9, 1.9, 0]}>
          <boxGeometry args={[0.4, 5.4, 24]} />
          <meshStandardMaterial color="#0b1326" metalness={0.7} roughness={0.45} />
        </mesh>
        <mesh position={[0, 4.7, 0]}>
          <boxGeometry args={[8.2, 0.4, 24]} />
          <meshStandardMaterial color="#0d162c" metalness={0.75} roughness={0.4} />
        </mesh>
      </group>
      {badges.map((badge, i) => {
        const z = -112 - i * 2.1;
        const side = i % 2 === 0 ? -1 : 1;
        const isActive = activeStationId === `seal-${badge.id}`;
        return (
          <group key={badge.id} position={[side * 2.4, 0.9, z]} rotation={[0, side * -0.25, 0]}>
            <mesh>
              <boxGeometry args={[0.75, 2.2, 0.55]} />
              <meshStandardMaterial color="#15233e" emissive="#3b9cff" emissiveIntensity={isActive ? 0.85 : 0.15} metalness={0.82} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.25, 0.3]} scale={isActive ? 1.25 : 1}>
              <torusGeometry args={[0.26, 0.04, 8, 20]} />
              <meshStandardMaterial color="#cbd8eb" emissive="#4ea8ff" emissiveIntensity={isActive ? 1.6 : 0.3} />
            </mesh>
          </group>
        );
      })}

      {achievements.map((achievement, i) => {
        const z = -134 - i * 4.5;
        const isActive = activeStationId === `achievement-${achievement.id}`;
        const accent = isActive ? "#65bcff" : "#27466b";
        return (
          <group key={achievement.id} position={[0, 0.1, z]}>
            <mesh>
              <cylinderGeometry args={[0.95, 1.08, 0.2, 20]} />
              <meshStandardMaterial color="#142039" metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.75, 0]}>
              {i === 0 ? (
                <cylinderGeometry args={[0.38, 0.18, 0.62, 12, 1, true]} />
              ) : i === 1 ? (
                <icosahedronGeometry args={[0.46, 1]} />
              ) : (
                <torusGeometry args={[0.45, 0.08, 8, 24]} />
              )}
              <meshStandardMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={isActive ? 1.6 : 0.18}
                transparent={i === 2}
                opacity={i === 2 ? 0.5 : 1}
              />
            </mesh>
          </group>
        );
      })}

      {/* 5. THE LONG BRIDGE OVER CHASM, shifted beyond Achievements */}
      <group position={[0, 0, -159]}>
        <mesh position={[0, -0.65, 0]}>
          <boxGeometry args={[4.4, 0.35, 22]} />
          <meshStandardMaterial color="#0f182c" metalness={0.78} roughness={0.35} />
        </mesh>
        {/* Bridge side truss rails */}
        {[-2.1, 2.1].map((x) => (
          <mesh key={`rail-${x}`} position={[x, 0.35, 0]}>
            <boxGeometry args={[0.14, 0.14, 22]} />
            <meshStandardMaterial color="#a6bad8" metalness={0.88} roughness={0.25} />
          </mesh>
        ))}
        {/* Diagonal bridge truss struts */}
        {[-10, -5, 0, 5, 10].map((dz) => (
          <group key={`truss-${dz}`} position={[0, 0, dz]}>
            <mesh position={[-2.1, -0.1, 0]} rotation={[0.45, 0, 0]}>
              <boxGeometry args={[0.12, 1.3, 0.12]} />
              <meshStandardMaterial color="#7b93b5" metalness={0.82} roughness={0.3} />
            </mesh>
            <mesh position={[2.1, -0.1, 0]} rotation={[-0.45, 0, 0]}>
              <boxGeometry args={[0.12, 1.3, 0.12]} />
              <meshStandardMaterial color="#7b93b5" metalness={0.82} roughness={0.3} />
            </mesh>
          </group>
        ))}
      </group>
      {experience.map((exp, i) => {
        const z = -152 - i * 5.2;
        const side = i % 2 === 0 ? -1 : 1;
        const isActive = activeStationId === `span-${exp.id}`;
        return (
          <mesh key={exp.id} position={[side * 2.1, 1.35, z]}>
            <boxGeometry args={[0.48, 2.8, 0.48]} />
            <meshStandardMaterial color="#b4c4dc" emissive="#3d93ff" emissiveIntensity={isActive ? 1.3 : 0.25} metalness={0.86} roughness={0.25} />
          </mesh>
        );
      })}

      {/* 6. THE SIGNAL TOWER (Z: -180) + Rings + Persistent Beam + SOCIALS.length Beacons */}
      <group position={[0, 0, -175]}>
        <mesh position={[0, -0.7, 0]}>
          <cylinderGeometry args={[7.8, 8.8, 0.6, 24]} />
          <meshStandardMaterial color="#0d1527" metalness={0.82} roughness={0.34} />
        </mesh>
        {/* Spire & 3 Interlocking Tower Rings */}
        <group position={[0, 0, -5]}>
          <mesh position={[0, 6.5, 0]}>
            <cylinderGeometry args={[0.48, 1.85, 15, 12]} />
            <meshStandardMaterial color="#16233d" metalness={0.88} roughness={0.24} />
          </mesh>
          {[3.5, 7.2, 10.8].map((y, idx) => (
            <mesh key={`tring-${idx}`} position={[0, y, 0]} rotation={[Math.PI / 2, 0.15 * idx, 0]}>
              <torusGeometry args={[2.5 - idx * 0.45, 0.08, 8, 32]} />
              <meshStandardMaterial color="#cbd8eb" metalness={0.92} roughness={0.2} />
            </mesh>
          ))}
          {/* Persistent Horizon Signal Tower Beam */}
          <mesh position={[0, 44, 0]}>
            <cylinderGeometry args={[0.2, 0.8, 78, 12, 1, true]} />
            <meshBasicMaterial color="#4ea8ff" transparent opacity={0.36} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
        {/* SOCIALS.length Signal Beacons */}
        {SOCIALS.map((s, i) => {
          const angle = ((i + 0.5) / SOCIALS.length) * Math.PI - Math.PI * 0.5;
          return (
            <mesh key={s.id} position={[Math.sin(angle) * 5.6, 0.9, -2 + Math.cos(angle) * 2.5]}>
              <cylinderGeometry args={[0.18, 0.32, 2.4, 8]} />
              <meshStandardMaterial color="#b6c6de" emissive="#48a2ff" emissiveIntensity={0.65} metalness={0.85} roughness={0.25} />
            </mesh>
          );
        })}
      </group>

      {/* Distant Citadel Skyline Silhouette */}
      <instancedMesh ref={skylineMeshRef} args={[boxGeo, undefined, skylineDefs.length]} frustumCulled={false}>
        <meshStandardMaterial color="#070c18" roughness={0.8} metalness={0.4} />
      </instancedMesh>
    </>
  );
}
