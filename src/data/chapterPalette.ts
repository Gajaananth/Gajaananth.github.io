export const CHAPTER_PALETTE = {
  arrival: { accent: "#55d9ff", rim: "#b9edff" },
  archive: { accent: "#9ccfff", rim: "#d9efff" },
  foundry: { accent: "#ffb65c", rim: "#ffe0b5" },
  garden: { accent: "#77e2ae", rim: "#c5ffe1" },
  credentials: { accent: "#e8cb82", rim: "#fff0c4" },
  achievements: { accent: "#65bcff", rim: "#c4e7ff" },
  bridgeTower: { accent: "#b5a0ff", rim: "#e3d9ff" },
} as const;

export const SECTION_PALETTE = {
  hero: CHAPTER_PALETTE.arrival,
  about: CHAPTER_PALETTE.archive,
  projects: CHAPTER_PALETTE.foundry,
  skills: CHAPTER_PALETTE.garden,
  badges: CHAPTER_PALETTE.credentials,
  achievements: CHAPTER_PALETTE.achievements,
  experience: CHAPTER_PALETTE.bridgeTower,
  contact: CHAPTER_PALETTE.bridgeTower,
} as const;
