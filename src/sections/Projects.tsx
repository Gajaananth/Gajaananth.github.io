import { useEffect, useRef, useState } from "react";
import GlassPanel from "../ui/GlassPanel";
import { projects, type Project } from "../data/projects";
import { CHAPTER_LORE } from "../data/lore";
import { useActiveStation } from "../hooks/useActiveStation";
import { detectWebGL } from "../utils/webgl";
import { citadelState } from "../components/3d/citadel/citadelSpline";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function jumpToVault(index: number) {
  const el = document.getElementById("projects");
  if (!el) return;
  citadelState.flyBoostUntil = performance.now() + 900;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const slice = (el.offsetHeight - window.innerHeight * 0.35) / projects.length;
  window.scrollTo({ top: top + index * slice + 24, behavior: "smooth" });
}

function ProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      return () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }
  }, [project]);

  return (
    <dialog
      ref={dialogRef}
      className="project-modal glass-panel"
      aria-labelledby="project-modal-title"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <button
        type="button"
        className="project-modal-close"
        onClick={() => dialogRef.current?.close()}
        aria-label="Close project details"
        autoFocus
      >
        ×
      </button>

      <div className="project-modal-media">
        <img
          src={project.image}
          alt={`${project.title} preview`}
          loading="eager"
          className={project.imageFit === "contain" || project.id === "karuppu" ? "project-logo-image" : ""}
        />
      </div>

      <div className="project-modal-body">
        <div className="project-card-meta project-modal-meta">
          <span className="project-category">{project.category}</span>
          <span className="project-status">{project.status}</span>
        </div>

        <h1 id="project-modal-title">{project.title}</h1>
        <p className="project-modal-tagline">{project.tagline}</p>

        <div className="project-modal-section">
          <h2>Overview</h2>
          <p>{project.description}</p>
        </div>

        <div className="project-modal-section">
          <h2>The Problem</h2>
          <p>{project.problem}</p>
        </div>

        <div className="project-modal-section">
          <h2>The Solution</h2>
          <p>{project.solution}</p>
        </div>

        <div className="project-modal-section">
          <h2>Key Features</h2>
          <ul className="project-detail-list">
            {project.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>

        <div className="project-modal-section">
          <h2>Technical Architecture</h2>
          <ul className="project-detail-list">
            {project.architecture.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="project-modal-section">
          <h2>My Contribution</h2>
          <p>{project.contribution}</p>
        </div>

        <div className="project-modal-actions">
          <a className="primary-button" href={project.github} target="_blank" rel="noopener noreferrer">
            View GitHub
          </a>
          {project.relatedRepositories?.map((repository) => (
            <a
              key={repository.url}
              className="secondary-button"
              href={repository.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {repository.label}
            </a>
          ))}
          {project.demo && (
            <a className="secondary-button" href={project.demo} target="_blank" rel="noopener noreferrer">
              Live Demo
            </a>
          )}
        </div>
      </div>
    </dialog>
  );
}

function AllProjectsDialog({
  onSelectProject,
  onClose,
}: {
  onSelectProject: (p: Project) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="project-modal all-items-modal glass-panel"
      aria-labelledby="all-projects-title"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <button
        type="button"
        className="project-modal-close"
        onClick={() => dialogRef.current?.close()}
        aria-label="Close all projects view"
        autoFocus
      >
        ×
      </button>
      <div className="all-items-body">
        <span className="heading-tag">Projects</span>
        <h1 id="all-projects-title">Selected work across AI, web and mobile.</h1>
        <div className="projects-grid">
          {projects.map((project) => (
            <GlassPanel
              key={project.id}
              className={`project-card ${project.featured ? "project-card-featured" : ""} ${project.id === "karuppu" ? "project-card-karuppu" : ""} ${project.imageFit === "contain" ? "project-card-image-contain" : ""}`}
            >
              <div className="project-card-media">
                <img
                  src={project.image}
                  alt={`${project.title} preview`}
                  loading="lazy"
                  className={project.imageFit === "contain" || project.id === "karuppu" ? "project-logo-image" : ""}
                />
              </div>
              <div className="project-card-body">
                <div className="project-card-meta">
                  <span className="project-category">{project.category}</span>
                  <span className="project-status">{project.status}</span>
                </div>
                <h3>{project.title}</h3>
                <p className="project-tagline">{project.tagline}</p>
                <p className="project-summary">{project.description}</p>
                <div className="project-chips">
                  {project.technologies.slice(0, 4).map((t) => (
                    <span key={t} className="project-chip">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="project-actions">
                  <button
                    type="button"
                    className="project-link project-link-button"
                    onClick={() => {
                      dialogRef.current?.close();
                      onSelectProject(project);
                    }}
                  >
                    View details
                  </button>
                  <a href={project.github} className="project-link" target="_blank" rel="noopener noreferrer">
                    GitHub →
                  </a>
                  {project.demo && (
                    <a href={project.demo} className="project-link" target="_blank" rel="noopener noreferrer">
                      Live demo →
                    </a>
                  )}
                </div>
              </div>
            </GlassPanel>
          ))}
        </div>
      </div>
    </dialog>
  );
}

export default function Projects() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [webglEnabled] = useState(() => detectWebGL());
  const { station } = useActiveStation();

  const activeIndex =
    station.chapterId === "projects"
      ? Math.min(projects.length - 1, Math.max(0, station.indexInChapter))
      : 0;
  const activeProject = projects[activeIndex];
  const isLeftBay = activeIndex % 2 === 0;

  // Fallback / no-WebGL: render the full grid directly
  if (!webglEnabled) {
    return (
      <section id="projects" className="section">
        <div className="container">
          <div className="section-header">
            <span className="heading-tag">Projects</span>
            <h2>Selected work across AI, web and mobile.</h2>
          </div>
          <div className="projects-grid">
            {projects.map((project) => (
              <GlassPanel
                key={project.id}
                className={`project-card ${project.featured ? "project-card-featured" : ""} ${project.id === "karuppu" ? "project-card-karuppu" : ""} ${project.imageFit === "contain" ? "project-card-image-contain" : ""}`}
              >
                <div className="project-card-media">
                  <img
                    src={project.image}
                    alt={`${project.title} preview`}
                    loading="lazy"
                    className={project.imageFit === "contain" || project.id === "karuppu" ? "project-logo-image" : ""}
                  />
                </div>
                <div className="project-card-body">
                  <div className="project-card-meta">
                    <span className="project-category">{project.category}</span>
                    <span className="project-status">{project.status}</span>
                  </div>
                  <h3>{project.title}</h3>
                  <p className="project-tagline">{project.tagline}</p>
                  <p className="project-summary">{project.description}</p>
                  <div className="project-chips">
                    {project.technologies.slice(0, 4).map((t) => (
                      <span key={t} className="project-chip">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="project-actions">
                    <button
                      type="button"
                      className="project-link project-link-button"
                      onClick={() => setSelectedProject(project)}
                    >
                      View details
                    </button>
                    <a href={project.github} className="project-link" target="_blank" rel="noopener noreferrer">
                      GitHub →
                    </a>
                    {project.demo && (
                      <a href={project.demo} className="project-link" target="_blank" rel="noopener noreferrer">
                        Live demo →
                      </a>
                    )}
                  </div>
                </div>
              </GlassPanel>
            ))}
          </div>
        </div>
        {selectedProject && <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />}
      </section>
    );
  }

  return (
    <section
      id="projects"
      className="section station-track"
      style={{ "--station-track-svh": `${projects.length * 100}svh` } as React.CSSProperties}
    >
      <div className="station-sticky-stage">
        <div className="container">
          <div className="station-header-row">
            <div>
              <span className="heading-tag">Projects</span>
              <h2 className="station-chapter-title">Selected work across AI, web and mobile.</h2>
            </div>

            <div className="station-controls">
              <span className="station-counter">
                {pad2(activeIndex + 1)} / {pad2(projects.length)}
              </span>
              <button
                type="button"
                className="secondary-button station-view-all"
                onClick={() => setShowAll(true)}
              >
                View all projects ({projects.length})
              </button>
            </div>
          </div>

          <div className={`station-split ${isLeftBay ? "station-split-right" : "station-split-left"}`}>
            <div className="station-viewport-window" aria-hidden="true">
              <span className="station-lore-chip">{CHAPTER_LORE.projects.primary}</span>
            </div>

            <GlassPanel
              key={activeProject.id}
              className={`project-card station-card station-enter ${activeProject.featured ? "project-card-featured" : ""} ${activeProject.id === "karuppu" ? "project-card-karuppu" : ""} ${activeProject.imageFit === "contain" ? "project-card-image-contain" : ""}`}
            >
              <div className="project-card-media">
                <img
                  src={activeProject.image}
                  alt={`${activeProject.title} preview`}
                  loading="eager"
                  className={activeProject.imageFit === "contain" || activeProject.id === "karuppu" ? "project-logo-image" : ""}
                />
              </div>
              <div className="project-card-body">
                <div className="project-card-meta">
                  <span className="project-category">{activeProject.category}</span>
                  <span className="project-status">{activeProject.status}</span>
                </div>

                <h3>{activeProject.title}</h3>
                <p className="project-tagline">{activeProject.tagline}</p>
                <p className="project-summary">{activeProject.description}</p>

                <div className="project-chips">
                  {activeProject.technologies.map((t) => (
                    <span key={t} className="project-chip">
                      {t}
                    </span>
                  ))}
                </div>

                <div className="project-actions">
                  <button
                    type="button"
                    className="project-link project-link-button"
                    onClick={() => setSelectedProject(activeProject)}
                  >
                    View details
                  </button>
                  <a href={activeProject.github} className="project-link" target="_blank" rel="noopener noreferrer">
                    GitHub →
                  </a>
                  {activeProject.demo && (
                    <a href={activeProject.demo} className="project-link" target="_blank" rel="noopener noreferrer">
                      Live demo →
                    </a>
                  )}
                </div>

                <div className="station-stepper">
                  <button
                    type="button"
                    className="station-dot-btn"
                    disabled={activeIndex === 0}
                    onClick={() => jumpToVault(Math.max(0, activeIndex - 1))}
                  >
                    ← Prev vault
                  </button>
                  <button
                    type="button"
                    className="station-dot-btn"
                    disabled={activeIndex === projects.length - 1}
                    onClick={() => jumpToVault(Math.min(projects.length - 1, activeIndex + 1))}
                  >
                    Next vault →
                  </button>
                </div>
              </div>
            </GlassPanel>
          </div>
        </div>
      </div>

      {showAll && (
        <AllProjectsDialog
          onSelectProject={(proj) => setSelectedProject(proj)}
          onClose={() => setShowAll(false)}
        />
      )}
      {selectedProject && <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />}
    </section>
  );
}
