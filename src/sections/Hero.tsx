import { useReducedMotion } from "../hooks/useReducedMotion";
import MagneticButton from "../ui/MagneticButton";
import heroPortrait from "../assets/hero/hero-portrait.webp";
import { CHAPTER_LORE } from "../data/lore";

export default function Hero() {
  const reducedMotion = useReducedMotion();

  return (
    <section id="hero" className="hero-pin-wrapper">
      <div className="hero-scrim" aria-hidden="true" />
      <div className="hero-inner container">
        <div className="hero-content">
          <span className="hero-lore-tag" aria-hidden="true">
            {CHAPTER_LORE.hero.code} · {CHAPTER_LORE.hero.primary}
          </span>
          <span className="hero-eyebrow">AI Engineer · Full Stack Developer</span>
          <h1 className="hero-name-wrap">
            <span className="hero-name gradient-text">GAJAANANTH</span>
            {!reducedMotion && (
              <span className="hero-name hero-name-scan" aria-hidden="true">
                GAJAANANTH
              </span>
            )}
          </h1>
          <p className="hero-role">Building AI powered web, mobile, and business software.</p>

          <div className="hero-actions-row">
            <div className="hero-actions">
              <MagneticButton href="#projects" variant="primary">View Projects</MagneticButton>
              <MagneticButton href="#contact" variant="secondary">Let's Connect</MagneticButton>
            </div>

            <div className="hero-portrait-chip" aria-hidden="true">
              <img
                src={heroPortrait}
                alt=""
                className="hero-portrait-thumb"
                fetchPriority="high"
              />
            </div>
          </div>
        </div>

        {/* Dedicated negative space so the 3D Core stays completely unobstructed */}
        <div className="hero-stage-window" aria-hidden="true" />
      </div>

      <div className="hero-scroll-hint" aria-hidden="true">
        <span>Scroll</span>
        <span className="line" />
      </div>
    </section>
  );
}
