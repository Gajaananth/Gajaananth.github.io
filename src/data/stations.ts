import { projects, type Project } from "./projects";
import { skillCategories } from "./skills";
import { badges } from "./badges";
import { experience } from "./experience";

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
    accentHex: "#4ea8ff",
    posePhase: 0.0,
  },
  "tradiq-zium-growthos": {
    archetype: "neural-core",
    propKind: "prism-triad",
    accentHex: "#7bc8ff",
    posePhase: 1.1,
  },
  "school-finder": {
    archetype: "assembly-arm",
    propKind: "map-pin-ring",
    accentHex: "#9fc4ec",
    posePhase: 2.2,
  },
  "tzit-education-erp-lms": {
    archetype: "vault-forge",
    propKind: "archive-plinths",
    accentHex: "#3d88f2",
    posePhase: 3.3,
  },
  "selva-nadhanam": {
    archetype: "drone-swarm",
    propKind: "sos-mast",
    accentHex: "#89d2ff",
    posePhase: 0.7,
  },
  karuppu: {
    archetype: "neural-core",
    propKind: "task-orbit",
    accentHex: "#469dff",
    posePhase: 1.9,
  },
  "tradiq-zium": {
    archetype: "assembly-arm",
    propKind: "brand-pylon",
    accentHex: "#cbd8eb",
    posePhase: 2.9,
  },
  "aurelia-coffee": {
    archetype: "assembly-arm",
    propKind: "glass-panels",
    accentHex: "#66b4ff",
    posePhase: 4.1,
  },
  acceseries: {
    archetype: "signal-conveyor",
    propKind: "stock-shuttle",
    accentHex: "#92cffc",
    posePhase: 1.4,
  },
  "buyme-supermarket": {
    archetype: "drone-swarm",
    propKind: "dispatch-cube",
    accentHex: "#3c8dff",
    posePhase: 2.6,
  },
  cakebloom: {
    archetype: "signal-conveyor",
    propKind: "tiered-pedestal",
    accentHex: "#b4dcff",
    posePhase: 3.8,
  },
  "lanka-mushroom": {
    archetype: "assembly-arm",
    propKind: "showcase-plates",
    accentHex: "#5aaeff",
    posePhase: 5.0,
  },
};

