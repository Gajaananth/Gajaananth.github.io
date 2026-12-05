import { useEffect, useRef, useState } from "react";
import GlassPanel from "../ui/GlassPanel";
import { badges } from "../data/badges";
import { CHAPTER_LORE } from "../data/lore";
import { useActiveStation } from "../hooks/useActiveStation";
import { detectWebGL } from "../utils/webgl";
import { citadelState } from "../components/3d/citadel/citadelSpline";

const BADGES_URL = "https://www.credly.com/users/nadarasa-gajaananth/badges/credly";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function jumpToSeal(index: number) {
  const el = document.getElementById("badges");
  if (!el) return;
  citadelState.flyBoostUntil = performance.now() + 900;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const slice = (el.offsetHeight - window.innerHeight * 0.35) / badges.length;
  window.scrollTo({ top: top + index * slice + 18, behavior: "smooth" });
}

function AllBadgesDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="project-modal all-items-modal glass-panel"
      aria-labelledby="all-badges-title"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <button
        type="button"
        className="project-modal-close"
        onClick={() => dialogRef.current?.close()}
        aria-label="Close all badges view"
        autoFocus
      >
        ×
      </button>
      <div className="all-items-body">
        <span className="heading-tag">Credentials</span>
        <h1 id="all-badges-title">Google Cloud badges and skills.</h1>
        <div className="badges-grid">
          {badges.map((badge) => (
            <a key={badge.id} className="badge-card glass-panel" href={BADGES_URL} target="_blank" rel="noopener noreferrer">
              <div className="badge-art">
                <img src={badge.image} alt="" loading="lazy" />
              </div>
              <div className="badge-copy">
                <span>{badge.issuer}</span>
                <h3>{badge.name}</h3>
              </div>
            </a>
          ))}
        </div>
        <div className="badges-action">
          <a className="primary-button" href={BADGES_URL} target="_blank" rel="noopener noreferrer">
            View all Credly badges
          </a>
        </div>
      </div>
    </dialog>
  );
}

export default function Badges() {
  const [showAll, setShowAll] = useState(false);
  const [webglEnabled] = useState(() => detectWebGL());
  const { station } = useActiveStation();

  const activeIdx =
    station.chapterId === "badges"
      ? Math.min(badges.length - 1, Math.max(0, station.indexInChapter))
      : 0;
  const activeBadge = badges[activeIdx];
  const isLeftSeal = activeIdx % 2 === 0;

  if (!webglEnabled) {
    return (
      <section id="badges" className="section">
        <div className="container">
          <div className="section-header">
            <span className="heading-tag">Credentials</span>
            <h2>Google Cloud badges and skills.</h2>
          </div>
          <div className="badges-grid">
            {badges.map((badge) => (
              <a key={badge.id} className="badge-card glass-panel" href={BADGES_URL} target="_blank" rel="noopener noreferrer">
                <div className="badge-art">
                  <img src={badge.image} alt="" loading="lazy" />
                </div>
                <div className="badge-copy">
                  <span>{badge.issuer}</span>
                  <h3>{badge.name}</h3>
                </div>
              </a>
            ))}
          </div>
          <div className="badges-action">
            <a className="primary-button" href={BADGES_URL} target="_blank" rel="noopener noreferrer">
              View all Credly badges
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="badges"
      className="section station-track"
      style={{ "--station-track-svh": `${badges.length * 45}svh` } as React.CSSProperties}
    >
      <div className="station-sticky-stage">
        <div className="container">
          <div className="station-header-row">
            <div>
              <span className="heading-tag">Credentials</span>
              <h2 className="station-chapter-title">Google Cloud badges and skills.</h2>
            </div>
            <div className="station-controls">
              <span className="station-counter">
                {pad2(activeIdx + 1)} / {pad2(badges.length)}
              </span>
              <button
                type="button"
                className="secondary-button station-view-all"
                onClick={() => setShowAll(true)}
              >
                View all badges ({badges.length})
              </button>
            </div>
          </div>

          <div className={`station-split ${isLeftSeal ? "station-split-right" : "station-split-left"}`}>
            <div className="station-viewport-window" aria-hidden="true">
              <span className="station-lore-chip">{CHAPTER_LORE.badges.secondary}</span>
            </div>

            <div className="station-seal-stack">
              <GlassPanel key={activeBadge.id} className="badge-card badge-seal-unlock station-card station-enter" tilt={false}>
                <div className="badge-art">
                  <img src={activeBadge.image} alt="" loading="eager" />
                </div>
                <div className="badge-copy">
                  <span>{activeBadge.issuer}</span>
                  <h3>{activeBadge.name}</h3>
                  <a className="project-link seal-credly-link" href={BADGES_URL} target="_blank" rel="noopener noreferrer">
                    View all Credly badges →
                  </a>
                </div>
              </GlassPanel>

              <div className="station-stepper">
                <button
                  type="button"
                  className="station-dot-btn"
                  disabled={activeIdx === 0}
                  onClick={() => jumpToSeal(Math.max(0, activeIdx - 1))}
                >
                  ← Prev seal
                </button>
                <button
                  type="button"
                  className="station-dot-btn"
                  disabled={activeIdx === badges.length - 1}
                  onClick={() => jumpToSeal(Math.min(badges.length - 1, activeIdx + 1))}
                >
                  Next seal →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAll && <AllBadgesDialog onClose={() => setShowAll(false)} />}
    </section>
  );
}
