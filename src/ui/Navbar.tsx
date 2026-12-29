import { useEffect, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { achievements } from "../data/achievements";
import { CITADEL_STATIONS } from "../data/stations";
import {
  citadelState,
  setActiveStation,
} from "../components/3d/citadel/citadelSpline";

const LINKS = [
  { id: "hero", label: "Home" },
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "badges", label: "Badges" },
  { id: "achievements", label: "Achievements" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
];

export default function Navbar() {
  const [active, setActive] = useState("hero");
  const [open, setOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const sections = LINKS.map((l) => document.getElementById(l.id)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero) {
      setPastHero(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setPastHero(entry.intersectionRatio < 0.65);
      },
      { threshold: [0, 0.65, 1] }
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pastHero) setOpen(false);
  }, [pastHero]);

  const handleAnchorClick = (
    event: ReactMouseEvent<HTMLAnchorElement>,
    id: string,
  ) => {
    setOpen(false);
    citadelState.flyBoostUntil = performance.now() + 1200;
    if (id !== "achievements") return;

    event.preventDefault();
    const el = document.getElementById("achievements");
    if (!el) return;
    const stage = el.querySelector<HTMLElement>(".station-sticky-stage");
    const top = el.getBoundingClientRect().top + window.scrollY;
    const scrollableHeight =
      el.offsetHeight - (stage?.offsetHeight ?? window.innerHeight * 0.35);
    const slice = scrollableHeight / achievements.length;
    const target = top + slice * 0.5;
    const firstAchievementIndex = CITADEL_STATIONS.findIndex(
      (station) => station.id === "achievement-google-cloud-ai-builder-cup-2026",
    );
    if (firstAchievementIndex >= 0) setActiveStation(firstAchievementIndex);
    window.scrollTo({ top: target, behavior: "instant" });
    window.history.pushState(null, "", "#achievements");
  };

  return (
    <nav
      className={`navbar ${pastHero ? "" : "navbar-hidden"}`}
      aria-label="Primary"
      aria-hidden={!pastHero}
      inert={!pastHero}
    >
      <div className="navbar-inner">
        <a href="#hero" className="navbar-mark" onClick={(event) => handleAnchorClick(event, "hero")}>GN</a>
        <button className="navbar-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "✕" : "☰"}
        </button>
        <div className={`navbar-links ${open ? "open" : ""}`}>
          {LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`} className={active === l.id ? "active" : ""} onClick={(event) => handleAnchorClick(event, l.id)}>
              {l.label}
            </a>
          ))}
        </div>
        <a href="#contact" className="primary-button navbar-cta" onClick={(event) => handleAnchorClick(event, "contact")}>Let's Connect</a>
      </div>
    </nav>
  );
}
