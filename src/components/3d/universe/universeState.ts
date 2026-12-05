export interface ChapterCameraConfig {
  id: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  fogColor: string;
  fogDensity: number;
  accentIntensity: number;
}

/**
 * Coherent 3D camera & atmosphere keyframes along the visitor's scroll journey.
 * Each section smoothly interpolates camera flight, depth fog, and core light
 * without creating disconnected scenes or hijacking native browser scroll.
 */
export const UNIVERSE_CHAPTERS: ChapterCameraConfig[] = [
  {
    id: "hero",
    position: [0.6, 0.4, 9.2],
    lookAt: [-0.8, 0.1, 0],
    fogColor: "#03060f",
    fogDensity: 0.022,
    accentIntensity: 2.2,
  },
  {
    id: "about",
    position: [-2.4, 0.9, 5.4],
    lookAt: [0.4, 0.2, -2.5],
    fogColor: "#040814",
    fogDensity: 0.024,
    accentIntensity: 2.0,
  },
  {
    id: "experience",
    position: [2.8, 1.4, -1.5],
    lookAt: [0.2, 0.4, -9.5],
    fogColor: "#040917",
    fogDensity: 0.023,
    accentIntensity: 2.4,
  },
  {
    id: "projects",
    position: [-1.8, 0.6, -9.0],
    lookAt: [1.4, 0.2, -18.5],
    fogColor: "#030816",
    fogDensity: 0.021,
    accentIntensity: 2.6,
  },
  {
    id: "skills",
    position: [1.6, 1.8, -16.8],
    lookAt: [-0.6, 0.8, -26.0],
    fogColor: "#040a1a",
    fogDensity: 0.02,
    accentIntensity: 2.9,
  },
  {
    id: "badges",
    position: [-1.2, 1.2, -23.5],
    lookAt: [0.8, 0.6, -32.0],
    fogColor: "#040916",
    fogDensity: 0.022,
    accentIntensity: 2.3,
  },
  {
    id: "contact",
    position: [0.0, 0.5, -29.5],
    lookAt: [0.0, 0.4, -39.0],
    fogColor: "#030611",
    fogDensity: 0.019,
    accentIntensity: 1.9,
  },
];

/**
 * Shared mutable bridge read inside R3F useFrame loops so scroll/hover updates
 * never trigger React tree re-renders at 60fps.
 */
export const universeState = {
  scrollProgress: 0,
  activeSection: "hero",
  hoveredSkillCategory: null as string | null,
  coreHovered: false,
  pointerWorldActive: false,
};
