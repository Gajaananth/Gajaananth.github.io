import { useState } from "react";
import RevealOnScroll from "../ui/RevealOnScroll";
import GlassPanel from "../ui/GlassPanel";
import { projects } from "../data/projects";
import { techStack } from "../data/skills";

export default function About() {
  const [hoveredTech, setHoveredTech] = useState<string | null>(null);

  return (
    <section id="about" className="section">
      <div className="container">
        <div className="about-grid">
          <RevealOnScroll className="about-copy glass-panel">
            <span className="heading-tag">About</span>
            <h2>I build real software for real business needs.</h2>
            <p>
              I'm <strong>Nadarasa Gajaananth</strong>, a freelance AI and full stack developer based in Sri Lanka. I build web applications, mobile apps, backend systems, and AI powered workflows for areas including finance, retail, education, and food businesses.
            </p>
            <p>
              The projects featured here use React, TypeScript, Next.js, Node.js, Django, Python, and Flutter. I focus on practical features, clear workflows, and software that can be maintained and extended.
            </p>
            <div className="about-stats">
              <GlassPanel className="about-stat" tilt={false}>
                <strong>{projects.length}+</strong>
                <span>Projects Built</span>
              </GlassPanel>
              <GlassPanel className="about-stat" tilt={false}>
                <strong>Sri Lanka</strong>
                <span>Based in</span>
              </GlassPanel>
              <GlassPanel className="about-stat" tilt={false}>
                <strong>Worldwide</strong>
                <span>Remote work</span>
              </GlassPanel>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delay={120}>
            <GlassPanel className="about-3d-panel about-observatory" tilt={false}>
              <div className="observatory-rings" aria-hidden="true">
                <span className="obs-ring obs-ring-a" />
                <span className="obs-ring obs-ring-b" />
                <span className="obs-ring obs-ring-c" />
                <span className="obs-core-mark" />
              </div>

              <div className="observatory-header">
                <span className="observatory-label">Core Stack</span>
                <span className="observatory-active">{hoveredTech ?? "Architecture"}</span>
              </div>

              <div className="observatory-nodes" role="list" aria-label="Core technologies">
                {techStack.map((tech, idx) => (
                  <button
                    key={tech}
                    type="button"
                    role="listitem"
                    className={`observatory-node ${hoveredTech === tech ? "active" : ""}`}
                    style={{ "--node-index": idx } as React.CSSProperties}
                    onClick={() => setHoveredTech((prev) => (prev === tech ? null : tech))}
                    onMouseEnter={() => setHoveredTech(tech)}
                    onFocus={() => setHoveredTech(tech)}
                    onMouseLeave={() => setHoveredTech(null)}
                    onBlur={() => setHoveredTech(null)}
                  >
                    <span className="observatory-node-dot" aria-hidden="true" />
                    <span>{tech}</span>
                  </button>
                ))}
              </div>
            </GlassPanel>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
}
