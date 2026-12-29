import { projects, type Project } from "./projects";
import { skillCategories } from "./skills";
import { badges } from "./badges";
import { achievements } from "./achievements";
import { experience } from "./experience";
import { CHAPTER_PALETTE } from "./chapterPalette";

export type MachineArchetype =
  | "vault-forge"
  | "neural-core"
  | "assembly-arm"
  | "drone-swarm"
  | "signal-conveyor";

export interface ProjectMachineSpec {
  archetype: MachineArchetype;
  propKind: string;
  accentHex: string;
  posePhase: number;
}

/**
 * Strictly derived from projects.ts category & technologies.
 * Adjacent vaults never share the same posePhase, accentHex, and propKind.
 */
export const PROJECT_MACHINES: Record<string, ProjectMachineSpec> = {
  "gvc-agro": {
    archetype: "vault-forge",
    propKind: "ledger-cylinder",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 0.0,
  },
  "tradiq-zium-growthos": {
    archetype: "neural-core",
    propKind: "prism-triad",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 1.1,
  },
  "school-finder": {
    archetype: "assembly-arm",
    propKind: "map-pin-ring",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 2.2,
  },
  "tzit-education-erp-lms": {
    archetype: "vault-forge",
    propKind: "archive-plinths",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 3.3,
  },
  "selva-nadhanam": {
    archetype: "drone-swarm",
    propKind: "sos-mast",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 0.7,
  },
  karuppu: {
    archetype: "neural-core",
    propKind: "task-orbit",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 1.9,
  },
  "tradiq-zium": {
    archetype: "assembly-arm",
    propKind: "brand-pylon",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 2.9,
  },
  "aurelia-coffee": {
    archetype: "assembly-arm",
    propKind: "glass-panels",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 4.1,
  },
  acceseries: {
    archetype: "signal-conveyor",
    propKind: "stock-shuttle",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 1.4,
  },
  "buyme-supermarket": {
    archetype: "drone-swarm",
    propKind: "dispatch-cube",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 2.6,
  },
  cakebloom: {
    archetype: "signal-conveyor",
    propKind: "tiered-pedestal",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 3.8,
  },
  "lanka-mushroom": {
    archetype: "assembly-arm",
    propKind: "showcase-plates",
    accentHex: CHAPTER_PALETTE.foundry.accent,
    posePhase: 5.0,
  },
};

export function getProjectMachine(project: Project): ProjectMachineSpec {
  return (
    PROJECT_MACHINES[project.id] ?? {
      archetype: "vault-forge",
      propKind: "ledger-cylinder",
      accentHex: CHAPTER_PALETTE.foundry.accent,
      posePhase: 0,
    }
  );
}

export type ChapterId =
  | "hero"
  | "about"
  | "projects"
  | "skills"
  | "badges"
  | "achievements"
  | "experience"
  | "contact";

export interface StationMeta {
  id: string;
  chapterId: ChapterId;
  sectionId: string;
  indexInChapter: number;
  totalInChapter: number;
  holdSvh: number;
  landscapePos: [number, number, number];
  landscapeLook: [number, number, number];
  landscapeFov: number;
  portraitPos: [number, number, number];
  portraitLook: [number, number, number];
  portraitFov: number;
  fogColor: string;
  fogDensity: number;
}

export const CHAPTER_ORDER: { id: ChapterId; sectionId: string }[] = [
  { id: "hero", sectionId: "hero" },
  { id: "about", sectionId: "about" },
  { id: "projects", sectionId: "projects" },
  { id: "skills", sectionId: "skills" },
  { id: "badges", sectionId: "badges" },
  { id: "achievements", sectionId: "achievements" },
  { id: "experience", sectionId: "experience" },
  { id: "contact", sectionId: "contact" },
];

export const RELIC_STATIONS_COUNT = 2;

