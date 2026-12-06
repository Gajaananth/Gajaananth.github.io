import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { CHAPTER_ORDER, CITADEL_STATIONS } from "../../../data/stations";
import { buildCitadelSplines, citadelState, subscribeStationChange } from "./citadelSpline";
import {
  CITADEL_BUNDLES,
  clearBundleCache,
  preloadBundle,
  shouldDisposeBundle,
  shouldMountBundle,
  type BundleId,
} from "./citadelBundles";
import { SignalTowerBeam } from "./SignalTowerBeam";
import {
  AnnexGreyboxFallback,
  ArchiveGreyboxFallback,
  ArrivalGreyboxFallback,
  BridgeTowerGreyboxFallback,
  FoundryGreyboxFallback,
  GardenGreyboxFallback,
} from "./GreyboxFallbacks";

const ChapterArrival = lazy(() => import("./ChapterArrival"));
const ChapterArchive = lazy(() => import("./ChapterArchive"));
const ChapterFoundry = lazy(() => import("./ChapterFoundry"));
const ChapterGarden = lazy(() => import("./ChapterGarden"));
const ChapterAnnex = lazy(() => import("./ChapterAnnex"));
const ChapterBridgeTower = lazy(() => import("./ChapterBridgeTower"));

const DOWNRANGE_GATE_ZS = [-30.5, -86.5, -108.5, -133.5, -154.5];

declare global {
  interface Window {
    __citadelMetrics?: {
      drawCalls: number;
      triangles: number;
      fps: number;
      frameMs: number;
      camZ: number;
      activeChapterIdx: number;
      activeStationId: string;
      lod: "high" | "low";
      mountedBundles: BundleId[];
    };
  }
}

interface CitadelSceneProps {
  isMobile?: boolean;
  isLowTier?: boolean;
  reducedMotion?: boolean;
}

