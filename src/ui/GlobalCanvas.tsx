import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useIsMobile } from "../hooks/useMediaQuery";
import { useReducedMotion } from "../hooks/useReducedMotion";
import {
  CITADEL_CHAPTERS,
  citadelState,
  mapScrollToSplineT,
  type SectionKnot,
} from "../components/3d/citadel/citadelSpline";

const CitadelGreyboxScene = lazy(() => import("../components/3d/citadel/CitadelGreyboxScene"));

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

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

function computeSectionKnots(): SectionKnot[] {
  const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const count = CITADEL_CHAPTERS.length;
  const knots: SectionKnot[] = [];

  const totalWaypoints = count; // CITADEL_CHAPTERS index 1..N-1 follow the inserted Hero->About arc waypoint
  CITADEL_CHAPTERS.forEach((chapter, idx) => {
    const el = document.getElementById(chapter.sectionId);
    const splineT = idx === 0 ? 0 : (idx + 1) / totalWaypoints;
    if (!el) {
      knots.push({ scrollNorm: splineT, splineT });
      return;
    }
    const rect = el.getBoundingClientRect();
    const topAbs = rect.top + window.scrollY;
    // Focus near top-third of each section so hero/tall grids arrive cleanly in frame
    const focusY = idx === 0 ? 0 : Math.max(0, topAbs - window.innerHeight * 0.12);
    const scrollNorm = Math.max(0, Math.min(1, focusY / docHeight));
    knots.push({ scrollNorm, splineT });
  });

  // Guarantee monotonic order
  for (let i = 1; i < knots.length; i++) {
    if (knots[i].scrollNorm <= knots[i - 1].scrollNorm) {
      knots[i].scrollNorm = Math.min(1, knots[i - 1].scrollNorm + 0.01);
    }
  }
  return knots;
}

export default function GlobalCanvas() {
  const isMobile = useIsMobile();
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
    let knots = computeSectionKnots();
    let raf = 0;

    const syncScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollNorm = docHeight > 0 ? Math.max(0, Math.min(1, window.scrollY / docHeight)) : 0;
      citadelState.scrollProgress = scrollNorm;
      citadelState.splineT = mapScrollToSplineT(scrollNorm, knots);
      raf = 0;
    };

    const recalcKnots = () => {
      knots = computeSectionKnots();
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
          camera={{ position: [1.35, 0.75, 10.6], fov: isMobile ? 56 : 45, near: 0.1, far: 240 }}
          dpr={isMobile ? [1, 1.25] : [1, 1.75]}
          frameloop={tabHidden ? "never" : "always"}
          eventSource={eventSource}
          eventPrefix="client"
          gl={{
            antialias: !isMobile,
            alpha: false,
            powerPreference: isMobile ? "low-power" : "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.1,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <Suspense fallback={null}>
            <CitadelGreyboxScene isMobile={isMobile} reducedMotion={reducedMotion} />
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
