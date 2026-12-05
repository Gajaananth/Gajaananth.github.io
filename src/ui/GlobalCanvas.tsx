import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useIsLowTierDevice, useIsMobile } from "../hooks/useMediaQuery";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { detectWebGL } from "../utils/webgl";
import {
  citadelState,
  computeStationKnots,
  resolveStationProgress,
  setActiveStation,
} from "../components/3d/citadel/citadelSpline";
import CitadelGreyboxScene from "../components/3d/citadel/CitadelGreyboxScene";

const CitadelScene = lazy(() => import("../components/3d/citadel/CitadelScene"));

class WebGLErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function FallbackSanctuary() {
  return <div className="universe-fallback" aria-hidden="true" />;
}

export default function GlobalCanvas() {
  const isMobile = useIsMobile();
  const isLowTier = useIsLowTierDevice();
  const lowMode = isMobile || isLowTier;
  const reducedMotion = useReducedMotion();
  const [webglReady] = useState(() => detectWebGL());
  const [contextLost, setContextLost] = useState(false);
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== "undefined" && document.visibilityState === "hidden",
  );
  const [eventSource] = useState<HTMLElement | undefined>(() =>
    typeof document !== "undefined" ? (document.getElementById("root") ?? document.body) : undefined,
  );

  useEffect(() => {
    let knots = computeStationKnots();
    let raf = 0;

    const syncScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollNorm = docHeight > 0 ? Math.max(0, Math.min(1, window.scrollY / docHeight)) : 0;
      const { splineT, activeIndex } = resolveStationProgress(scrollNorm, knots);
      citadelState.scrollProgress = scrollNorm;
      citadelState.splineT = splineT;
      setActiveStation(activeIndex);
      raf = 0;
    };

    const recalcKnots = () => {
      knots = computeStationKnots();
      syncScroll();
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(syncScroll);
    };
    const onVisibility = () => setTabHidden(document.visibilityState === "hidden");

    recalcKnots();
    const ro = new ResizeObserver(recalcKnots);
    ro.observe(document.body);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", recalcKnots, { passive: true });
    window.addEventListener("orientationchange", recalcKnots, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", recalcKnots);
      window.removeEventListener("orientationchange", recalcKnots);
      document.removeEventListener("visibilitychange", onVisibility);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  if (!webglReady || contextLost) {
    return (
      <div className="global-ambient" aria-hidden="true">
        <FallbackSanctuary />
      </div>
    );
  }

  return (
    <div className="global-ambient" aria-hidden="true">
      <WebGLErrorBoundary fallback={<FallbackSanctuary />}>
        <Canvas
          camera={{ position: [0.35, 0.75, 11.4], fov: isMobile ? 56 : 45, near: 0.1, far: 250 }}
          dpr={lowMode ? [1, 1.25] : [1, 1.75]}
          frameloop={tabHidden ? "never" : "always"}
          eventSource={eventSource}
          eventPrefix="client"
          gl={{
            antialias: !lowMode,
            alpha: false,
            powerPreference: lowMode ? "low-power" : "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <Suspense fallback={<CitadelGreyboxScene isMobile={lowMode} reducedMotion={reducedMotion} />}>
            <CitadelScene isMobile={isMobile} isLowTier={isLowTier} reducedMotion={reducedMotion} />
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
