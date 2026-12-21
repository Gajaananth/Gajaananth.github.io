import { useActiveStation } from "../hooks/useActiveStation";
import { CHAPTER_ORDER } from "../data/stations";
import { citadelState } from "../components/3d/citadel/citadelSpline";
import QualityToggle from "./QualityToggle";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export default function StationHud() {
  const { station } = useActiveStation();
  const chapterIndex = Math.max(0, CHAPTER_ORDER.findIndex((c) => c.id === station.chapterId));
  const chapterMeta = CHAPTER_ORDER[chapterIndex] ?? CHAPTER_ORDER[0];

  const handleJump = (sectionId: string) => {
    citadelState.flyBoostUntil = performance.now() + 1400;
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <aside className="station-hud" aria-label="Citadel navigation">
      <div className="station-hud-progress">
        <span className="station-hud-chapter">{chapterMeta.label}</span>
        {station.totalInChapter > 1 && (
          <span className="station-hud-counter">
            {pad2(station.indexInChapter + 1)} / {pad2(station.totalInChapter)}
          </span>
        )}
        <div className="station-hud-pips" aria-hidden="true">
          {CHAPTER_ORDER.map((c, idx) => (
            <span
              key={c.id}
              className={`station-hud-pip ${idx === chapterIndex ? "active" : idx < chapterIndex ? "passed" : ""}`}
            />
          ))}
        </div>
      </div>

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
