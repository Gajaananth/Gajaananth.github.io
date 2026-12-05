import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useIsMobile } from "../hooks/useMediaQuery";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { universeState } from "../components/3d/universe/universeState";

const UniverseScene = lazy(() => import("../components/3d/universe/UniverseScene"));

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
    let raf = 0;
    const syncScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      universeState.scrollProgress = docHeight > 0 ? Math.max(0, Math.min(1, window.scrollY / docHeight)) : 0;
      raf = 0;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(syncScroll);
    };
    const onVisibility = () => setTabHidden(document.visibilityState === "hidden");

    syncScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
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
          camera={{ position: [0.6, 0.4, 9.2], fov: isMobile ? 54 : 46, near: 0.1, far: 220 }}
          dpr={isMobile ? [1, 1.25] : [1, 1.75]}
          frameloop={tabHidden ? "never" : "always"}
          eventSource={eventSource}
          eventPrefix="client"
          gl={{
            antialias: !isMobile,
            alpha: false,
            powerPreference: isMobile ? "low-power" : "high-performance",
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
          <Suspense fallback={null}>
            <UniverseScene isMobile={isMobile} reducedMotion={reducedMotion} />
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
