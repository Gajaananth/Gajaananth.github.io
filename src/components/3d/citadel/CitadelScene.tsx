import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { CHAPTER_ORDER, CITADEL_STATIONS } from "../../../data/stations";
import { CHAPTER_PALETTE, SECTION_PALETTE } from "../../../data/chapterPalette";
import {
  reportPerformanceDecline,
  reportPerformanceIncline,
  type QualityTier,
  type TierSpec,
} from "../../../lib/qualityTier";
import { buildCitadelSplines, citadelState, subscribeStationChange } from "./citadelSpline";
import {
  CITADEL_BUNDLES,
  clearBundleCache,
  getBundleLod,
  preloadBundle,
  shouldDisposeBundle,
  shouldMountBundle,
  type BundleId,
} from "./citadelBundles";
import { SignalTowerBeam } from "./SignalTowerBeam";
import ChapterAchievements from "./ChapterAchievements";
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

const DOWNRANGE_GATE_ZS = [-30.5, -86.5, -108.5, -127.5, -141.5, -166.5];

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
      lod: "high" | "low" | "fallback";
      tier?: QualityTier;
      heroLod?: "high" | "low";
      chapterLod?: "high" | "low";
      dprCap?: number;
      mountedBundles: BundleId[];
    };
  }
}

function DemandFrameBump() {
  const { invalidate } = useThree();
  useEffect(() => {
    invalidate();
  }, [invalidate]);
  return null;
}

interface CitadelSceneProps {
  spec: TierSpec;
  isMobile?: boolean;
  reducedMotion?: boolean;
  autoAdapt?: boolean;
  cap30Fps?: boolean;
  onChapterCrossfade?: () => void;
}

