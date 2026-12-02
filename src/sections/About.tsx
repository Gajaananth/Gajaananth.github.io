import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import RevealOnScroll from "../ui/RevealOnScroll";
import GlassPanel from "../ui/GlassPanel";
import TechOrbit from "../components/3d/TechOrbit";
import { projects } from "../data/projects";

export default function About() {
  const productionProjects = projects.filter((project) => project.status === "Production").length;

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
                <strong>{projects.length}</strong>
                <span>Projects in portfolio</span>
              </GlassPanel>
              <GlassPanel className="about-stat" tilt={false}>
                <strong>{productionProjects}</strong>
                <span>Marked production</span>
              </GlassPanel>
              <GlassPanel className="about-stat" tilt={false}>
                <strong>Sri Lanka</strong>
                <span>Based in</span>
              </GlassPanel>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delay={120}>
            <GlassPanel className="about-3d-panel" tilt={false}>
              <Canvas camera={{ position: [0, 0, 6], fov: 45 }} dpr={[1, 1]} gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}>
                <Suspense fallback={null}>
                  <ambientLight intensity={0.6} />
                  <TechOrbit />
                </Suspense>
              </Canvas>
            </GlassPanel>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
}