export default function CitadelScene({
  isMobile = false,
  isLowTier = false,
  reducedMotion = false,
}: CitadelSceneProps) {
  const { camera, size, gl } = useThree();
  const isPortrait = size.height > size.width;
  const lowMode = isMobile || isLowTier;
  const lod: "high" | "low" = lowMode ? "low" : "high";

  const [stationSnap, setStationSnap] = useState(() => {
    const idx = citadelState.activeStationIndex;
    const st = CITADEL_STATIONS[idx] ?? CITADEL_STATIONS[0];
    return {
      index: idx,
      id: st.id,
      chapterId: st.chapterId,
      indexInChapter: st.indexInChapter,
    };
  });

  useEffect(() => {
    return subscribeStationChange((idx, st) => {
      setStationSnap({
        index: idx,
        id: st.id,
        chapterId: st.chapterId,
        indexInChapter: st.indexInChapter,
      });
    });
  }, []);

  const activeChapterIdx = useMemo(() => {
    const found = CHAPTER_ORDER.findIndex((c) => c.id === stationSnap.chapterId);
    return found >= 0 ? found : 0;
  }, [stationSnap.chapterId]);

  const mountedSet = useMemo(() => {
    const active: BundleId[] = [];
    for (const b of CITADEL_BUNDLES) {
      if (shouldMountBundle(b, activeChapterIdx, lowMode)) active.push(b.id);
    }
    return active;
  }, [activeChapterIdx, lowMode]);

  // Preload next chapter bundle ahead of camera; dispose stale bundles 2+ behind (1+ on phone)
  const prevMountedRef = useRef<Set<BundleId>>(new Set());
  useEffect(() => {
    const nextBundle = CITADEL_BUNDLES.find((b) => b.minChapter === activeChapterIdx + 1);
    if (nextBundle) {
      preloadBundle(nextBundle.id, lod);
    }

    for (const b of CITADEL_BUNDLES) {
      if (shouldDisposeBundle(b, activeChapterIdx, lowMode) && prevMountedRef.current.has(b.id)) {
        clearBundleCache(b.id, lod);
      }
    }
    prevMountedRef.current = new Set(mountedSet);
  }, [activeChapterIdx, lod, lowMode, mountedSet]);

  const fogRef = useRef<THREE.FogExp2>(null);
  const splines = useMemo(() => buildCitadelSplines(isPortrait), [isPortrait]);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0.35, 0), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const pointerOffset = useMemo(() => new THREE.Vector2(), []);
  const colorA = useMemo(() => new THREE.Color(), []);
  const colorB = useMemo(() => new THREE.Color(), []);

  // Telemetry accumulators
  const fpsAccRef = useRef({ frames: 0, elapsed: 0, fps: 60 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const splineT = Math.max(0, Math.min(1, citadelState.splineT));
    const stIdx = Math.max(0, Math.min(CITADEL_STATIONS.length - 1, citadelState.activeStationIndex));
    const st = CITADEL_STATIONS[stIdx];
    const nextSt = CITADEL_STATIONS[Math.min(CITADEL_STATIONS.length - 1, stIdx + 1)];

    splines.positionCurve.getPoint(splineT, targetPos);
    splines.lookCurve.getPoint(splineT, targetLook);

    if (!isMobile && !isLowTier && !reducedMotion) {
      pointerOffset.x = THREE.MathUtils.lerp(pointerOffset.x, state.pointer.x * 0.35, 0.06);
      pointerOffset.y = THREE.MathUtils.lerp(pointerOffset.y, state.pointer.y * 0.22, 0.06);
      targetPos.x += pointerOffset.x;
      targetPos.y += pointerOffset.y;
    }

    const jumpDist = targetPos.distanceTo(camera.position);
    const boost = performance.now() < citadelState.flyBoostUntil ? 9.5 : 5.5;
    const damp = reducedMotion || jumpDist > 22 ? 1 : 1 - Math.exp(-boost * dt);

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

    // Update FPS / draw-call telemetry every ~250ms
    const acc = fpsAccRef.current;
    acc.frames += 1;
    acc.elapsed += Math.max(0.001, delta);
    if (acc.elapsed >= 0.25) {
      acc.fps = Math.round((acc.frames / acc.elapsed) * 10) / 10;
      const frameMs = Math.round((acc.elapsed / acc.frames) * 1000);
      acc.frames = 0;
      acc.elapsed = 0;
      window.__citadelMetrics = {
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        fps: acc.fps,
        frameMs,
        camZ: Math.round(camera.position.z * 10) / 10,
        activeChapterIdx,
        activeStationId: stationSnap.id,
        lod,
        mountedBundles: mountedSet,
      };
    }
  });

  const has = (id: BundleId) => mountedSet.includes(id);

  return (
    <>
      <color attach="background" args={["#02040a"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#030714", 0.023]} />

      {/* Lightweight shared environment & rim lights for brushed silver highlights (zero shadows) */}
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#dcebff" scale={[14, 4, 1]} position={[0, 10, 4]} rotation={[Math.PI / 2, 0, 0]} />
        <Lightformer form="rect" intensity={1.9} color="#9fd0ff" scale={[4, 12, 1]} position={[8, 4, 2]} rotation={[0, -Math.PI / 3, 0]} />
        <Lightformer form="rect" intensity={2.1} color="#3b8eff" scale={[4, 12, 1]} position={[-8, 4, -6]} rotation={[0, Math.PI / 2.5, 0]} />
      </Environment>

      <ambientLight intensity={0.44} color="#86aae0" />
      <directionalLight position={[7, 14, 9]} intensity={1.6} color="#e6f1ff" />
      <directionalLight position={[-8, 8, -40]} intensity={1.25} color="#4ea8ff" />

      {/* Down-range transition gate silhouettes merged/instanced cleanly across chapters */}
      {DOWNRANGE_GATE_ZS.map((gz, gIdx) => {
        const gateMinCh = gIdx + 1;
        const visibleGate = Math.abs(activeChapterIdx - gateMinCh) <= 1 || activeChapterIdx === gateMinCh + 1;
        return (
          <group key={gz} position={[0, 0, gz]} visible={visibleGate}>
            <mesh position={[-3.4, 2.2, 0]}>
              <boxGeometry args={[0.8, 6.2, 1.1]} />
              <meshStandardMaterial color="#0b1222" metalness={0.78} roughness={0.34} />
            </mesh>
            <mesh position={[3.4, 2.2, 0]}>
              <boxGeometry args={[0.8, 6.2, 1.1]} />
              <meshStandardMaterial color="#0b1222" metalness={0.78} roughness={0.34} />
            </mesh>
            <mesh position={[0, 5.1, 0]}>
              <boxGeometry args={[8.2, 0.85, 1.25]} />
              <meshStandardMaterial color="#14223d" metalness={0.82} roughness={0.3} />
            </mesh>
            <mesh position={[0, 4.64, 0.56]}>
              <boxGeometry args={[5.8, 0.06, 0.06]} />
              <meshBasicMaterial color="#4ea8ff" />
            </mesh>
          </group>
        );
      })}

      {/* Persistent Signal Tower horizon beam visible from Chapter 1 onward */}
      <SignalTowerBeam
        position={[0, 38, -165]}
        height={74}
        bottomRadius={0.96}
        topRadius={0.22}
        intensity={activeChapterIdx >= 5 ? 0.78 : 0.4}
        reducedMotion={reducedMotion}
      />

      {/* Chapter 0-1: Arrival (Core Armillary + Dais + Hero Gate) */}
      {has("core-arrival") && (
        <Suspense fallback={<ArrivalGreyboxFallback />}>
          <ChapterArrival
            lod={lod}
            activeChapterIdx={activeChapterIdx}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}

      {/* Chapter 2: Archive Halls (Merged Hall Modules + Shader-mapped Relics) */}
      {has("archive") && (
        <Suspense fallback={<ArchiveGreyboxFallback />}>
          <ChapterArchive
            lod={lod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}

      {/* Chapter 3: The Foundry (Merged Gantry + Strictly Culled Vault Bays) */}
      {has("foundry") && (
        <Suspense fallback={<FoundryGreyboxFallback />}>
          <ChapterFoundry
            lod={lod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            activeStationInChapter={stationSnap.indexInChapter}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}

      {/* Chapter 4: Neural Garden (Dense Instanced Nodes/Filaments/Junctions + Side Tending Arm) */}
      {has("garden") && (
        <Suspense fallback={<GardenGreyboxFallback />}>
          <ChapterGarden
            lod={lod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            activeStationInChapter={stationSnap.indexInChapter}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}

      {/* Chapter 4B: Credential Vault Annex (Merged Alcoves + Active Neighbor Seals) */}
      {has("annex") && (
        <Suspense fallback={<AnnexGreyboxFallback />}>
          <ChapterAnnex
            lod={lod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            activeStationInChapter={stationSnap.indexInChapter}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}

      {/* Chapter 5 & 6: Long Bridge + Chasm + Skyline + Signal Tower */}
      {has("bridge-tower") && (
        <Suspense fallback={<BridgeTowerGreyboxFallback />}>
          <ChapterBridgeTower
            lod={lod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}
    </>
  );
}
