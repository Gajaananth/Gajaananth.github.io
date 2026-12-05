import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import AtmosphericDome from "./AtmosphericDome";
import CosmicDustField from "./CosmicDustField";
import SovereignCoreModel from "./SovereignCoreModel";
import CelestialStructures from "./CelestialStructures";
import ConstellationNexus from "./ConstellationNexus";
import { UNIVERSE_CHAPTERS, universeState } from "./universeState";

interface UniverseSceneProps {
  isMobile?: boolean;
  reducedMotion?: boolean;
}

function sampleChapterPose(progress: number) {
  const count = UNIVERSE_CHAPTERS.length;
  const scaled = Math.max(0, Math.min(1, progress)) * (count - 1);
  const idx = Math.min(count - 2, Math.floor(scaled));
  const localT = scaled - idx;
  // Smoothstep easing between chapters for cinematic transitions
  const eased = localT * localT * (3 - 2 * localT);
  const a = UNIVERSE_CHAPTERS[idx];
  const b = UNIVERSE_CHAPTERS[idx + 1];
  return { a, b, eased };
}

export default function UniverseScene({ isMobile = false, reducedMotion = false }: UniverseSceneProps) {
  const { camera } = useThree();
  const fogRef = useRef<THREE.FogExp2>(null);
  const accentLightRef = useRef<THREE.PointLight>(null);

  const targetPos = useMemo(() => new THREE.Vector3(0.6, 0.4, 9.2), []);
  const targetLook = useMemo(() => new THREE.Vector3(-0.8, 0.1, 0), []);
  const currentLook = useMemo(() => new THREE.Vector3(-0.8, 0.1, 0), []);
  const pointerOffset = useMemo(() => new THREE.Vector2(0, 0), []);
  const colorA = useMemo(() => new THREE.Color(), []);
  const colorB = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const damp = reducedMotion ? 1 : 1 - Math.exp(-4.2 * dt);

    const { a, b, eased } = sampleChapterPose(universeState.scrollProgress);

    // Subtle fine-pointer parallax on desktop only
    if (!isMobile && !reducedMotion) {
      pointerOffset.x = THREE.MathUtils.lerp(pointerOffset.x, state.pointer.x * 0.55, 0.06);
      pointerOffset.y = THREE.MathUtils.lerp(pointerOffset.y, state.pointer.y * 0.35, 0.06);
    } else {
      pointerOffset.set(0, 0);
    }

    targetPos.set(
      THREE.MathUtils.lerp(a.position[0], b.position[0], eased) + pointerOffset.x,
      THREE.MathUtils.lerp(a.position[1], b.position[1], eased) + pointerOffset.y + (isMobile ? 0.4 : 0),
      THREE.MathUtils.lerp(a.position[2], b.position[2], eased),
    );

    targetLook.set(
      THREE.MathUtils.lerp(a.lookAt[0], b.lookAt[0], eased) + pointerOffset.x * 0.35,
      THREE.MathUtils.lerp(a.lookAt[1], b.lookAt[1], eased) + pointerOffset.y * 0.25,
      THREE.MathUtils.lerp(a.lookAt[2], b.lookAt[2], eased),
    );

    camera.position.lerp(targetPos, damp);
    currentLook.lerp(targetLook, damp);
    camera.lookAt(currentLook);

    if (fogRef.current) {
      colorA.set(a.fogColor);
      colorB.set(b.fogColor);
      fogRef.current.color.copy(colorA).lerp(colorB, eased);
      fogRef.current.density = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, eased);
    }

    if (accentLightRef.current) {
      accentLightRef.current.intensity = THREE.MathUtils.lerp(
        accentLightRef.current.intensity,
        THREE.MathUtils.lerp(a.accentIntensity, b.accentIntensity, eased),
        damp,
      );
      accentLightRef.current.position.set(
        camera.position.x + 3.5,
        camera.position.y + 2.5,
        camera.position.z - 6.0,
      );
    }
  });

  return (
    <>
      <color attach="background" args={["#03060f"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#03060f", 0.022]} />

      {/* Procedural studio space IBL reflections for metallic silver & obsidian */}
      <Environment resolution={isMobile ? 128 : 256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#d8e9ff"
          scale={[14, 6, 1]}
          position={[0, 8, -4]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#2b84ff"
          scale={[10, 12, 1]}
          position={[-10, 2, -6]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.5}
          color="#8fb6e8"
          scale={8}
          position={[10, -3, -12]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </Environment>

      <ambientLight intensity={0.28} color="#8fb2e6" />
      <directionalLight position={[8, 12, 6]} intensity={1.65} color="#dcebff" />
      <directionalLight position={[-10, -4, -14]} intensity={0.95} color="#2c7dff" />
      <pointLight ref={accentLightRef} color="#4ea8ff" intensity={2.2} distance={24} decay={2} />

      <AtmosphericDome reducedMotion={reducedMotion} />
      <CosmicDustField isMobile={isMobile} reducedMotion={reducedMotion} />

      {/* Central Signature Object — Sovereign Resonance Astrolabe */}
      <SovereignCoreModel
        position={isMobile ? [0.1, 1.45, -1.8] : [0.35, 0.2, -1.2]}
        scale={isMobile ? 0.68 : 1.05}
        reducedMotion={reducedMotion}
      />

      {/* Distant Celestial Ring World, Architectural Monoliths & Instanced Satellites */}
      <CelestialStructures isMobile={isMobile} reducedMotion={reducedMotion} />

      {/* Skills Constellation Nexus integrated into the world corridor */}
      <ConstellationNexus reducedMotion={reducedMotion} />
    </>
  );
}
