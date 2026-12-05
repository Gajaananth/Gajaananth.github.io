import { useState } from "react";
import RevealOnScroll from "../ui/RevealOnScroll";
import GlassPanel from "../ui/GlassPanel";
import { skillCategories } from "../data/skills";
import { universeState } from "../components/3d/universe/universeState";

const CONSTELLATION_ANCHORS = [
  { cx: 95, cy: 88 },
  { cx: 265, cy: 88 },
  { cx: 95, cy: 232 },
  { cx: 265, cy: 232 },
];

export default function Skills() {
  const [active, setActive] = useState<string | null>(null);

  const handleSelect = (id: string | null) => {
    setActive(id);
    universeState.hoveredSkillCategory = id;
  };

  const activeCategory = skillCategories.find((c) => c.id === active) ?? null;

  return (
    <section id="skills" className="section">
      <div className="container">
        <RevealOnScroll className="section-header">
          <span className="heading-tag">Skills</span>
          <h2>The stack behind my work.</h2>
        </RevealOnScroll>

        <div className="skills-layout">
          <RevealOnScroll className="skill-tabs">
            {skillCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`skill-tab glass-panel ${active === cat.id ? "active" : ""}`}
                onClick={() => handleSelect(active === cat.id ? null : cat.id)}
                onMouseEnter={() => handleSelect(cat.id)}
                onFocus={() => handleSelect(cat.id)}
                onMouseLeave={() => handleSelect(null)}
                onBlur={() => handleSelect(null)}
                style={{
                  borderColor: active === cat.id ? "rgba(78, 168, 255, 0.55)" : undefined,
                }}
              >
                <h4 style={{ color: active === cat.id ? "var(--accent)" : undefined }}>{cat.label}</h4>
                <ul>
                  {cat.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </button>
            ))}
          </RevealOnScroll>

          <RevealOnScroll delay={120}>
            <GlassPanel className="skills-3d-panel skills-constellation" tilt={false}>
              <div className="constellation-meta">
                <span className="observatory-label">Dimensional Constellation</span>
                <span className="observatory-active">
                  {activeCategory ? activeCategory.label : "4 Domains · 16 Capabilities"}
                </span>
              </div>

              <svg
                className="constellation-svg"
                viewBox="0 0 360 320"
                role="img"
                aria-label="Interactive technology constellation connecting Frontend, Backend, Mobile, and AI & automation"
              >
                {/* Central astral nexus connections */}
                {CONSTELLATION_ANCHORS.map((pt, idx) => {
                  const cat = skillCategories[idx];
                  const isCurrent = active === cat.id;
                  const dimmed = active !== null && !isCurrent;
                  return (
                    <line
                      key={`spine-${cat.id}`}
                      x1="180"
                      y1="160"
                      x2={pt.cx}
                      y2={pt.cy}
                      stroke={isCurrent ? "#4ea8ff" : "rgba(194, 208, 230, 0.25)"}
                      strokeWidth={isCurrent ? 1.8 : 1}
                      opacity={dimmed ? 0.2 : 0.85}
                    />
                  );
                })}

                {/* Outer perimeter circuit */}
                <polygon
                  points="95,88 265,88 265,232 95,232"
                  fill="none"
                  stroke="rgba(194, 208, 230, 0.14)"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />

                {/* Central diamond core */}
                <polygon
                  points="180,144 196,160 180,176 164,160"
                  fill="rgba(78, 168, 255, 0.16)"
                  stroke="#9fc4ec"
                  strokeWidth="1.2"
                />
                <circle cx="180" cy="160" r="3.5" fill="#7ec4ff" />

                {/* Category clusters */}
                {skillCategories.map((cat, idx) => {
                  const anchor = CONSTELLATION_ANCHORS[idx];
                  const isCurrent = active === cat.id;
                  const dimmed = active !== null && !isCurrent;
                  return (
                    <g
                      key={cat.id}
                      style={{
                        opacity: dimmed ? 0.28 : 1,
                        transition: "opacity 0.28s ease",
                      }}
                    >
                      <circle
                        cx={anchor.cx}
                        cy={anchor.cy}
                        r={isCurrent ? 34 : 26}
                        fill={isCurrent ? "rgba(78, 168, 255, 0.12)" : "rgba(194, 208, 230, 0.04)"}
                        stroke={isCurrent ? "#4ea8ff" : "rgba(194, 208, 230, 0.22)"}
                        strokeWidth="1"
                      />
                      {cat.items.map((_, itemIdx) => {
                        const angle = (itemIdx / cat.items.length) * Math.PI * 2 - Math.PI / 4;
                        const nx = anchor.cx + Math.cos(angle) * 28;
                        const ny = anchor.cy + Math.sin(angle) * 28;
                        return (
                          <circle
                            key={itemIdx}
                            cx={nx}
                            cy={ny}
                            r={isCurrent ? 3.2 : 2.3}
                            fill={isCurrent ? "#8cc8ff" : "#9db4d4"}
                          />
                        );
                      })}
                      <circle
                        cx={anchor.cx}
                        cy={anchor.cy}
                        r={isCurrent ? 6.5 : 5}
                        fill={isCurrent ? "#4ea8ff" : "#d0def2"}
                      />
                      <text
                        x={anchor.cx}
                        y={idx < 2 ? anchor.cy - 42 : anchor.cy + 52}
                        textAnchor="middle"
                        fill={isCurrent ? "#eef3fc" : "#95a7c6"}
                        fontSize="10.5"
                        fontFamily="var(--font-mono)"
                        letterSpacing="0.08em"
                      >
                        {cat.label.toUpperCase()}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </GlassPanel>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
}
