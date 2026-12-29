import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { citadelState } from "../components/3d/citadel/citadelSpline";
import type { ChapterId } from "../data/stations";

gsap.registerPlugin(ScrollTrigger);

const SECTION_IDS: ChapterId[] = [
  "hero",
  "about",
  "projects",
  "skills",
  "badges",
  "achievements",
  "experience",
  "contact",
];

export function useUniverseMotion(ready: boolean, reducedMotion: boolean) {
  useEffect(() => {
    if (!ready) return;

    const ctx = gsap.context(() => {
      if (!reducedMotion) {
        gsap.fromTo(
          ".hero-eyebrow, .hero-name-wrap, .hero-role, .hero-actions-row",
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
            citadelState.activeChapterId = id;
          },
          onEnterBack: () => {
            citadelState.activeChapterId = id;
          },
        });
      });
    });

    return () => ctx.revert();
  }, [ready, reducedMotion]);
}
