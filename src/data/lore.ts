import { projects } from "./projects";
import { skillCategories } from "./skills";
import { badges } from "./badges";
import { experience } from "./experience";
import { SOCIALS } from "./socials";

export interface ChapterLore {
  chapterId: string;
  code: string;
  primary: string;
  secondary: string;
}

export const CHAPTER_LORE: Record<string, ChapterLore> = {
  void: {
    chapterId: "void",
    code: "00",
    primary: "SIGNAL ACQUIRED",
    secondary: "COORDINATES LOCKED — EDGE OF VOID",
  },
  hero: {
    chapterId: "hero",
    code: "01",
    primary: "THE CORE REMEMBERS",
    secondary: "ARMILLARY CORE — IGNITION DETECTED",
  },
  about: {
    chapterId: "about",
    code: "02",
    primary: "ARCHIVE 01 — ARCHITECT RELICS",
    secondary: "TRACE CONFIRMED — ORIGIN UNKNOWN",
  },
  projects: {
    chapterId: "projects",
    code: "03",
    primary: "THE FOUNDRY STILL BUILDS",
    secondary: `${projects.length} VAULTS — POWER ONLINE`,
  },
  skills: {
    chapterId: "skills",
    code: "04",
    primary: "THE LATTICE STILL GROWS",
    secondary: `${skillCategories.length} CLUSTERS — SYNAPSE ACTIVE`,
  },
  badges: {
    chapterId: "badges",
    code: "04B",
    primary: "CREDENTIAL VAULT ANNEX",
    secondary: `${badges.length} SEALS — VERIFIED`,
  },
  experience: {
    chapterId: "experience",
    code: "05",
    primary: "SPANS ACROSS THE CHASM",
    secondary: `${experience.length} CHRONICLES — INTACT`,
  },
  contact: {
    chapterId: "contact",
    code: "06",
    primary: "TRANSMISSION BEAM — ACTIVE",
    secondary: `${SOCIALS.length} BEACONS — AWAITING RETURN SIGNAL`,
  },
};

export const MYSTERY_GLYPHS = [
  { id: "glyph-archive", chapter: "about", text: "HE FORGED MIND FROM SILICON" },
  { id: "glyph-foundry", chapter: "projects", text: "HIS MACHINES OUTLIVED HIS DEPARTURE" },
  { id: "glyph-garden", chapter: "skills", text: "THE LATTICE DREAMS IN BLUE" },
  { id: "glyph-bridge", chapter: "experience", text: "EVERY SPAN LEADS TO TRANSMISSION" },
] as const;

export const CORE_SECRET_MESSAGE = "ARCHITECT TRACE: GAJAANANTH — STILL LISTENING";
