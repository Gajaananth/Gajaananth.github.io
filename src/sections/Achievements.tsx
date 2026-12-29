import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { achievements, type Achievement } from "../data/achievements";
import { useActiveStation } from "../hooks/useActiveStation";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { citadelState } from "../components/3d/citadel/citadelSpline";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function jumpToAchievement(index: number) {
  const el = document.getElementById("achievements");
  if (!el) return;
  citadelState.flyBoostUntil = performance.now() + 900;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const stage = el.querySelector<HTMLElement>(".station-sticky-stage");
  const scrollableHeight = el.offsetHeight - (stage?.offsetHeight ?? window.innerHeight * 0.35);
  const slice = scrollableHeight / achievements.length;
  window.scrollTo({ top: top + index * slice + slice * 0.5, behavior: "smooth" });
}

function AchievementLinks({ achievement }: { achievement: Achievement }) {
  return (
    <div className="achievement-links">
      {achievement.pdfUrl && (
        <a href={achievement.pdfUrl} target="_blank" rel="noopener noreferrer">
          View PDF
        </a>
      )}
      {achievement.verificationUrl && (
        <a href={achievement.verificationUrl} target="_blank" rel="noopener noreferrer">
          Verify certificate
        </a>
      )}
    </div>
  );
}

function AchievementCopy({ achievement }: { achievement: Achievement }) {
  return (
    <div className="achievement-copy">
      <span className="achievement-issuer">{achievement.issuer}</span>
      <h3>{achievement.title}</h3>
      <p className="achievement-recognition">{achievement.recognition}</p>
      {achievement.date && <time dateTime={achievement.dateTime}>{achievement.date}</time>}
      {achievement.description && <p>{achievement.description}</p>}
      {achievement.credentialId && (
        <p className="achievement-credential">ID: {achievement.credentialId}</p>
      )}
      <AchievementLinks achievement={achievement} />
    </div>
  );
}

function AchievementDialog({
  achievement,
  onClose,
}: {
  achievement: Achievement;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="project-modal achievement-dialog glass-panel"
      aria-labelledby="achievement-dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <button
        type="button"
        className="project-modal-close"
        onClick={() => dialogRef.current?.close()}
        aria-label="Close certificate preview"
        autoFocus
      >
        ×
      </button>
      <div className="achievement-dialog-image">
        <img src={achievement.image} alt={achievement.imageAlt} />
      </div>
      <div className="achievement-dialog-copy">
        <span className="achievement-issuer">{achievement.issuer}</span>
        <h2 id="achievement-dialog-title">{achievement.title}</h2>
        <p>{achievement.recognition}</p>
        {achievement.date && <p>{achievement.date}</p>}
      </div>
    </dialog>
  );
}

function AllAchievementsDialog({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (achievement: Achievement) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const visibleAchievements = Array.from(
    new Map(achievements.map((achievement) => [achievement.id, achievement])).values(),
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="project-modal all-items-modal glass-panel"
      aria-labelledby="all-achievements-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <button
        type="button"
        className="project-modal-close"
        onClick={() => dialogRef.current?.close()}
        aria-label="Close all achievements"
        autoFocus
      >
        ×
      </button>
      <div className="all-items-body">
        <span className="heading-tag">Achievements</span>
        <h1 id="all-achievements-title">Competitions and certificates</h1>
        <div className="achievements-grid">
          {visibleAchievements.map((achievement) => (
            <article className="achievement-card glass-panel" key={achievement.id}>
              <button
                type="button"
                className="achievement-preview"
                onClick={() => onSelect(achievement)}
                aria-label={`View certificate image for ${achievement.title}`}
              >
                <img
                  src={achievement.image}
                  alt={achievement.imageAlt}
                  loading="lazy"
                  decoding="async"
                />
                <span>View certificate</span>
              </button>
              <AchievementCopy achievement={achievement} />
            </article>
          ))}
        </div>
      </div>
    </dialog>
  );
}

function AchievementStationCard({
  achievement,
  reducedMotion,
  onSelect,
}: {
  achievement: Achievement;
  reducedMotion: boolean;
  onSelect: (achievement: Achievement) => void;
}) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const hasSlowMotion = achievement.id === "hackerrank-orchestrate-2026" && !reducedMotion;

  const updateTilt = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (reducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ x: -y * 4, y: x * 4 });
  };
  const resetTilt = () => setTilt({ x: 0, y: 0 });

  const previewStyle: CSSProperties = {
    transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
  };

  return (
    <article className="achievement-card achievement-station-card station-card glass-panel station-enter">
      <button
        type="button"
        className={`achievement-preview${hasSlowMotion ? " achievement-preview-motion" : ""}`}
        style={previewStyle}
        onClick={() => onSelect(achievement)}
        onPointerMove={updateTilt}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
        aria-label={`View certificate image for ${achievement.title}`}
      >
        <img
          src={achievement.image}
          alt={achievement.imageAlt}
          loading="eager"
          decoding="async"
        />
        <span>View certificate</span>
      </button>
      <AchievementCopy achievement={achievement} />
    </article>
  );
}

