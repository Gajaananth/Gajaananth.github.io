import { useEffect, useRef, useState } from "react";
import RevealOnScroll from "../ui/RevealOnScroll";
import GlassPanel from "../ui/GlassPanel";
import { projects, type Project } from "../data/projects";

function ProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    // Fallback light-dismiss for browsers without native closedby="any" (e.g. Safari)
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

export default function Projects() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  return (
    <section id="projects" className="section">
      <div className="container">
        <RevealOnScroll className="section-header">
          <span className="heading-tag">Projects</span>
          <h2>Selected work across AI, web and mobile.</h2>
        </RevealOnScroll>

        <div className="projects-grid">
          {projects.map((project, i) => (
            <RevealOnScroll key={project.id} delay={(i % 3) * 90}>
              <GlassPanel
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
            </RevealOnScroll>
          ))}
        </div>
      </div>

      {selectedProject && <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />}
    </section>
  );
}
