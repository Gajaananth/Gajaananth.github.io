import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { projects } from "../../../data/projects";
import { skillCategories } from "../../../data/skills";
import { badges } from "../../../data/badges";
import { experience } from "../../../data/experience";
import { SOCIALS } from "../../../data/socials";
import {
  CITADEL_CHAPTERS,
  buildCitadelSplines,
  citadelState,
} from "./citadelSpline";

interface GreyboxProps {
  isMobile?: boolean;
  reducedMotion?: boolean;
}

const ARCH_Z_POSITIONS = [-8, -14, -20, -25, -62, -82, -94];

export default function CitadelGreyboxScene({
  isMobile = false,
  reducedMotion = false,
}: GreyboxProps) {
  const { camera, size } = useThree();
  const isPortrait = size.height > size.width;

  const fogRef = useRef<THREE.FogExp2>(null);
  const coreGroupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const ringCRef = useRef<THREE.Mesh>(null);
  const droneRef = useRef<THREE.Mesh>(null);

  const vaultMeshRef = useRef<THREE.InstancedMesh>(null);
  const sealMeshRef = useRef<THREE.InstancedMesh>(null);
  const bridgePylonMeshRef = useRef<THREE.InstancedMesh>(null);
  const beaconMeshRef = useRef<THREE.InstancedMesh>(null);
  const skylineMeshRef = useRef<THREE.InstancedMesh>(null);

  const splines = useMemo(() => buildCitadelSplines(isPortrait), [isPortrait]);

  const currentLook = useMemo(() => new THREE.Vector3(0, 0.35, 0), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const pointerOffset = useMemo(() => new THREE.Vector2(), []);
  const colorA = useMemo(() => new THREE.Color(), []);
  const colorB = useMemo(() => new THREE.Color(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Reusable geometries for greybox instancing
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  const skylineDefs = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const x = (i - 8.5) * 8.5;
        const h = 14 + ((i * 19) % 28);
        const z = -158 - ((i * 7) % 18);
        return { x, y: h * 0.5 - 12, z, w: 3.4 + (i % 3) * 1.6, h, d: 3.6 };
      }),
    [],
  );

  // Initialize instanced greybox layout from real data lengths
  useEffect(() => {
    if (vaultMeshRef.current) {
      for (let i = 0; i < projects.length; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        const z = -34 - row * 4.2;
        dummy.position.set(side * 3.8, 0.8, z);
        dummy.rotation.set(0, side * -0.25, 0);
        dummy.scale.set(1.6, 2.2, 2.2);
        dummy.updateMatrix();
        vaultMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      vaultMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (sealMeshRef.current) {
      for (let i = 0; i < badges.length; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        const z = -83.5 - row * 2.3;
        dummy.position.set(side * 3.1, 0.9, z);
        dummy.rotation.set(0, side * -0.2, 0);
        dummy.scale.set(0.85, 2.1, 0.65);
        dummy.updateMatrix();
        sealMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      sealMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bridgePylonMeshRef.current) {
      for (let i = 0; i < experience.length; i++) {
        const z = -102 - i * 8.5;
        const side = i % 2 === 0 ? -1 : 1;
        dummy.position.set(side * 2.25, 1.3, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.55, 2.8, 0.55);
        dummy.updateMatrix();
        bridgePylonMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      bridgePylonMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (beaconMeshRef.current) {
      for (let i = 0; i < SOCIALS.length; i++) {
        const angle = ((i + 0.5) / SOCIALS.length) * Math.PI - Math.PI * 0.5;
        const radius = 5.4;
        dummy.position.set(Math.sin(angle) * radius, 0.9, -141 + Math.cos(angle) * 2.6);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(0.6, 2.4, 0.6);
        dummy.updateMatrix();
        beaconMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      beaconMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (skylineMeshRef.current) {
      skylineDefs.forEach((s, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s.w, s.h, s.d);
        dummy.updateMatrix();
        skylineMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      skylineMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [dummy, skylineDefs]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const splineT = Math.max(0, Math.min(1, citadelState.splineT));

    // Aspect-aware FOV & spline evaluation
    const count = CITADEL_CHAPTERS.length;
    const scaled = splineT * (count - 1);
    const idx = Math.min(count - 2, Math.floor(scaled));
    const localT = scaled - idx;
    const a = CITADEL_CHAPTERS[idx];
    const b = CITADEL_CHAPTERS[idx + 1];

    splines.positionCurve.getPointAt(splineT, targetPos);
    splines.lookCurve.getPointAt(splineT, targetLook);

    if (!isMobile && !reducedMotion) {
      pointerOffset.x = THREE.MathUtils.lerp(pointerOffset.x, state.pointer.x * 0.42, 0.06);
      pointerOffset.y = THREE.MathUtils.lerp(pointerOffset.y, state.pointer.y * 0.24, 0.06);
      targetPos.x += pointerOffset.x;
      targetPos.y += pointerOffset.y;
    }

    const boost = performance.now() < citadelState.flyBoostUntil ? 9.5 : 5.5;
    const damp = reducedMotion ? 1 : 1 - Math.exp(-boost * dt);

    camera.position.lerp(targetPos, damp);
    currentLook.lerp(targetLook, damp);
    camera.lookAt(currentLook);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isPortrait
        ? THREE.MathUtils.lerp(a.portraitFov, b.portraitFov, localT)
        : THREE.MathUtils.lerp(a.landscapeFov, b.landscapeFov, localT);
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, damp);
        camera.updateProjectionMatrix();
      }
    }

    if (fogRef.current) {
      colorA.set(a.fogColor);
      colorB.set(b.fogColor);
      fogRef.current.color.copy(colorA).lerp(colorB, localT);
      fogRef.current.density = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, localT);
    }

    if (!reducedMotion) {
      if (ringARef.current) ringARef.current.rotation.z += dt * 0.22;
      if (ringBRef.current) ringBRef.current.rotation.y -= dt * 0.16;
      if (ringCRef.current) ringCRef.current.rotation.x += dt * 0.12;
      if (coreGroupRef.current) coreGroupRef.current.position.y = 0.45 + Math.sin(t * 0.7) * 0.12;
      if (droneRef.current) {
        droneRef.current.position.set(
          Math.sin(t * 0.8) * 2.2,
          2.1 + Math.sin(t * 1.4) * 0.25,
          -69 + Math.cos(t * 0.8) * 2.4,
        );
      }
    }
  });

  return (
    <>
      <color attach="background" args={["#02040a"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#030714", 0.023]} />

      <ambientLight intensity={0.45} color="#84a8dc" />
      <directionalLight position={[8, 16, 10]} intensity={1.5} color="#dcebff" />
      <directionalLight position={[-10, 6, -40]} intensity={0.8} color="#3a8dff" />

      {/* 1. ARRIVAL — Greybox Core Armillary (Z: 0) */}
      <group ref={coreGroupRef} position={[0, 0.45, 0]}>
        <mesh>
          <octahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial color="#121a2e" emissive="#2a7fff" emissiveIntensity={1.2} roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh ref={ringARef} rotation={[0.5, 0.2, 0]}>
          <torusGeometry args={[1.35, 0.06, 10, 40]} />
          <meshStandardMaterial color="#b9c9e0" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh ref={ringBRef} rotation={[-0.4, 0.7, 0.3]}>
          <torusGeometry args={[1.85, 0.08, 10, 48]} />
          <meshStandardMaterial color="#21304f" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh ref={ringCRef} rotation={[1.0, -0.3, 0.4]}>
          <torusGeometry args={[2.45, 0.055, 10, 56]} />
          <meshStandardMaterial color="#cbd8eb" metalness={0.92} roughness={0.2} />
        </mesh>
        <pointLight color="#3f9cff" intensity={4.8} distance={16} decay={2} />
      </group>

      {/* 2. ARCHIVE HALLS & CORRIDOR ARCHES */}
      {ARCH_Z_POSITIONS.map((z) => (
        <group key={`arch-${z}`} position={[0, 0, z]}>
          <mesh position={[-3.6, 1.5, 0]}>
            <boxGeometry args={[0.75, 5.2, 0.85]} />
            <meshStandardMaterial color="#0f1729" metalness={0.6} roughness={0.45} />
          </mesh>
          <mesh position={[3.6, 1.5, 0]}>
            <boxGeometry args={[0.75, 5.2, 0.85]} />
            <meshStandardMaterial color="#0f1729" metalness={0.6} roughness={0.45} />
          </mesh>
          <mesh position={[0, 4.1, 0]}>
            <boxGeometry args={[8.1, 0.65, 0.9]} />
            <meshStandardMaterial color="#16223b" metalness={0.7} roughness={0.38} />
          </mesh>
        </group>
      ))}

      {/* Archive Relic Monolith Frames (Z: -14 & Z: -19) */}
      <mesh position={[-2.9, 1.1, -14]} rotation={[0, 0.25, 0]}>
        <boxGeometry args={[1.8, 2.8, 0.28]} />
        <meshStandardMaterial color="#182744" emissive="#1c5ec9" emissiveIntensity={0.35} metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[2.9, 1.1, -19]} rotation={[0, -0.25, 0]}>
        <boxGeometry args={[2.1, 2.4, 0.28]} />
        <meshStandardMaterial color="#182744" emissive="#1c5ec9" emissiveIntensity={0.35} metalness={0.75} roughness={0.3} />
      </mesh>

      {/* 3. FOUNDRY GANTRY + INSTANCED VAULT BAYS (projects.length) */}
      <mesh position={[0, -0.8, -44]}>
        <boxGeometry args={[5.4, 0.35, 30]} />
        <meshStandardMaterial color="#0c1324" metalness={0.75} roughness={0.4} />
      </mesh>
      <instancedMesh ref={vaultMeshRef} args={[boxGeo, undefined, projects.length]} frustumCulled={false}>
        <meshStandardMaterial color="#17243f" emissive="#256ee0" emissiveIntensity={0.45} metalness={0.7} roughness={0.35} />
      </instancedMesh>
      {/* Greybox Robotic Arm Silhouette in Foundry */}
      <group position={[3.2, -0.4, -40]}>
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.28, 0.38, 1.8, 10]} />
          <meshStandardMaterial color="#8ba0be" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[-0.7, 2.0, 0]} rotation={[0, 0, 0.65]}>
          <boxGeometry args={[0.24, 1.6, 0.24]} />
          <meshStandardMaterial color="#b4c4dc" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* 4. NEURAL GARDEN LATTICE (skillCategories.length clusters) + PATROL DRONE */}
      <group position={[0, 1.0, -70.5]}>
        {skillCategories.map((cat, idx) => {
          const angle = (idx / skillCategories.length) * Math.PI * 2;
          const cx = Math.cos(angle) * 2.8;
          const cz = Math.sin(angle) * 2.8;
          return (
            <group key={cat.id} position={[cx, ((idx % 2) - 0.5) * 0.9, cz]}>
              <mesh>
                <boxGeometry args={[0.52, 0.52, 0.52]} />
                <meshStandardMaterial color="#4ea8ff" emissive="#3a8dff" emissiveIntensity={1.1} />
              </mesh>
            </group>
          );
        })}
      </group>
      <mesh ref={droneRef} position={[2.2, 2.1, -69]}>
        <boxGeometry args={[0.55, 0.24, 0.55]} />
        <meshStandardMaterial color="#c9d7ea" emissive="#4ea8ff" emissiveIntensity={0.7} metalness={0.85} roughness={0.25} />
      </mesh>

      {/* 4B. CREDENTIAL VAULT ANNEX (badges.length instanced seal pylons) */}
      <instancedMesh ref={sealMeshRef} args={[boxGeo, undefined, badges.length]} frustumCulled={false}>
        <meshStandardMaterial color="#1a2947" emissive="#327fe8" emissiveIntensity={0.35} metalness={0.8} roughness={0.3} />
      </instancedMesh>

      {/* 5. THE LONG BRIDGE (Z: -98 -> -124) + experience.length pylons */}
      <mesh position={[0, -0.6, -112]}>
        <boxGeometry args={[4.2, 0.35, 30]} />
        <meshStandardMaterial color="#10192d" metalness={0.75} roughness={0.35} />
      </mesh>
      <instancedMesh ref={bridgePylonMeshRef} args={[boxGeo, undefined, experience.length]} frustumCulled={false}>
        <meshStandardMaterial color="#b4c4dc" emissive="#3d93ff" emissiveIntensity={0.45} metalness={0.85} roughness={0.25} />
      </instancedMesh>

      {/* 6. THE SIGNAL TOWER (Z: -146) + Persistent Horizon Beam + SOCIALS.length Beacons */}
      <mesh position={[0, -0.7, -138]}>
        <cylinderGeometry args={[7.5, 8.5, 0.6, 24]} />
        <meshStandardMaterial color="#0d1527" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, 6.5, -146]}>
        <cylinderGeometry args={[0.55, 1.85, 15, 12]} />
        <meshStandardMaterial color="#16233d" metalness={0.88} roughness={0.24} />
      </mesh>
      {/* Persistent Horizon Signal Tower Beam (visible from Chapter 1 onward) */}
      <mesh position={[0, 42, -146]}>
        <cylinderGeometry args={[0.18, 0.72, 76, 12, 1, true]} />
        <meshBasicMaterial color="#4ea8ff" transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={beaconMeshRef} args={[boxGeo, undefined, SOCIALS.length]} frustumCulled={false}>
        <meshStandardMaterial color="#b6c6de" emissive="#48a2ff" emissiveIntensity={0.6} metalness={0.85} roughness={0.25} />
      </instancedMesh>

      {/* Distant Citadel Skyline Silhouette */}
      <instancedMesh ref={skylineMeshRef} args={[boxGeo, undefined, skylineDefs.length]} frustumCulled={false}>
        <meshStandardMaterial color="#070c18" roughness={0.8} metalness={0.4} />
      </instancedMesh>
    </>
  );
}
