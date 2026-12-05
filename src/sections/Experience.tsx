import { useEffect, useRef, useState } from "react";
import GlassPanel from "../ui/GlassPanel";
import { experience } from "../data/experience";
import { CHAPTER_LORE } from "../data/lore";
import { useActiveStation } from "../hooks/useActiveStation";
import { detectWebGL } from "../utils/webgl";
import { citadelState } from "../components/3d/citadel/citadelSpline";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function jumpToSpan(index: number) {
  const el = document.getElementById("experience");
  if (!el) return;
  citadelState.flyBoostUntil = performance.now() + 900;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const slice = (el.offsetHeight - window.innerHeight * 0.35) / experience.length;
  window.scrollTo({ top: top + index * slice + 20, behavior: "smooth" });
}

function AllExperienceDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="project-modal all-items-modal glass-panel"
      aria-labelledby="all-exp-title"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <button
        type="button"
        className="project-modal-close"
        onClick={() => dialogRef.current?.close()}
        aria-label="Close all experience view"
        autoFocus
      >
        ×
      </button>
      <div className="all-items-body">
        <span className="heading-tag">Experience</span>
        <h1 id="all-exp-title">A track record of building real products.</h1>
        <div className="timeline">
          <div className="timeline-track" aria-hidden="true" />
          {experience.map((item) => (
            <div key={item.id} className="timeline-item">
              <div className="timeline-dot" aria-hidden="true" />
              <span className="timeline-year">{item.year}</span>
              <GlassPanel className="timeline-card" tilt={false}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </GlassPanel>
            </div>
          ))}
        </div>
      </div>
    </dialog>
  );
}

export default function Experience() {
  const [showAll, setShowAll] = useState(false);
  const [webglEnabled] = useState(() => detectWebGL());
  const { station } = useActiveStation();

  const activeIdx =
    station.chapterId === "experience"
      ? Math.min(experience.length - 1, Math.max(0, station.indexInChapter))
      : 0;
  const activeItem = experience[activeIdx];
  const isLeftPylon = activeIdx % 2 === 0;

  if (!webglEnabled) {
    return (
      <section id="experience" className="section">
        <div className="container">
          <div className="section-header">
            <span className="heading-tag">Experience</span>
            <h2>A track record of building real products.</h2>
          </div>
          <div className="timeline">
            <div className="timeline-track" aria-hidden="true" />
            {experience.map((item) => (
              <div key={item.id} className="timeline-item">
                <div className="timeline-dot" aria-hidden="true" />
                <span className="timeline-year">{item.year}</span>
                <GlassPanel className="timeline-card" tilt={false}>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </GlassPanel>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="experience"
      className="section station-track"
      style={{ "--station-track-svh": `${experience.length * 75}svh` } as React.CSSProperties}
    >
      <div className="station-sticky-stage">
        <div className="container">
          <div className="station-header-row">
            <div>
              <span className="heading-tag">Experience</span>
              <h2 className="station-chapter-title">A track record of building real products.</h2>
            </div>
            <div className="station-controls">
              <span className="station-counter">
                {pad2(activeIdx + 1)} / {pad2(experience.length)}
              </span>
              <button
                type="button"
                className="secondary-button station-view-all"
                onClick={() => setShowAll(true)}
              >
                View all experience ({experience.length})
              </button>
            </div>
          </div>

          <div className={`station-split ${isLeftPylon ? "station-split-right" : "station-split-left"}`}>
            <div className="station-viewport-window" aria-hidden="true">
              <span className="station-lore-chip">{CHAPTER_LORE.experience.primary}</span>
            </div>

            <div className="station-seal-stack">
              <GlassPanel key={activeItem.id} className="timeline-card station-card station-enter" tilt={false}>
                <span className="timeline-year">{activeItem.year}</span>
                <h3>{activeItem.title}</h3>
                <p>{activeItem.description}</p>
              </GlassPanel>

              <div className="station-stepper">
                {experience.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`station-dot-btn ${idx === activeIdx ? "active" : ""}`}
                    onClick={() => jumpToSpan(idx)}
                  >
                    {item.year}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAll && <AllExperienceDialog onClose={() => setShowAll(false)} />}
    </section>
  );
}
