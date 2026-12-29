import { useActiveStation } from "../hooks/useActiveStation";
import { citadelState } from "../components/3d/citadel/citadelSpline";
import QualityToggle from "./QualityToggle";

export default function StationHud() {
  const { station } = useActiveStation();

  const handleJump = (sectionId: string) => {
    citadelState.flyBoostUntil = performance.now() + 1400;
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <aside
      className={`station-hud ${station.chapterId === "contact" ? "station-hud-contact" : ""}`}
      aria-label="Page actions"
    >
      <button
        type="button"
        className="station-scroll-top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Scroll to top"
      >
        ↑
      </button>

      <div className="station-hud-actions">
        <QualityToggle />
        {station.chapterId !== "contact" && (
          <button
            type="button"
            className="station-skip-contact"
            onClick={() => handleJump("contact")}
          >
            Skip to contact ↓
          </button>
        )}
      </div>
    </aside>
  );
}
