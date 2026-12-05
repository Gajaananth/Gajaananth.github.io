import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { SOCIALS } from "../data/socials";
import { useIsMobile } from "../hooks/useMediaQuery";

useGLTF.setDecoderPath("/draco/");

function HeroCoreAsset({
  lod,
  position,
  scale,
}: {
  lod: "high" | "low";
  position: [number, number, number];
  scale: number;
}) {
  const gltf = useGLTF(`/models/core-${lod}.glb`);
  const innerRef = useRef<THREE.Object3D | null>(null);
  const midRef = useRef<THREE.Object3D | null>(null);
  const outerRef = useRef<THREE.Object3D | null>(null);
  const orbitalRef = useRef<THREE.Object3D | null>(null);
  const heartRef = useRef<THREE.Object3D | null>(null);

  const scene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    innerRef.current = clone.getObjectByName("Core_Ring_Inner") ?? null;
    midRef.current = clone.getObjectByName("Core_Ring_Mid") ?? null;
    outerRef.current = clone.getObjectByName("Core_Ring_Outer") ?? null;
    orbitalRef.current = clone.getObjectByName("Core_Orbital_Notched") ?? null;
    heartRef.current = clone.getObjectByName("Core_Heart_Glow") ?? null;
    return clone;
  }, [gltf.scene]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    if (innerRef.current) innerRef.current.rotation.z += dt * 0.42;
    if (midRef.current) midRef.current.rotation.y -= dt * 0.3;
    if (outerRef.current) outerRef.current.rotation.x += dt * 0.22;
    if (orbitalRef.current) orbitalRef.current.rotation.z -= dt * 0.14;
    if (heartRef.current) heartRef.current.scale.setScalar(1 + Math.sin(t * 2.1) * 0.06);
  });

  return (
    <group position={position} scale={scale}>
      <primitive object={scene} />
      <pointLight color="#3f9cff" intensity={4.8} distance={10} decay={2} />
    </group>
  );
}

function HeroFoundryArmAsset({
  lod,
  position,
  scale,
}: {
  lod: "high" | "low";
  position: [number, number, number];
  scale: number;
}) {
  const armGltf = useGLTF(`/models/foundry-arm-${lod}.glb`);
  const propGltf = useGLTF(`/models/prop-map-pin-ring-${lod}.glb`);

  const baseRef = useRef<THREE.Object3D | null>(null);
  const shoulderRef = useRef<THREE.Object3D | null>(null);
  const elbowRef = useRef<THREE.Object3D | null>(null);
  const propRef = useRef<THREE.Object3D | null>(null);

  const scene = useMemo(() => {
    const clone = armGltf.scene.clone(true);
    baseRef.current = clone.getObjectByName("Joint_Base") ?? null;
    shoulderRef.current = clone.getObjectByName("Joint_Shoulder") ?? null;
    elbowRef.current = clone.getObjectByName("Joint_Elbow") ?? null;

    const socket = clone.getObjectByName("Socket_Payload");
    if (socket) {
      const propClone = propGltf.scene.clone(true);
      propClone.position.set(0, 0.1, 0);
      propClone.scale.setScalar(0.82);
      socket.add(propClone);
      propRef.current = propClone;
    }
    return clone;
  }, [armGltf.scene, propGltf.scene]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (baseRef.current) baseRef.current.rotation.y = Math.sin(t * 0.6) * 0.7;
    if (shoulderRef.current) shoulderRef.current.rotation.x = 0.4 + Math.sin(t * 0.9) * 0.28;
    if (elbowRef.current) elbowRef.current.rotation.x = -1.05 + Math.cos(t * 1.05) * 0.3;
    if (propRef.current) propRef.current.rotation.y = t * 0.8;
  });

  return (
    <group position={position} scale={scale}>
      <primitive object={scene} />
      <pointLight position={[0, 2.2, 0.8]} color="#5cb3ff" intensity={3.2} distance={8} decay={2} />
    </group>
  );
}

