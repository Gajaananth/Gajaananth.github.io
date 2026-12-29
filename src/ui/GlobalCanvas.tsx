import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useIsMobile } from "../hooks/useMediaQuery";
import { useReducedMotion } from "../hooks/useReducedMotion";
import {
  reportWebGLContextLost,
  reportWebGLContextRestored,
  noteScrollActivity,
  useQualityTier,
} from "../lib/qualityTier";
import {
  citadelState,
  computeStationKnots,
  resolveStationProgress,
  setActiveStation,
} from "../components/3d/citadel/citadelSpline";
import CitadelGreyboxScene from "../components/3d/citadel/CitadelGreyboxScene";
import FallbackStillsBackdrop from "./FallbackStillsBackdrop";
import {
  CITADEL_BUNDLES,
  getBundleLod,
  preloadBundle,
} from "../components/3d/citadel/citadelBundles";

const CitadelScene = lazy(() => import("../components/3d/citadel/CitadelScene"));

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export default function GlobalCanvas() {
  const isMobile = useIsMobile();
  const reducedMotion = useReducedMotion();
  const {
    tier,
    override,
    spec,
    lowStruggling,
    contextLost,
    repeatedContextLoss,
  } = useQualityTier();

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== "undefined" && document.visibilityState === "hidden",
  );
  const [canvasInView, setCanvasInView] = useState(true);
  const [crossfading, setCrossfading] = useState(false);
  const [eventSource] = useState<HTMLElement | undefined>(() =>
    typeof document !== "undefined" ? (document.getElementById("root") ?? document.body) : undefined,
  );

  useEffect(() => {
    CITADEL_BUNDLES.forEach((bundle) => {
      if (bundle.maxChapter <= 1) {
        preloadBundle(
          bundle.id,
          getBundleLod(bundle.id, spec.heroLod, spec.chapterLod),
        );
      }
    });
  }, [spec.heroLod, spec.chapterLod]);

  const triggerChapterCrossfade = useCallback(() => {
    setCrossfading(true);
    window.setTimeout(() => setCrossfading(false), 320);
  }, []);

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
      noteScrollActivity();
      if (!raf) raf = window.requestAnimationFrame(syncScroll);
    };
    const onVisibility = () => setTabHidden(document.visibilityState === "hidden");

    recalcKnots();
    const ro = new ResizeObserver(recalcKnots);
    ro.observe(document.body);

    const container = containerRef.current;
    const io =
      container && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => setCanvasInView(entry.isIntersecting || entry.intersectionRatio > 0),
            { threshold: 0.01 },
          )
        : null;
    if (io && container) io.observe(container);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", recalcKnots, { passive: true });
    window.addEventListener("orientationchange", recalcKnots, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      ro.disconnect();
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", recalcKnots);
      window.removeEventListener("orientationchange", recalcKnots);
      document.removeEventListener("visibilitychange", onVisibility);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const showFallbackOnly = tier === "fallback" || repeatedContextLoss;
  const cap30Fps =
    tier === "low" && (isMobile || lowStruggling) && !reducedMotion;
  const frameloop: "always" | "demand" | "never" =
    tabHidden || !canvasInView || contextLost
      ? "never"
      : reducedMotion || cap30Fps
        ? "demand"
        : "always";

  const attachContextHandlers = useCallback((el: HTMLCanvasElement) => {
    if (canvasElRef.current === el) return;
    canvasElRef.current = el;
    el.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      reportWebGLContextLost();
    });
    el.addEventListener("webglcontextrestored", () => {
      reportWebGLContextRestored();
    });
  }, []);

  const fallbackEl = <FallbackStillsBackdrop reducedMotion={reducedMotion} tier={tier} />;

  return (
    <div ref={containerRef} className="global-ambient" aria-hidden="true">
      {showFallbackOnly ? (
        fallbackEl
      ) : (
        <WebGLErrorBoundary fallback={fallbackEl}>
          <Canvas
            camera={{ position: [0.35, 0.75, 11.4], fov: isMobile ? 56 : 45, near: 0.1, far: 250 }}
            dpr={spec.effectiveDpr}
            frameloop={frameloop}
            eventSource={eventSource}
            eventPrefix="client"
            gl={{
              antialias: spec.antialias,
              alpha: false,
              powerPreference: tier === "low" ? "low-power" : "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.12,
            }}
            onCreated={({ gl }) => {
              attachContextHandlers(gl.domElement);
            }}
          >
            <Suspense
              fallback={
                <CitadelGreyboxScene
                  isMobile={tier === "low" || isMobile}
                  reducedMotion={reducedMotion}
                />
              }
            >
              <CitadelScene
                spec={spec}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
                autoAdapt={override === "auto"}
                cap30Fps={cap30Fps}
                onChapterCrossfade={triggerChapterCrossfade}
              />
            </Suspense>
          </Canvas>
          {contextLost && (
            <div className="context-lost-overlay">
              {fallbackEl}
            </div>
          )}
        </WebGLErrorBoundary>
      )}
      {reducedMotion && (
        <div className={`reduced-motion-crossfade ${crossfading ? "active" : ""}`} />
      )}
    </div>
  );
}
