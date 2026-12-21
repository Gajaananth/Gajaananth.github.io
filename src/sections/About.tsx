import GlassPanel from "../ui/GlassPanel";
import { projects } from "../data/projects";
import { RELIC_STATIONS_COUNT } from "../data/stations";

export default function About() {
  return (
    <section
      id="about"
      className="section station-track"
      style={{ "--station-track-svh": `${RELIC_STATIONS_COUNT * 100}svh` } as React.CSSProperties}
    >
      <div className="station-sticky-stage">
        <div className="container">
          <div className="about-grid">
            <div className="about-copy glass-panel">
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
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
