import { useState } from "react";
import GlassPanel from "../ui/GlassPanel";
import { skillCategories } from "../data/skills";
import { CHAPTER_LORE } from "../data/lore";
import { citadelState } from "../components/3d/citadel/citadelSpline";
import { useActiveStation } from "../hooks/useActiveStation";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function jumpToGardenStation(index: number) {
  const el = document.getElementById("skills");
  if (!el) return;
  citadelState.flyBoostUntil = performance.now() + 900;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const slice = (el.offsetHeight - window.innerHeight * 0.35) / skillCategories.length;
  window.scrollTo({ top: top + index * slice + 20, behavior: "smooth" });
}

export default function Skills() {
  const { station } = useActiveStation();
  const [manualId, setManualId] = useState<string | null>(null);

  const scrollIndex =
    station.chapterId === "skills"
      ? Math.min(skillCategories.length - 1, Math.max(0, station.indexInChapter))
      : 0;
  const activeIdx = manualId
    ? Math.max(0, skillCategories.findIndex((c) => c.id === manualId))
    : scrollIndex;
  const activeCategory = skillCategories[activeIdx];

  const handleSelect = (id: string | null) => {
    setManualId(id);
    citadelState.hoveredSkillCategory = id;
  };

  return (
    <section
      id="skills"
      className="section station-track"
      style={{ "--station-track-svh": `${skillCategories.length * 75}svh` } as React.CSSProperties}
    >
      <div className="station-sticky-stage">
        <div className="container">
          <div className="station-header-row">
            <div>
              <span className="heading-tag">Skills</span>
              <h2 className="station-chapter-title">The stack behind my work.</h2>
            </div>
            <div className="station-controls">
              <span className="station-counter">
                {pad2(activeIdx + 1)} / {pad2(skillCategories.length)}
              </span>
            </div>
          </div>

          <div className="station-split station-split-right">
            <div className="station-viewport-window" aria-hidden="true">
              <span className="station-lore-chip">{CHAPTER_LORE.skills.primary}</span>
            </div>

            <div className="station-skill-stack">
              <GlassPanel key={activeCategory.id} className="skill-tab active station-card station-enter" tilt={false}>
                <h3 style={{ color: "var(--accent-ice)" }}>{activeCategory.label}</h3>
                <ul>
                  {activeCategory.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </GlassPanel>

              <div className="station-stepper">
                {skillCategories.map((cat, idx) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`station-dot-btn ${idx === activeIdx ? "active" : ""}`}
                    onClick={() => {
                      handleSelect(cat.id);
                      jumpToGardenStation(idx);
                    }}
                    onMouseEnter={() => handleSelect(cat.id)}
                    onMouseLeave={() => handleSelect(null)}
                  >
                    {cat.label}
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
