import { useEffect, useState } from "react";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { CHAPTER_LORE } from "../data/lore";

interface LoadingScreenProps {
  onDone: () => void;
}

export default function LoadingScreen({ onDone }: LoadingScreenProps) {
  const reducedMotion = useReducedMotion();
  const [stage, setStage] = useState<"iris" | "name" | "out">("iris");

  useEffect(() => {
    if (reducedMotion) {
      const t = setTimeout(onDone, 180);
      return () => clearTimeout(t);
    }
    const t1 = setTimeout(() => setStage("name"), 300);
    const t2 = setTimeout(() => setStage("out"), 1800);
    const t3 = setTimeout(onDone, 2250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onDone, reducedMotion]);

  const handleSkip = () => {
    setStage("out");
    setTimeout(onDone, 180);
  };

  return (
    <div
      className={`loading-screen ${stage === "out" ? "loading-screen-out" : ""}`}
      role="status"
      aria-label="Entering The Signal Citadel"
    >
      <div className="loading-scan-line" aria-hidden="true" />
      <div className="loading-astrolabe" aria-hidden="true">
        <div className="loading-ring-outer" />
        <div className="loading-ring-mid" />
        <div className="loading-ring-inner" />
        <div className="loading-core-diamond">
          <span>GN</span>
        </div>
      </div>

      <div className={`loading-tag ${stage !== "iris" ? "loading-tag-visible" : ""}`}>
        {CHAPTER_LORE.void.primary}
      </div>

      <div className={`loading-name ${stage !== "iris" ? "loading-name-visible" : ""}`}>
        GAJAANANTH
      </div>

      <button type="button" className="loading-skip" onClick={handleSkip}>
        Skip intro
      </button>
    </div>
  );
}
