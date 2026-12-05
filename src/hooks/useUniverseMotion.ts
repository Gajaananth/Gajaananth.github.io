import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { universeState } from "../components/3d/universe/universeState";

gsap.registerPlugin(ScrollTrigger);

const SECTION_IDS = ["hero", "about", "experience", "projects", "skills", "badges", "contact"];

export function useUniverseMotion(ready: boolean, reducedMotion: boolean) {
  useEffect(() => {
    if (!ready) return;

    const ctx = gsap.context(() => {
      if (!reducedMotion) {
        gsap.fromTo(
          ".hero-eyebrow, .hero-name-wrap, .hero-role, .hero-actions",
          { y: 14 },
          {
            y: 0,
            duration: 0.75,
            stagger: 0.07,
            ease: "power3.out",
            clearProps: "transform",
          },
        );
      }

      SECTION_IDS.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 45%",
          onEnter: () => {
            universeState.activeSection = id;
          },
          onEnterBack: () => {
            universeState.activeSection = id;
          },
        });
      });
    });

    return () => ctx.revert();
  }, [ready, reducedMotion]);
}