export default function Achievements() {
  const [showAll, setShowAll] = useState(false);
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);
  const { station } = useActiveStation();
  const reducedMotion = useReducedMotion();
  const stationAchievementIdx =
    station.chapterId === "achievements"
      ? achievements.findIndex((achievement) => station.id === `achievement-${achievement.id}`)
      : -1;
  const activeIdx =
    stationAchievementIdx >= 0
      ? stationAchievementIdx
      : station.chapterId === "experience" || station.chapterId === "contact"
        ? achievements.length - 1
        : 0;
  const activeAchievement = achievements[activeIdx];

  return (
    <section
      id="achievements"
      className="section station-track station-track-camera-fit achievements-section"
      style={{ "--station-track-svh": `calc(${achievements.length * 75}svh + 100svh)` } as CSSProperties}
      aria-labelledby="achievements-title"
    >
      <div className="station-sticky-stage">
        <div className="container">
          <div className="station-header-row">
            <div>
              <span className="heading-tag">Achievements</span>
              <h2 id="achievements-title" className="station-chapter-title">
                Competitions and certificates
              </h2>
            </div>
            <div className="station-controls">
              <span className="station-counter">
                {pad2(activeIdx + 1)} / {pad2(achievements.length)}
              </span>
              <button
                type="button"
                className="secondary-button station-view-all"
                onClick={() => setShowAll(true)}
              >
                View all ({achievements.length})
              </button>
            </div>
          </div>

          <div className={`station-split ${activeIdx % 2 === 0 ? "station-split-right" : "station-split-left"}`}>
            <div className="station-viewport-window" aria-hidden="true" />
            <div className="achievement-station-stack">
              {!showAll && !selectedAchievement && (
                <AchievementStationCard
                  key={activeAchievement.id}
                  achievement={activeAchievement}
                  reducedMotion={reducedMotion}
                  onSelect={setSelectedAchievement}
                />
              )}
              <div className="station-stepper">
                <button
                  type="button"
                  className="station-dot-btn"
                  disabled={activeIdx === 0}
                  onClick={() => jumpToAchievement(Math.max(0, activeIdx - 1))}
                >
                  ← Prev certificate
                </button>
                <button
                  type="button"
                  className="station-dot-btn"
                  disabled={activeIdx === achievements.length - 1}
                  onClick={() => jumpToAchievement(Math.min(achievements.length - 1, activeIdx + 1))}
                >
                  Next certificate →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAll && (
        <AllAchievementsDialog
          onClose={() => setShowAll(false)}
          onSelect={(achievement) => {
            setShowAll(false);
            setSelectedAchievement(achievement);
          }}
        />
      )}
      {selectedAchievement && (
        <AchievementDialog
          achievement={selectedAchievement}
          onClose={() => setSelectedAchievement(null)}
        />
      )}
    </section>
  );
}
