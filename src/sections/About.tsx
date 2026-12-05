import RevealOnScroll from "../ui/RevealOnScroll";
import GlassPanel from "../ui/GlassPanel";
import { projects } from "../data/projects";
import heroPortrait from "../assets/hero/hero-portrait.webp";
import heroWorkstation from "../assets/hero/hero-workstation.webp";

export default function About() {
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

          <RevealOnScroll delay={120} className="archive-relics">
            <GlassPanel className="relic-frame relic-frame-portrait" tilt={false}>
              <div className="relic-ring-glow" aria-hidden="true" />
              <img
                src={heroPortrait}
                alt="Gajaananth, AI Engineer and Software Builder, sitting in a chair holding a mug"
                className="relic-image"
                loading="lazy"
              />
              <span className="relic-label" aria-hidden="true">RELIC 01 · ARCHITECT</span>
            </GlassPanel>

            <GlassPanel className="relic-frame relic-frame-workstation" tilt={false}>
              <div className="relic-ring-glow" aria-hidden="true" />
              <img
                src={heroWorkstation}
                alt="Gajaananth's RGB-lit desk setup with dual monitors, PC tower and mechanical keyboard"
                className="relic-image"
                loading="lazy"
              />
              <span className="relic-label" aria-hidden="true">RELIC 02 · CONSOLE</span>
            </GlassPanel>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
}
