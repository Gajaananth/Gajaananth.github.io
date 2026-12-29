import { useEffect, useRef, useState } from "react";
import { CHAPTER_ORDER, type ChapterId } from "../data/stations";
import { useActiveStation } from "../hooks/useActiveStation";
import type { QualityTier } from "../lib/qualityTier";

const CHAPTER_STILL_MAP: Record<ChapterId, string> = {
  hero: "arrival",
  about: "archive",
  projects: "foundry",
  skills: "garden",
  badges: "annex",
  achievements: "annex",
  experience: "bridge",
  contact: "tower",
};

interface FallbackStillsBackdropProps {
  reducedMotion: boolean;
  tier?: QualityTier;
}

export default function FallbackStillsBackdrop({
  reducedMotion,
  tier = "fallback",
}: FallbackStillsBackdropProps) {
  const { station } = useActiveStation();
  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== "undefined" ? window.innerHeight > window.innerWidth : false,
  );
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onResize = () => setIsPortrait(window.innerHeight > window.innerWidth);
    onResize();
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);

  // Gentle scroll + pointer CSS parallax (off under prefers-reduced-motion)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    if (reducedMotion) {
      el.style.setProperty("--px", "0px");
      el.style.setProperty("--py", "0px");
      return;
    }

    let pointerX = 0;
    let pointerY = 0;
    let raf = 0;

    const update = () => {
      raf = 0;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollNorm = Math.max(0, Math.min(1, window.scrollY / docH));
      const scrollDriftY = ((scrollNorm * 7) % 1 - 0.5) * -18;
      el.style.setProperty("--px", `${(pointerX * -12).toFixed(2)}px`);
      el.style.setProperty("--py", `${(pointerY * -10 + scrollDriftY).toFixed(2)}px`);
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      pointerY = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      schedule();
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pointermove", onPointerMove);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reducedMotion]);

  // Keep telemetry contract consistent even when WebGL is inactive
  useEffect(() => {
    const activeChapterIdx = Math.max(
      0,
      CHAPTER_ORDER.findIndex((c) => c.id === station.chapterId),
    );
    window.__citadelMetrics = {
      drawCalls: 0,
      triangles: 0,
      fps: 0,
      frameMs: 0,
      camZ: 0,
      activeChapterIdx,
      activeStationId: station.id,
      lod: "fallback",
      tier,
      mountedBundles: [],
    };
  }, [station.chapterId, station.id, tier]);

  const orientation = isPortrait ? "portrait" : "landscape";
  const activeIdx = Math.max(
    0,
    CHAPTER_ORDER.findIndex((c) => c.id === station.chapterId),
  );

  return (
    <div
      ref={stageRef}
      className={`fallback-stills-stage ${reducedMotion ? "reduced-motion" : ""}`}
      data-testid="fallback-stills-stage"
      data-tier={tier}
      aria-hidden="true"
    >
      {CHAPTER_ORDER.map((ch, idx) => {
        const stillKey = CHAPTER_STILL_MAP[ch.id];
        const isActive = idx === activeIdx;
        const shouldRenderImg = Math.abs(idx - activeIdx) <= 1;
        return (
          <div
            key={ch.id}
            className={`fallback-still-layer ${isActive ? "active" : ""}`}
          >
            {shouldRenderImg && (
              <img
                src={`/fallback/${stillKey}-${orientation}.webp`}
                alt=""
                className="fallback-still-img"
                loading={isActive ? "eager" : "lazy"}
                decoding="async"
              />
            )}
          </div>
        );
      })}
      <div className="fallback-still-scrim" />
    </div>
  );
}
