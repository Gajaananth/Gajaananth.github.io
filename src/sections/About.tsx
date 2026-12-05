import { useState } from "react";
import GlassPanel from "../ui/GlassPanel";
import { projects } from "../data/projects";
import { CHAPTER_LORE } from "../data/lore";
import { RELIC_STATIONS_COUNT } from "../data/stations";
import { useActiveStation } from "../hooks/useActiveStation";
import { detectWebGL } from "../utils/webgl";
import { citadelState } from "../components/3d/citadel/citadelSpline";
import heroPortrait from "../assets/hero/hero-portrait.webp";
import heroWorkstation from "../assets/hero/hero-workstation.webp";

const RELICS = [
  {
    id: "relic-0",
    src: heroPortrait,
    alt: "Gajaananth, AI Engineer and Software Builder, sitting in a chair holding a mug",
    lore: CHAPTER_LORE.about.primary,
    tag: "RELIC 01 · ARCHITECT",
    fitClass: "relic-frame-portrait",
  },
  {
    id: "relic-1",
    src: heroWorkstation,
    alt: "Gajaananth's RGB-lit desk setup with dual monitors, PC tower and mechanical keyboard",
    lore: CHAPTER_LORE.about.secondary,
    tag: "RELIC 02 · CONSOLE",
    fitClass: "relic-frame-workstation",
  },
] as const;

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function jumpToRelic(idx: number) {
  const el = document.getElementById("about");
  if (!el) return;
  citadelState.flyBoostUntil = performance.now() + 1000;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const slice = (el.offsetHeight - window.innerHeight * 0.35) / RELIC_STATIONS_COUNT;
  window.scrollTo({ top: top + idx * slice + 24, behavior: "smooth" });
}

export default function About() {
  const { station } = useActiveStation();
  const [webglEnabled] = useState(() => detectWebGL());
  const activeRelicIdx =
    station.chapterId === "about"
      ? Math.min(RELIC_STATIONS_COUNT - 1, Math.max(0, station.indexInChapter))
      : 0;
  const activeRelic = RELICS[activeRelicIdx];

  if (!webglEnabled) {
    return (
      <section id="about" className="section">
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
            <div className="archive-relics">
              {RELICS.map((r) => (
                <GlassPanel key={r.id} className={`relic-frame ${r.fitClass}`} tilt={false}>
                  <img src={r.src} alt={r.alt} className="relic-image" loading="lazy" />
                  <span className="relic-label">{r.tag}</span>
                </GlassPanel>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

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

            <div className="station-relic-wrap">
              <div className="station-bar">
                <span className="station-lore-line">{activeRelic.lore}</span>
                <span className="station-counter">
                  {pad2(activeRelicIdx + 1)} / {pad2(RELIC_STATIONS_COUNT)}
                </span>
              </div>

              <GlassPanel
                key={activeRelic.id}
                className={`relic-frame ${activeRelic.fitClass} station-enter`}
                tilt={false}
              >
                <div className="relic-ring-glow" aria-hidden="true" />
                <img
                  src={activeRelic.src}
                  alt={activeRelic.alt}
                  className="relic-image"
                  loading="eager"
                />
                <span className="relic-label" aria-hidden="true">
                  {activeRelic.tag}
                </span>
              </GlassPanel>

              <div className="station-stepper">
                {RELICS.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`station-dot-btn ${i === activeRelicIdx ? "active" : ""}`}
                    onClick={() => jumpToRelic(i)}
                  >
                    {r.tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