export default function CitadelScene({
  spec,
  isMobile = false,
  reducedMotion = false,
  autoAdapt = true,
  cap30Fps = false,
  onChapterCrossfade,
}: CitadelSceneProps) {
  const { camera, size, gl, invalidate } = useThree();
  const isPortrait = size.height > size.width;
  const twoBundleWindow = spec.maxBundles === 2 || (spec.tier === "medium" && isMobile);
  const heroLod = spec.heroLod;
  const chapterLod = spec.chapterLod;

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
  const activePalette = SECTION_PALETTE[stationSnap.chapterId];

  const prevChapterRef = useRef(activeChapterIdx);
  useEffect(() => {
    if (reducedMotion && prevChapterRef.current !== activeChapterIdx) {
      onChapterCrossfade?.();
    }
    prevChapterRef.current = activeChapterIdx;
  }, [activeChapterIdx, onChapterCrossfade, reducedMotion]);

  // Trigger clean on-demand frame render whenever state updates under reducedMotion
  useEffect(() => {
    if (reducedMotion) {
      invalidate();
    }
  }, [reducedMotion, stationSnap.index, spec.tier, size.width, size.height, invalidate]);

  // Throttle low-tier struggling devices to ~30fps
  useEffect(() => {
    if (!cap30Fps || reducedMotion) return;
    const id = window.setInterval(() => invalidate(), 33);
    return () => window.clearInterval(id);
  }, [cap30Fps, reducedMotion, invalidate]);

  const mountedSet = useMemo(() => {
    const active: BundleId[] = [];
    for (const b of CITADEL_BUNDLES) {
      if (shouldMountBundle(b, activeChapterIdx, twoBundleWindow)) active.push(b.id);
    }
    return active;
  }, [activeChapterIdx, twoBundleWindow]);
  const renderedBundles = useMemo(() => {
    return mountedSet;
  }, [mountedSet]);

  // Keep the mobile chapter window warm so reversing direction does not reload models.
  const prevMountedRef = useRef<Set<BundleId>>(new Set());
  useEffect(() => {
    const nextBundle = CITADEL_BUNDLES.find((b) => b.minChapter > activeChapterIdx);
    if (nextBundle) {
      preloadBundle(nextBundle.id, getBundleLod(nextBundle.id, heroLod, chapterLod));
    }
    const previousBundle = [...CITADEL_BUNDLES]
      .reverse()
      .find((b) => b.maxChapter < activeChapterIdx);
    if (previousBundle) {
      preloadBundle(previousBundle.id, getBundleLod(previousBundle.id, heroLod, chapterLod));
    }

    if (!isMobile) {
      for (const b of CITADEL_BUNDLES) {
        if (shouldDisposeBundle(b, activeChapterIdx, twoBundleWindow) && prevMountedRef.current.has(b.id)) {
          clearBundleCache(b.id, getBundleLod(b.id, heroLod, chapterLod));
        }
      }
    }
    prevMountedRef.current = new Set(mountedSet);
  }, [activeChapterIdx, heroLod, chapterLod, twoBundleWindow, isMobile, mountedSet]);

  const fogRef = useRef<THREE.FogExp2>(null);
  const splines = useMemo(() => buildCitadelSplines(isPortrait), [isPortrait]);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0.35, 0), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const pointerOffset = useMemo(() => new THREE.Vector2(), []);
  const colorA = useMemo(() => new THREE.Color(), []);
  const colorB = useMemo(() => new THREE.Color(), []);

  // Telemetry accumulators (disable gl.info.autoReset so EffectComposer multi-pass frames report full totals)
  const fpsAccRef = useRef({ frames: 0, elapsed: 0, fps: 60 });

  useEffect(() => {
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);

  useFrame((_, delta) => {
    const currentStationIndex = citadelState.activeStationIndex;
    if (currentStationIndex !== stationSnap.index) {
      const currentStation = CITADEL_STATIONS[currentStationIndex] ?? CITADEL_STATIONS[0];
      setStationSnap({
        index: currentStationIndex,
        id: currentStation.id,
        chapterId: currentStation.chapterId,
        indexInChapter: currentStation.indexInChapter,
      });
    }

    const acc = fpsAccRef.current;
    acc.frames += 1;
    acc.elapsed += Math.max(0.001, delta);
    if (acc.elapsed >= 0.25 || reducedMotion || !window.__citadelMetrics) {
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
        activeStationId: CITADEL_STATIONS[citadelState.activeStationIndex]?.id ?? stationSnap.id,
        lod: chapterLod,
        tier: spec.tier,
        heroLod,
        chapterLod,
        dprCap: spec.dprCap,
        mountedBundles: renderedBundles,
      };
    }
    gl.info.reset();
  }, -1);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const splineT = Math.max(0, Math.min(1, citadelState.splineT));
    const stIdx = Math.max(0, Math.min(CITADEL_STATIONS.length - 1, citadelState.activeStationIndex));
    const st = CITADEL_STATIONS[stIdx];
    const nextSt = CITADEL_STATIONS[Math.min(CITADEL_STATIONS.length - 1, stIdx + 1)];

    splines.positionCurve.getPoint(splineT, targetPos);
    splines.lookCurve.getPoint(splineT, targetLook);

    if (!isMobile && !spec.reducedEffects && !reducedMotion) {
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
      const targetDensity =
        st.fogDensity * (isPortrait ? 0.68 : 1) * (spec.reducedEffects ? 0.85 : 1);
      fogRef.current.density = THREE.MathUtils.lerp(fogRef.current.density, targetDensity, damp);
    }
  });

  const has = (id: BundleId) => renderedBundles.includes(id);

  return (
    <>
      <color attach="background" args={["#02040a"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#030714", 0.023]} />

      {autoAdapt && !reducedMotion && (
        <PerformanceMonitor
          bounds={() => [26, 52]}
          flipflops={3}
          onDecline={reportPerformanceDecline}
          onIncline={reportPerformanceIncline}
        />
      )}

      {/* Shared static IBL environment (frames=1 = zero per-frame draw calls, keeps silver highlights crisp on LOW) */}
      <Environment resolution={spec.tier === "high" ? 64 : spec.tier === "medium" ? 32 : spec.tier === "low" ? 16 : 16} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#dcebff" scale={[14, 4, 1]} position={[0, 10, 4]} rotation={[Math.PI / 2, 0, 0]} />
        <Lightformer form="rect" intensity={1.9} color="#9fd0ff" scale={[4, 12, 1]} position={[8, 4, 2]} rotation={[0, -Math.PI / 3, 0]} />
        <Lightformer form="rect" intensity={2.1} color="#3b8eff" scale={[4, 12, 1]} position={[-8, 4, -6]} rotation={[0, Math.PI / 2.5, 0]} />
      </Environment>

      <ambientLight intensity={spec.reducedEffects ? 0.52 : 0.44} color="#86aae0" />
      <directionalLight position={[7, 14, 9]} intensity={1.6} color="#e6f1ff" />
      <directionalLight position={[-8, 8, -40]} intensity={0.9} color={activePalette.accent} />
      <directionalLight position={[-7, 6, 6]} intensity={0.72} color={activePalette.rim} />

      {/* Down-range transition gate silhouettes merged/instanced cleanly across chapters */}
      {DOWNRANGE_GATE_ZS.map((gz, gIdx) => {
        const gateMinCh = gIdx + 1;
        const visibleGate = Math.abs(activeChapterIdx - gateMinCh) <= 1 || activeChapterIdx === gateMinCh + 1;
        return (
          <group key={gz} position={[0, 0, gz]} visible={visibleGate}>
            <mesh position={[-3.4, 2.2, 0]}>
              <boxGeometry args={[0.8, 6.2, 1.1]} />
              <meshStandardMaterial color="#1b2940" metalness={0.32} roughness={0.54} />
            </mesh>
            <mesh position={[3.4, 2.2, 0]}>
              <boxGeometry args={[0.8, 6.2, 1.1]} />
              <meshStandardMaterial color="#1b2940" metalness={0.32} roughness={0.54} />
            </mesh>
            <mesh position={[0, 5.1, 0]}>
              <boxGeometry args={[8.2, 0.85, 1.25]} />
              <meshStandardMaterial color="#2a3a56" metalness={0.3} roughness={0.56} />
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
        position={[0, 38, -180]}
        height={74}
        bottomRadius={0.96}
        topRadius={0.22}
        intensity={activeChapterIdx === 0 ? 0.56 : activeChapterIdx >= 6 ? 0.88 : 0.46}
        accentColor={CHAPTER_PALETTE.bridgeTower.accent}
        reducedMotion={reducedMotion}
      />

      {/* Chapter 0-1: Arrival (Core Armillary + Dais + Hero Gate — HIGH GLBs in HIGH & MEDIUM) */}
      {has("core-arrival") && (
        <Suspense fallback={<ArrivalGreyboxFallback />}>
          <DemandFrameBump />
          <ChapterArrival
            lod={heroLod}
            activeChapterIdx={activeChapterIdx}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}

      {/* Chapter 2: Archive Halls (LOW GLBs in MEDIUM & LOW) */}
      {has("archive") && (
        <Suspense fallback={<ArchiveGreyboxFallback />}>
          <DemandFrameBump />
          <ChapterArchive
            lod={chapterLod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            reducedMotion={reducedMotion}
            reducedInstances={spec.reducedInstances}
          />
        </Suspense>
      )}

      {/* Chapter 3: The Foundry */}
      {has("foundry") && (
        <Suspense fallback={<FoundryGreyboxFallback />}>
          <DemandFrameBump />
          <ChapterFoundry
            lod={chapterLod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            activeStationInChapter={stationSnap.indexInChapter}
            reducedMotion={reducedMotion}
            reducedInstances={spec.reducedInstances}
          />
        </Suspense>
      )}

      {/* Chapter 4: Neural Garden */}
      {has("garden") && (
        <Suspense fallback={<GardenGreyboxFallback />}>
          <DemandFrameBump />
          <ChapterGarden
            lod={chapterLod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            activeStationInChapter={stationSnap.indexInChapter}
            reducedMotion={reducedMotion}
            reducedInstances={spec.reducedInstances}
          />
        </Suspense>
      )}

      {/* Chapter 4B: Credential Vault Annex */}
      {has("annex") && (
        <Suspense fallback={<AnnexGreyboxFallback />}>
          <DemandFrameBump />
          <ChapterAnnex
            lod={chapterLod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            activeStationInChapter={stationSnap.indexInChapter}
            reducedMotion={reducedMotion}
            reducedInstances={spec.reducedInstances}
          />
        </Suspense>
      )}

      {activeChapterIdx === 5 && (
        <ChapterAchievements
          activeChapterIdx={activeChapterIdx}
          activeStationInChapter={stationSnap.indexInChapter}
          isPortrait={isPortrait}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Chapter 6 & 7: Long Bridge + Signal Tower (HIGH GLBs in HIGH & MEDIUM) */}
      {has("bridge-tower") && (
        <Suspense fallback={<BridgeTowerGreyboxFallback />}>
          <DemandFrameBump />
          <ChapterBridgeTower
            lod={heroLod}
            activeChapterIdx={activeChapterIdx}
            activeStationId={stationSnap.id}
            reducedMotion={reducedMotion}
            reducedInstances={spec.reducedInstances}
          />
        </Suspense>
      )}

      {/* Tiered post-processing: HIGH (bloom + vignette + grain), MEDIUM (light bloom with 3 levels), LOW (none) */}
      {spec.postprocessing === "full" && (
        <EffectComposer multisampling={0}>
          <Bloom luminanceThreshold={1.05} intensity={0.42} mipmapBlur />
          <Vignette eskil={false} offset={0.28} darkness={0.42} />
          <Noise opacity={0.025} />
        </EffectComposer>
      )}
      {spec.postprocessing === "light-bloom" && (
        <EffectComposer multisampling={0}>
          <Bloom luminanceThreshold={1.15} intensity={0.25} levels={3} mipmapBlur />
        </EffectComposer>
      )}
    </>
  );
}
