import * as THREE from "three";

export interface ChapterKeyframe {
  id: string;
  sectionId: string;
  landscapePos: [number, number, number];
  landscapeLook: [number, number, number];
  landscapeFov: number;
  portraitPos: [number, number, number];
  portraitLook: [number, number, number];
  portraitFov: number;
  fogColor: string;
  fogDensity: number;
}

export const CITADEL_CHAPTERS: ChapterKeyframe[] = [
  {
    id: "hero",
    sectionId: "hero",
    landscapePos: [0.35, 0.75, 11.4],
    landscapeLook: [-1.55, 0.35, 0],
    landscapeFov: 45,
    portraitPos: [0, 1.15, 13.4],
    portraitLook: [0, 0.15, 0],
    portraitFov: 56,
    fogColor: "#030714",
    fogDensity: 0.023,
  },
  {
    id: "about",
    sectionId: "about",
    landscapePos: [-1.4, 1.75, -7.8],
    landscapeLook: [0, 1.05, -21.0],
    landscapeFov: 45,
    portraitPos: [0, 2.05, -8.5],
    portraitLook: [0, 1.0, -21.0],
    portraitFov: 55,
    fogColor: "#040917",
    fogDensity: 0.022,
  },
  {
    id: "projects",
    sectionId: "projects",
    landscapePos: [-1.9, 1.85, -31.5],
    landscapeLook: [0.3, 0.75, -45.5],
    landscapeFov: 46,
    portraitPos: [0, 2.55, -32.0],
    portraitLook: [0, 0.6, -46.0],
    portraitFov: 58,
    fogColor: "#030816",
    fogDensity: 0.019,
  },
  {
    id: "skills",
    sectionId: "skills",
    landscapePos: [1.75, 1.55, -60.5],
    landscapeLook: [0, 1.0, -71.5],
    landscapeFov: 46,
    portraitPos: [0, 2.0, -61.0],
    portraitLook: [0, 0.9, -71.5],
    portraitFov: 56,
    fogColor: "#040c1f",
    fogDensity: 0.018,
  },
  {
    id: "badges",
    sectionId: "badges",
    landscapePos: [-0.85, 1.25, -80.5],
    landscapeLook: [0, 0.95, -92.5],
    landscapeFov: 45,
    portraitPos: [0, 1.45, -81.0],
    portraitLook: [0, 0.85, -92.5],
    portraitFov: 55,
    fogColor: "#040918",
    fogDensity: 0.019,
  },
  {
    id: "experience",
    sectionId: "experience",
    landscapePos: [0.65, 1.6, -98.0],
    landscapeLook: [0, 1.9, -124.0],
    landscapeFov: 46,
    portraitPos: [0, 2.05, -98.5],
    portraitLook: [0, 1.8, -124.0],
    portraitFov: 57,
    fogColor: "#030713",
    fogDensity: 0.016,
  },
  {
    id: "contact",
    sectionId: "contact",
    landscapePos: [-1.6, 2.3, -126.5],
    landscapeLook: [-0.4, 5.2, -146.0],
    landscapeFov: 48,
    portraitPos: [0, 2.6, -124.0],
    portraitLook: [0, 5.4, -146.0],
    portraitFov: 58,
    fogColor: "#030611",
    fogDensity: 0.013,
  },
];

export const citadelState = {
  scrollProgress: 0,
  splineT: 0,
  activeChapterId: "hero",
  hoveredProjectIndex: -1,
  hoveredSkillCategory: null as string | null,
  flyBoostUntil: 0,
  introDone: false,
};

export interface SectionKnot {
  scrollNorm: number;
  splineT: number;
}

/**
 * Maps real DOM scroll progress [0..1] across measured section midpoints
 * to normalized spline parameter [0..1], ensuring the camera hits every
 * chapter's hero composition regardless of screen height or portrait stacking.
 */
export function mapScrollToSplineT(scrollNorm: number, knots: SectionKnot[]): number {
  if (knots.length < 2) return Math.max(0, Math.min(1, scrollNorm));
  if (scrollNorm <= knots[0].scrollNorm) {
    const span = Math.max(0.0001, knots[0].scrollNorm);
    return THREE.MathUtils.lerp(0, knots[0].splineT, scrollNorm / span);
  }
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i];
    const b = knots[i + 1];
    if (scrollNorm <= b.scrollNorm) {
      const local = (scrollNorm - a.scrollNorm) / Math.max(0.0001, b.scrollNorm - a.scrollNorm);
      return THREE.MathUtils.lerp(a.splineT, b.splineT, local);
    }
  }
  const last = knots[knots.length - 1];
  const tailSpan = Math.max(0.0001, 1 - last.scrollNorm);
  return THREE.MathUtils.lerp(last.splineT, 1, Math.min(1, (scrollNorm - last.scrollNorm) / tailSpan));
}

export function buildCitadelSplines(isPortrait: boolean) {
  const posPoints = CITADEL_CHAPTERS.map((c) => {
    const [x, y, z] = isPortrait ? c.portraitPos : c.landscapePos;
    return new THREE.Vector3(x, y, z);
  });
  // Insert an elevated corridor waypoint between Hero (Z=11.4..13.4) and About (Z=-8)
  // so the camera rises cleanly over the Core armillary instead of slicing through its center.
  posPoints.splice(
    1,
    0,
    isPortrait ? new THREE.Vector3(0, 3.1, 2.2) : new THREE.Vector3(-2.6, 2.35, 2.4),
  );

  const lookPoints = CITADEL_CHAPTERS.map((c) => {
    const [x, y, z] = isPortrait ? c.portraitLook : c.landscapeLook;
    return new THREE.Vector3(x, y, z);
  });
  lookPoints.splice(
    1,
    0,
    isPortrait ? new THREE.Vector3(0, 0.9, -12.0) : new THREE.Vector3(0, 0.95, -12.0),
  );

  return {
    positionCurve: new THREE.CatmullRomCurve3(posPoints, false, "catmullrom", 0.45),
    lookCurve: new THREE.CatmullRomCurve3(lookPoints, false, "catmullrom", 0.45),
  };
}