export function buildAllStations(): StationMeta[] {
  const list: StationMeta[] = [];

  // 1. Arrival (Hero): Portrait aims below Core so Core fills top 40% cleanly above card
  list.push({
    id: "hero-core",
    chapterId: "hero",
    sectionId: "hero",
    indexInChapter: 0,
    totalInChapter: 1,
    holdSvh: 100,
    landscapePos: [0.35, 0.75, 11.4],
    landscapeLook: [-1.55, 0.35, 0],
    landscapeFov: 45,
    portraitPos: [0, 1.1, 13.6],
    portraitLook: [0, -2.8, 0],
    portraitFov: 74,
    fogColor: "#030714",
    fogDensity: 0.023,
  });

  // 2. Archive Halls (2 Relic stations: hero-portrait.webp, hero-workstation.webp)
  for (let i = 0; i < RELIC_STATIONS_COUNT; i++) {
    const z = -12.5 - i * 8.0;
    const side = i === 0 ? -1 : 1;
    list.push({
      id: `relic-${i}`,
      chapterId: "about",
      sectionId: "about",
      indexInChapter: i,
      totalInChapter: RELIC_STATIONS_COUNT,
      holdSvh: 100,
      landscapePos: [side * -1.35, 1.4, z + 5.2],
      landscapeLook: [side * 1.4, 1.15, z - 2.2],
      landscapeFov: 45,
      portraitPos: [side * 0.25, 1.35, z + 5.0],
      portraitLook: [side * 2.15, -0.8, z - 2.2],
      portraitFov: 66,
      fogColor: "#040917",
      fogDensity: 0.022,
    });
  }

  // 3. The Foundry (1 station per project in projects.ts)
  projects.forEach((proj, i) => {
    const z = -34 - i * 4.2;
    const side = i % 2 === 0 ? -1 : 1;
    list.push({
      id: `vault-${proj.id}`,
      chapterId: "projects",
      sectionId: "projects",
      indexInChapter: i,
      totalInChapter: projects.length,
      holdSvh: 100,
      landscapePos: [side * -1.6, 1.45, z + 4.3],
      landscapeLook: [side * 2.55, 0.95, z],
      landscapeFov: 46,
      portraitPos: [side * 1.55, 1.8, z + 5.6],
      portraitLook: [side * 3.15, 0.0, z - 0.3],
      portraitFov: 58,
      fogColor: "#030816",
      fogDensity: 0.02,
    });
  });

  // 4. The Neural Garden (1 station per skill category in skills.ts, ~75svh)
  skillCategories.forEach((cat, i) => {
    const angle = (i / skillCategories.length) * Math.PI * 2 + 0.35;
    const cx = Math.cos(angle) * 2.7;
    const cz = -97 + Math.sin(angle) * 2.7;
    list.push({
      id: `garden-${cat.id}`,
      chapterId: "skills",
      sectionId: "skills",
      indexInChapter: i,
      totalInChapter: skillCategories.length,
      holdSvh: 75,
      landscapePos: [cx * 0.9 + 0.4, 2.05, cz + 7.2],
      landscapeLook: [cx * 0.35 + 1.4, 1.05, cz - 0.8],
      landscapeFov: 46,
      portraitPos: [0, 2.2, cz + 6.6],
      portraitLook: [0, 0.2, cz - 0.5],
      portraitFov: 62,
      fogColor: "#040c1f",
      fogDensity: 0.018,
    });
  });

  // 4B. Credential Vault Annex (1 seal station per badge in badges.ts, ~45svh)
  badges.forEach((badge, i) => {
    const z = -112 - i * 2.1;
    const side = i % 2 === 0 ? -1 : 1;
    list.push({
      id: `seal-${badge.id}`,
      chapterId: "badges",
      sectionId: "badges",
      indexInChapter: i,
      totalInChapter: badges.length,
      holdSvh: 45,
      landscapePos: [side * -0.95, 1.25, z + 3.8],
      landscapeLook: [side * 2.1, 1.05, z],
      landscapeFov: 45,
      portraitPos: [side * 1.5, 2.0, z + 4.5],
      portraitLook: [side * 3.0, -0.8, z - 0.2],
      portraitFov: 52,
      fogColor: "#040918",
      fogDensity: 0.02,
    });
  });

  // 4C. Achievements (one station per certificate, ~75svh)
  achievements.forEach((achievement, i) => {
    const z = -134 - i * 4.5;
    const side = i % 2 === 0 ? -1 : 1;
    const lookX = side * 1.2;
    list.push({
      id: `achievement-${achievement.id}`,
      chapterId: "achievements",
      sectionId: "achievements",
      indexInChapter: i,
      totalInChapter: achievements.length,
      holdSvh: 75,
      landscapePos: [lookX, 1.45, z + 6.0],
      landscapeLook: [lookX, 1.0, z],
      landscapeFov: 46,
      portraitPos: [0, 1.85, z + 5.6],
      portraitLook: [0, 0.1, z],
      portraitFov: 72,
      fogColor: "#040a18",
      fogDensity: 0.019,
    });
  });

  // 5. The Long Bridge (shifted beyond the Achievements stations)
  experience.forEach((exp, i) => {
    const z = -152 - i * 5.2;
    const side = i % 2 === 0 ? -1 : 1;
    list.push({
      id: `span-${exp.id}`,
      chapterId: "experience",
      sectionId: "experience",
      indexInChapter: i,
      totalInChapter: experience.length,
      holdSvh: 75,
      landscapePos: [side * -0.7, 1.65, z + 5.0],
      landscapeLook: [side * 0.65, 1.55, z - 6.0],
      landscapeFov: 46,
      portraitPos: [side * 1.65, 2.4, z + 8.0],
      portraitLook: [side * 2.1, 0.0, z - 2.5],
      portraitFov: 56,
      fogColor: "#030713",
      fogDensity: 0.016,
    });
  });

  // 6. The Signal Tower (Contact + Footer, shifted with the Long Bridge)
  // Desktop puts form on left & Tower + Beam on right; Phone puts Tower + Beam in top 40%
  list.push({
    id: "signal-tower",
    chapterId: "contact",
    sectionId: "contact",
    indexInChapter: 0,
    totalInChapter: 1,
    holdSvh: 100,
    landscapePos: [-4.2, 12.0, -163.5],
    landscapeLook: [-3.9, 6.1, -180.0],
    landscapeFov: 72,
    portraitPos: [0, 12.0, -153.5],
    portraitLook: [0, -2.45, -180.0],
    portraitFov: 84,
    fogColor: "#030611",
    fogDensity: 0.013,
  });

  return list;
}

export const CITADEL_STATIONS: StationMeta[] = buildAllStations();