export function getProjectMachine(project: Project): ProjectMachineSpec {
  return (
    PROJECT_MACHINES[project.id] ?? {
      archetype: "vault-forge",
      propKind: "ledger-cylinder",
      accentHex: "#4ea8ff",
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
  | "experience"
  | "contact";

export interface StationMeta {
  id: string;
  chapterId: ChapterId;
  chapterLabel: string;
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

export const CHAPTER_ORDER: { id: ChapterId; label: string; sectionId: string }[] = [
  { id: "hero", label: "01 · Arrival", sectionId: "hero" },
  { id: "about", label: "02 · Archive Halls", sectionId: "about" },
  { id: "projects", label: "03 · The Foundry", sectionId: "projects" },
  { id: "skills", label: "04 · Neural Garden", sectionId: "skills" },
  { id: "badges", label: "04B · Credential Annex", sectionId: "badges" },
  { id: "experience", label: "05 · Long Bridge", sectionId: "experience" },
  { id: "contact", label: "06 · Signal Tower", sectionId: "contact" },
];

export const RELIC_STATIONS_COUNT = 2;

export function buildAllStations(): StationMeta[] {
  const list: StationMeta[] = [];

  // 1. Arrival (Hero): Portrait aims below Core so Core fills top 40% cleanly above card
  list.push({
    id: "hero-core",
    chapterId: "hero",
    chapterLabel: "Arrival",
    sectionId: "hero",
    indexInChapter: 0,
    totalInChapter: 1,
    holdSvh: 100,
    landscapePos: [0.35, 0.75, 11.4],
    landscapeLook: [-1.55, 0.35, 0],
    landscapeFov: 45,
    portraitPos: [0, 0.95, 10.6],
    portraitLook: [0, -2.05, 0],
    portraitFov: 52,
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
      chapterLabel: "Archive Halls",
      sectionId: "about",
      indexInChapter: i,
      totalInChapter: RELIC_STATIONS_COUNT,
      holdSvh: 100,
      landscapePos: [side * -1.35, 1.4, z + 5.2],
      landscapeLook: [side * 1.4, 1.15, z - 2.2],
      landscapeFov: 45,
      portraitPos: [side * 0.25, 1.35, z + 5.0],
      portraitLook: [side * 2.15, -1.25, z - 2.2],
      portraitFov: 54,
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
      chapterLabel: "The Foundry",
      sectionId: "projects",
      indexInChapter: i,
      totalInChapter: projects.length,
      holdSvh: 100,
      landscapePos: [side * -1.6, 1.45, z + 4.3],
      landscapeLook: [side * 2.55, 0.95, z],
      landscapeFov: 46,
      portraitPos: [side * 0.6, 1.4, z + 5.4],
      portraitLook: [side * 2.85, -1.1, z],
      portraitFov: 54,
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
      chapterLabel: "Neural Garden",
      sectionId: "skills",
      indexInChapter: i,
      totalInChapter: skillCategories.length,
      holdSvh: 75,
      landscapePos: [cx * 0.9 + 0.4, 2.05, cz + 7.2],
      landscapeLook: [cx * 0.35 + 1.4, 1.05, cz - 0.8],
      landscapeFov: 46,
      portraitPos: [cx * 0.5, 1.95, cz + 6.8],
      portraitLook: [cx * 0.55, -0.85, cz - 0.5],
      portraitFov: 54,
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
      chapterLabel: "Credential Annex",
      sectionId: "badges",
      indexInChapter: i,
      totalInChapter: badges.length,
      holdSvh: 45,
      landscapePos: [side * -0.95, 1.25, z + 3.8],
      landscapeLook: [side * 2.1, 1.05, z],
      landscapeFov: 45,
      portraitPos: [side * 0.45, 1.25, z + 4.3],
      portraitLook: [side * 2.2, -0.85, z],
      portraitFov: 54,
      fogColor: "#040918",
      fogDensity: 0.02,
    });
  });

  // 5. The Long Bridge (1 station per experience item in experience.ts, ~75svh)
  experience.forEach((exp, i) => {
    const z = -137 - i * 5.2;
    const side = i % 2 === 0 ? -1 : 1;
    list.push({
      id: `span-${exp.id}`,
      chapterId: "experience",
      chapterLabel: "Long Bridge",
      sectionId: "experience",
      indexInChapter: i,
      totalInChapter: experience.length,
      holdSvh: 75,
      landscapePos: [side * -0.7, 1.65, z + 5.0],
      landscapeLook: [side * 0.65, 1.55, z - 6.0],
      landscapeFov: 46,
      portraitPos: [side * 0.25, 1.45, z + 5.2],
      portraitLook: [side * 1.15, -1.05, z - 3.5],
      portraitFov: 54,
      fogColor: "#030713",
      fogDensity: 0.016,
    });
  });

  // 6. The Signal Tower (Contact + Footer, ~100svh)
  // Desktop puts form on left & Tower + Beam on right; Phone puts Tower + Beam in top 40%
  list.push({
    id: "signal-tower",
    chapterId: "contact",
    chapterLabel: "Signal Tower",
    sectionId: "contact",
    indexInChapter: 0,
    totalInChapter: 1,
    holdSvh: 100,
    landscapePos: [-4.2, 2.55, -147.2],
    landscapeLook: [-3.9, 4.45, -165.0],
    landscapeFov: 48,
    portraitPos: [0, 3.15, -138.2],
    portraitLook: [0, -1.8, -165.0],
    portraitFov: 56,
    fogColor: "#030611",
    fogDensity: 0.013,
  });

  return list;
}

export const CITADEL_STATIONS: StationMeta[] = buildAllStations();