function HeroSignalTowerAsset({
  lod,
  position,
  scale,
}: {
  lod: "high" | "low";
  position: [number, number, number];
  scale: number;
}) {
  const towerGltf = useGLTF(`/models/signal-tower-${lod}.glb`);
  const pylonGltf = useGLTF(`/models/beacon-pylon-${lod}.glb`);

  const r1Ref = useRef<THREE.Object3D | null>(null);
  const r2Ref = useRef<THREE.Object3D | null>(null);
  const r3Ref = useRef<THREE.Object3D | null>(null);
  const pylonBodyRef = useRef<THREE.InstancedMesh>(null);
  const pylonCapRef = useRef<THREE.InstancedMesh>(null);
  const pylonGlowRef = useRef<THREE.InstancedMesh>(null);

  const towerScene = useMemo(() => {
    const clone = towerGltf.scene.clone(true);
    r1Ref.current = clone.getObjectByName("Tower_Ring_1") ?? null;
    r2Ref.current = clone.getObjectByName("Tower_Ring_2") ?? null;
    r3Ref.current = clone.getObjectByName("Tower_Ring_3") ?? null;
    return clone;
  }, [towerGltf.scene]);

  const pylonMeshes = useMemo(() => {
    const body = pylonGltf.scene.getObjectByName("Beacon_Pylon_Body") as THREE.Mesh;
    const cap = pylonGltf.scene.getObjectByName("Beacon_Pylon_Cap") as THREE.Mesh;
    const glow = pylonGltf.scene.getObjectByName("Beacon_Pylon_Glow") as THREE.Mesh;
    return { body, cap, glow };
  }, [pylonGltf.scene]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    SOCIALS.forEach((_, i) => {
      const ang = (i / SOCIALS.length) * Math.PI * 2 + Math.PI * 0.25;
      const r = 5.4;
      dummy.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      dummy.rotation.set(0, -ang + Math.PI * 0.5, 0);
      dummy.updateMatrix();
      pylonBodyRef.current?.setMatrixAt(i, dummy.matrix);
      pylonCapRef.current?.setMatrixAt(i, dummy.matrix);
      pylonGlowRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (pylonBodyRef.current) pylonBodyRef.current.instanceMatrix.needsUpdate = true;
    if (pylonCapRef.current) pylonCapRef.current.instanceMatrix.needsUpdate = true;
    if (pylonGlowRef.current) pylonGlowRef.current.instanceMatrix.needsUpdate = true;
  }, [pylonMeshes]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (r1Ref.current) r1Ref.current.rotation.y += dt * 0.35;
    if (r2Ref.current) r2Ref.current.rotation.y -= dt * 0.48;
    if (r3Ref.current) r3Ref.current.rotation.y += dt * 0.62;
  });

  return (
    <group position={position} scale={scale}>
      <primitive object={towerScene} />
      {/* Additive cone light shaft */}
      <mesh position={[0, 28, 0]}>
        <cylinderGeometry args={[0.25, 0.95, 30, 12, 1, true]} />
        <meshBasicMaterial
          color="#4ea8ff"
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {pylonMeshes.body && (
        <instancedMesh
          ref={pylonBodyRef}
          args={[pylonMeshes.body.geometry, pylonMeshes.body.material, SOCIALS.length]}
        />
      )}
      {pylonMeshes.cap && (
        <instancedMesh
          ref={pylonCapRef}
          args={[pylonMeshes.cap.geometry, pylonMeshes.cap.material, SOCIALS.length]}
        />
      )}
      {pylonMeshes.glow && (
        <instancedMesh
          ref={pylonGlowRef}
          args={[pylonMeshes.glow.geometry, pylonMeshes.glow.material, SOCIALS.length]}
        />
      )}
    </group>
  );
}

function ShowcaseStage({ isMobile, lod }: { isMobile: boolean; lod: "high" | "low" }) {
  const { camera, size } = useThree();
  const isPortrait = size.height > size.width;
  useEffect(() => {
    if (isPortrait) {
      camera.position.set(0, 0.6, 13.6);
      camera.lookAt(0, 0.1, 0);
    } else {
      camera.position.set(0.2, 1.9, 9.6);
      camera.lookAt(0.2, 1.1, -0.5);
    }
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = isPortrait || isMobile ? 52 : 44;
      camera.updateProjectionMatrix();
    }
  }, [camera, isPortrait, isMobile]);

  return (
    <>
      <HeroCoreAsset
        lod={lod}
        position={isPortrait ? [-0.1, 2.95, 0] : [-3.65, 1.35, 0]}
        scale={isPortrait ? 0.58 : 0.72}
      />
      <HeroFoundryArmAsset
        lod={lod}
        position={isPortrait ? [-0.95, -0.45, 0.4] : [0.15, -0.35, 0.8]}
        scale={isPortrait ? 0.78 : 1.15}
      />
      <HeroSignalTowerAsset
        lod={lod}
        position={isPortrait ? [1.25, -3.55, -0.4] : [4.05, -0.5, -2.4]}
        scale={isPortrait ? 0.22 : 0.33}
      />
    </>
  );
}

export default function AssetShowcaseTest() {
  const isMobile = useIsMobile();
  const initialLod = useMemo<"high" | "low">(() => {
    const q = new URLSearchParams(window.location.search).get("lod");
    return q === "low" ? "low" : "high";
  }, []);
  const [lod, setLod] = useState<"high" | "low">(initialLod);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#02040a", color: "#eef3fc" }}>
      <Canvas
        camera={{ position: [0.2, 1.9, 9.6], fov: 44, near: 0.1, far: 120 }}
        dpr={[1, 1.75]}
        gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
      >
        <color attach="background" args={["#02040a"]} />
        <fogExp2 attach="fog" args={["#030714", 0.025]} />
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.4} color="#dcebff" scale={[12, 6, 1]} position={[0, 8, 2]} rotation={[Math.PI / 2, 0, 0]} />
          <Lightformer form="rect" intensity={1.8} color="#2f84ff" scale={[10, 10, 1]} position={[-8, 2, -4]} rotation={[0, Math.PI / 2, 0]} />
        </Environment>
        <ambientLight intensity={0.35} color="#8fb2e6" />
        <directionalLight position={[6, 10, 8]} intensity={1.7} color="#e5f0ff" />
        <directionalLight position={[-8, 4, -6]} intensity={1.0} color="#3a8dff" />
        <Suspense fallback={null}>
          <ShowcaseStage isMobile={isMobile} lod={lod} />
        </Suspense>
      </Canvas>

      <div
        style={{
          position: "fixed",
          top: 16,
          left: 16,
          right: 16,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          pointerEvents: "none",
          fontFamily: "var(--font-mono)",
          fontSize: "0.75rem",
        }}
      >
        <span
          style={{
            padding: "8px 14px",
            borderRadius: 999,
            background: "rgba(4,8,18,0.8)",
            border: "1px solid rgba(190,212,240,0.22)",
          }}
        >
          PHASE 2B STEP 1 — HERO ASSETS ({lod.toUpperCase()} LOD)
        </span>
        <div style={{ display: "flex", gap: 8, pointerEvents: "auto" }}>
          <button
            type="button"
            className="station-dot-btn active"
            onClick={() => setLod((l) => (l === "high" ? "low" : "high"))}
          >
            Switch LOD ({lod === "high" ? "HIGH" : "LOW"})
          </button>
          <a href="/" className="station-dot-btn">
            Back to Greybox
          </a>
        </div>
      </div>
    </div>
  );
}
