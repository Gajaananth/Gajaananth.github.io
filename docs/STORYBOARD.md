# THE SIGNAL CITADEL — Cinematography & World Storyboard

> **Branch**: `story-citadel`  
> **Palette**: Obsidian Black (`#02040a`) · Deep Midnight Blue (`#061026`) · Brushed Metallic Silver (`#cbd8eb`) · Restrained Electric Blue (`#3f9cff`)  
> **Dynamic Lore Rule**: Every numeric figure in `src/data/lore.ts` is derived at runtime from `src/data/*.ts` (`projects.length`, `skillCategories.length`, `badges.length`, `experience.length`)—never hard-coded.

---

## World Spatial Layout (One Continuous Z-Axis Citadel)

The entire portfolio sits inside **one continuous architectural megastructure** suspended at the edge of the void along `-Z`, framed by a distant low-poly Citadel skyline silhouette (`Z: -110 to -160`):

| Zone | Z-Range | Real Portfolio Section(s) | Primary Assets |
| :--- | :--- | :--- | :--- |
| **0. The Void** | `Z: +28 -> +16` | Intro Reveal (non-blocking overlay) | Citadel Skyline Silhouette, Void Fog |
| **1. Arrival** | `Z: +14 -> +2` | `Hero` (`#hero`) | Colossal Dormant/Waking Core Armillary (`Z: 0`) |
| **2. The Archive Halls** | `Z: -6 -> -26` | `About` (`#about`) + Architect Relics | Obsidian Monolith Corridor, Ring Frames, `hero-portrait.webp`, `hero-workstation.webp` |
| **3. The Foundry** | `Z: -30 -> -58` | `Projects` (`#projects`) | Long Gantry, 12 Lit Project Vault Bays, Robotic Arms, Assembly Rigs |
| **4. The Neural Garden** | `Z: -62 -> -80` | `Skills` (`#skills`) | Instanced Neural Lattice (grouped by `skillCategories`), Patrol Drones, Tending Arm |
| **4B. Credential Vault Annex** | `Z: -82 -> -94` | `Badges` (`#badges`) | Recessed Silver Seal Monoliths along Garden Exit Gallery |
| **5. The Long Bridge** | `Z: -98 -> -124` | `Experience` (`#experience`) | Modular Bridge Spans over Deep Chasm, Inscription Pylons |
| **6. The Signal Tower** | `Z: -128 -> -154` | `Contact` (`#contact`) + `Footer` | Tower Base Platform, Vertical Spire + Void Beam, Transmit Console, Social Beacons |

---

## Camera Spline & Inter-Chapter Movement Architecture

1. **Dual Spline System (`CatmullRomCurve3`)**:
   - **Position Spline** passes smoothly from `Z = +12.5` down the Citadel axis to `Z = -132` with gentle lateral S-curve sweeps (`X: -2.6 to +2.8`) and elevation shifts (`Y: +0.4 to +3.2`) so monoliths, gantries, and arches frame the shot organically rather than flying straight down a sterile tube.
   - **LookAt Target Spline** leads `6m–14m` ahead of the camera and gently banks toward each chapter's focal structure (`Core -> Archive Relic Corridor -> Foundry Gantry -> Neural Lattice -> Credential Vault -> Bridge Span -> Signal Spire`).
2. **Scroll-to-Spline Coupling (Zero Scroll Hijacking)**:
   - Native document scrolling drives `scrollProgress` (`0..1`).
   - Instead of fixed uniform intervals, **chapter knots on the spline are mapped dynamically to each DOM section's measured scroll midpoint** (`ResizeObserver` + scroll container recalculation). Whether a visitor scrolls slowly past tall Project grids on mobile or fast on desktop, the camera arrives at each chapter's exact hero frame when that section enters center-viewport.
   - Exponential frame-rate-independent damping (`1 - Math.exp(-5.5 * dt)`) smooths wheel steps without ever overriding native scroll inertia or scrollbar dragging.
3. **Navbar Anchor Flight**:
   - Clicking any link in `Navbar` (`#hero`, `#about`, `#projects`, `#skills`, `#badges`, `#experience`, `#contact`) triggers native smooth scroll (or instant jump if `prefers-reduced-motion`) while temporarily boosting camera damping stiffness so the camera glides cleanly along the spline into that chapter.
4. **Damped Parallax & Reduced Motion**:
   - **Desktop fine pointer**: Subtle damped pointer offset (`±0.45m X`, `±0.25m Y`) layered atop the spline position.
   - **`prefers-reduced-motion: reduce`**: Disables continuous spline flight, parallax, and ambient orbital motion; camera snaps gently to discrete static chapter viewpoints with crossfaded lighting/fog transitions.

---

## Shot List (Chapters 0–6 + Credential Vault Annex)

### Chapter 0 — THE VOID (Intro Sequence, 2.2s, Skippable)
- **Purpose**: Visitor enters as a stray signal locking onto the Citadel. Non-blocking (`Skip` button `>=44px` + auto-clears in 2.2s, `180ms` under reduced motion).
- **Camera Path (Landscape)**: Starts at `[0, 1.4, 24]` looking at `[0, 0.8, -10]`, drifting steadily forward toward `[0, 0.9, 15.5]` as the Citadel silhouette emerges.
- **Focal Object**: Faint backlit outline of the **Core Armillary** and distant **Signal Tower** needle piercing the horizon fog.
- **Layers**:
  - *Foreground*: Single horizontal electric-blue scanning beam + subtle void dust motes.
  - *Midground*: Obsidian monolith gateposts emerging as silhouettes (`Z: +4`).
  - *Background*: Deep abyss sky dome (`#02040a`) + Citadel skyline silhouette (`Z: -140`).
- **Lighting & Fog Mood**: Near-total obsidian darkness, thick deep-midnight exponential fog (`#02050d`, density `0.048`), single cold silver rim pulse (`#a9c8f0`) sweeping across the horizon.
- **Real Sections & Images**: Intro overlay only; Hero DOM mounts ready beneath so LCP is never blocked.
- **Lore Captions (`src/data/lore.ts`)**:
  - `"SIGNAL ACQUIRED"`
  - `"COORDINATES LOCKED — EDGE OF VOID"`
- **Portrait-Phone Framing (`aspect < 1`)**:
  - Camera pulls back to `[0, 1.2, 26] -> [0, 0.9, 17.5]`, `FOV 58°`, keeping the scanning line and emerging Citadel silhouette centered in the upper-middle 55% of `100svh` above the bottom safe-area skip control.

---

### Chapter 1 — ARRIVAL (`Hero` / `#hero`)
- **Camera Path (Landscape)**: Glides from `[1.8, 0.8, 13.5]` to `[1.2, 0.5, 9.4]`, looking at `[-0.2, 0.3, 0]`, framing the colossal Core slightly right/center-stage while leaving clean negative space on the left for Hero typography.
- **Focal Object**: **The Core** — dormant obsidian-and-brushed-silver layered armillary rings awakening around a faceted obsidian heart that ignites with internal electric-blue energy.
- **Layers**:
  - *Foreground*: Soft obsidian vignette & dark floor-edge monolith plinths (`Z: +5`).
  - *Midground*: **The Core** (`Z: 0`, scale `1.35`) with slow counter-rotating metallic gimbals and volumetric radial light shaft.
  - *Background*: Flanking entry monoliths (`Z: -8`) leading into the Archive Halls + distant Citadel skyline.
- **Lighting & Fog Mood**: Fog thins to `0.026` (`#030714`); crisp studio key light (`#dceaff`) catches brushed silver edges; Core heart point light ramps from `0.4 -> 5.5` electric blue (`#3f9cff`) on arrival; restrained bloom on Core seams only.
- **Real Sections & Images**:
  - `Hero` section (all original text word-for-word: eyebrow, `GAJAANANTH`, role, `"View Projects"` & `"Let's Connect"` buttons).
  - `hero-portrait.webp` remains clearly visible on the right Hero stage (with subtle atmospheric rim blend), while both images also receive dedicated Relic framing in Chapter 2.
- **Lore Captions (`src/data/lore.ts`)**:
  - `"THE CORE REMEMBERS"`
  - `"ARMILLARY CORE — IGNITION DETECTED"`
- **Portrait-Phone Framing (`aspect < 1`)**:
  - `FOV` widens from `44° -> 56°`; camera shifts to `[0, 0.9, 12.2]` looking at `[0, 0.85, 0]` so **The Core** sits cleanly in the upper 45% of the viewport above the centered Hero copy & portrait stack (with a soft obsidian bottom scrim behind text so readability stays crisp).

---

### Chapter 2 — THE ARCHIVE HALLS (`About` / `#about`)
- **Camera Path (Landscape)**: Travels from `[1.2, 0.5, 9.4]` through the entry arch into the monolith colonnade (`[-1.6, 1.0, -5.5]` -> `[0.8, 1.1, -18.0]`), looking down the corridor toward `[0, 0.9, -24.0]`.
- **Focal Object**: Dual **Architect Relic Monoliths** — monumental obsidian slabs inlaid with brushed silver ring frames displaying the Architect's two preserved visual relics.
- **Layers**:
  - *Foreground*: Passing obsidian arch pillars (`Z: -7`, `Z: -12`) creating rhythmic parallax silhouettes.
  - *Midground*: Left & right Relic Monolith frames (`Z: -14` and `Z: -19`) + dormant sentinel glyph on the inner pillar.
  - *Background*: Deepening hall arches (`Z: -25`) glowing softly toward the Foundry entrance.
- **Lighting & Fog Mood**: Quiet museum-vault mood; cool midnight slate fog (`#040917`, density `0.024`); focused architectural overhead silver pools illuminating the monolith faces; soft electric-blue edge glow + faint scanline sheen on relic frames on appear/hover/tap.
- **Real Sections & Images**:
  - `About` section (all original copy word-for-word, `{projects.length}+` Projects Built, `Sri Lanka` Based in, `Worldwide` Remote work).
  - **Both existing images** (`hero-portrait.webp` and `hero-workstation.webp`) appear prominently as large, crisp, recognizable Architect Relics inside obsidian-silver ring/monolith frames (visible in the Archive gallery panel & projected cleanly without distortion, with subtle shader edge-glow/scanline on hover/tap).
- **Lore Captions (`src/data/lore.ts`)**:
  - `"ARCHIVE 01 — ARCHITECT RELICS"`
  - `"TRACE CONFIRMED — ORIGIN UNKNOWN"`
- **Portrait-Phone Framing (`aspect < 1`)**:
  - Camera centers down the hall axis (`[0, 1.15, -6.5] -> [0, 1.15, -18.5]`, `FOV 55°`) so the monolith colonnade frames the center-top behind the About glass panel and stacked Relic frames, avoiding edge clipping on narrow screens.

---

### Chapter 3 — THE FOUNDRY (`Projects` / `#projects`)
- **Camera Path (Landscape)**: Sweeps along the elevated Foundry gantry (`[-2.2, 1.6, -28.0]` -> `[2.0, 1.8, -48.0]`), banking gently across the illuminated vault bays (`lookAt: [0, 0.6, -44.0]`). Hovering or tapping any project card nudges the camera subtly (`±0.45m`) and wakes the corresponding 3D vault bay light & rig motion.
- **Focal Object**: **The Foundry Gantry & Vault Bays** — modular obsidian-and-silver industrial bays housing glowing blue containment cores, flanked by articulated **Robotic Arms** and **Assembly Rigs** still operating autonomously.
- **Layers**:
  - *Foreground*: Overhead gantry trusses & floating inspection rails (`Z: -32` to `-50`).
  - *Midground*: Instanced Vault Bays along the gantry (`${projects.length}` bays synchronized to real projects) + animated 3-joint **Robotic Arms** & **Assembly Rigs**.
  - *Background*: Cavernous industrial abyss and distant glowing catwalks leading to the Neural Garden (`Z: -62`).
- **Lighting & Fog Mood**: Deep industrial midnight (`#030816`, density `0.021`); stark metallic silver overhead gantry lights (`#c8dcf5`) contrasted with warm-cool electric-blue internal vault lighting (`#3c9dff`) pulsing when a vault wakes.
- **Real Sections & Images**:
  - `Projects` section (all 12 real projects, existing thumbnails, tags, descriptions, `View details` modal, GitHub & Live Demo links preserved 100%).
- **Lore Captions (`src/data/lore.ts`)**:
  - `"THE FOUNDRY STILL BUILDS"`
  - `` `${projects.length} VAULTS — POWER ONLINE` `` *(dynamically derived from `projects.length`)*
- **Portrait-Phone Framing (`aspect < 1`)**:
  - Camera pulls higher and tighter to `[0, 2.3, -29.0] -> [0, 2.3, -50.0]` (`FOV 58°`, `lookAt` pitched downward `-10°`) so the gantry bays and moving robotic arm silhouette remain visible in the upper viewport band above the single-column scrollable project cards (each card backed by a dark gradient scrim).

---

### Chapter 4 — THE NEURAL GARDEN (`Skills` / `#skills`)
- **Camera Path (Landscape)**: Emerges from the Foundry into an open vaulted sanctuary (`[1.8, 1.4, -60.0]` -> `[-1.2, 1.6, -74.0]`), orbiting partially around the living lattice (`lookAt: [0, 1.0, -70.0]`).
- **Focal Object**: **The Neural Lattice** — an instanced 3D network of crystalline nodes and glowing synaptic filaments grouped into `${skillCategories.length}` distinct clusters (`Frontend`, `Backend`, `Mobile`, `AI & automation`), tended by an articulated **Robotic Tending Arm** and orbiting **Patrol Drones**.
- **Layers**:
  - *Foreground*: Thin floating synaptic filament strands + sentinel patrol drone passing across frame.
  - *Midground*: Instanced 4-cluster Neural Lattice (`Z: -70`) + tending Robotic Arm (`Z: -73`) actively gesturing toward clusters.
  - *Background*: Illuminated Garden colonnade arches & Credential Vault Annex glowing softly ahead (`Z: -84`).
- **Lighting & Fog Mood**: Ethereal deep-blue bioluminescence (`#040c1f`, density `0.019`); crisp electric-blue pulse waves traveling along filaments; hovering/tapping any skill category isolates and brightens its matching cluster in real time.
- **Real Sections & Images**:
  - `Skills` section (all 4 `skillCategories` tabs and items preserved word-for-word, interactive hover/focus/tap sync to the 3D Neural Lattice).
- **Lore Captions (`src/data/lore.ts`)**:
  - `"THE LATTICE STILL GROWS"`
  - `` `${skillCategories.length} CLUSTERS — SYNAPSE ACTIVE` `` *(dynamically derived from `skillCategories.length`)*
- **Portrait-Phone Framing (`aspect < 1`)**:
  - Camera positions at `[0, 1.8, -61.5]` looking at `[0, 1.35, -71.0]` (`FOV 56°`), framing the Neural Lattice + Patrol Drone cleanly in the upper half while the skill tabs sit cleanly below with 44px+ touch targets.

---

### Chapter 4B — THE CREDENTIAL VAULT ANNEX (`Badges` / `#badges`)
- **Camera Path (Landscape)**: Glides smoothly through the exit gallery between the Neural Garden and Long Bridge (`[-1.0, 1.2, -80.0]` -> `[0.6, 1.1, -91.0]`, `lookAt: [0, 0.9, -95.0]`).
- **Focal Object**: **Nine Seal Pylons / Vault Alcove** — modular silver-trimmed obsidian alcoves recessed along the gallery wall, each bearing a subtle electric-blue verification crest.
- **Layers**:
  - *Foreground*: Transition gateway ribs (`Z: -81`).
  - *Midground*: Symmetrical Credential Alcove Pylons (`Z: -84` to `-92`).
  - *Background*: The dramatic chasm opening ahead onto **The Long Bridge**.
- **Lighting & Fog Mood**: Focused silver gallery key light (`#d8e7ff`), calm midnight blue fog (`#040918`, density `0.021`), restrained blue crest glow.
- **Real Sections & Images**:
  - `Badges` section (all 9 Google Cloud badges in `badges.ts` + Credly link preserved 100%).
- **Lore Captions (`src/data/lore.ts`)**:
  - `` `${badges.length} SEALS — VERIFIED` `` *(dynamically derived from `badges.length`)*
- **Portrait-Phone Framing (`aspect < 1`)**:
  - Centered corridor camera `[0, 1.25, -81.0] -> [0, 1.2, -91.5]`, `FOV 55°`, keeping the chasm reveal visible behind the 1–2 column badge cards.

---

### Chapter 5 — THE LONG BRIDGE (`Experience` / `#experience`)
- **Camera Path (Landscape)**: Walks steadily along the center-left of the suspended chasm bridge (`[0.5, 1.45, -96.0]` -> `[-0.4, 1.55, -120.0]`), looking forward toward the looming **Signal Tower** (`lookAt: [0, 2.2, -142.0]`).
- **Focal Object**: **Modular Obsidian-Silver Bridge Spans & Inscription Pylons** (`${experience.length}` illuminated milestone pylons spaced along the deck) suspended over a vast dark chasm.
- **Layers**:
  - *Foreground*: Brushed silver deck rails & passing milestone beacons (`Z: -102`, `-110`, `-118`).
  - *Midground*: Bridge trusses stretching forward + sentinel drone escorting alongside the span.
  - *Background*: Vast deep-void chasm below and **The Signal Tower** spire rising ahead with its vertical light beam.
- **Lighting & Fog Mood**: Monumental scale; deeper abyssal fog (`#030713`, density `0.017`) opening up the chasm vista; cool horizon rim light (`#5aaeff`) silhouetting the bridge ribs and tower spire.
- **Real Sections & Images**:
  - `Experience` section (all 3 timeline entries in `experience.ts` preserved word-for-word as bridge chronicle inscriptions).
- **Lore Captions (`src/data/lore.ts`)**:
  - `"SPANS ACROSS THE CHASM"`
  - `` `${experience.length} CHRONICLES — INTACT` `` *(dynamically derived from `experience.length`)*
- **Portrait-Phone Framing (`aspect < 1`)**:
  - Camera rises slightly (`Y: 1.85`, `FOV 57°`, `X: 0`) so both the leading bridge deck rails and the distant Signal Tower beam appear cleanly above/around the single-column timeline cards.

---

### Chapter 6 — THE SIGNAL TOWER (`Contact` / `#contact` + `Footer`)
- **Camera Path (Landscape)**: Arrives at the circular Tower Base Platform (`[0.0, 1.6, -126.0]` -> `[0.0, 2.1, -133.5]`), tilting upward toward the soaring **Signal Tower Spire** (`lookAt: [0, 4.2, -144.0]`).
- **Focal Object**: **The Signal Tower Spire** — tiered obsidian-and-silver spire firing a serene, continuous vertical **Transmission Beam** into the void, anchored by a circular platform and **4 Signal Beacons** around the perimeter.
- **Layers**:
  - *Foreground*: Circular transmit platform rim & subtle floating dust rising gently in the beam updraft.
  - *Midground*: **The Signal Tower** (`Z: -144`) + volumetric god-ray beam + 4 glowing beacon pylons.
  - *Background*: Infinite deep obsidian sky dome & distant Citadel horizon behind.
- **Lighting & Fog Mood**: Reverent, quiet, luminous resolution; fog opens (`#030611`, density `0.014`); clean vertical electric-blue beam light (`#4fa8ff`) + warm-silver platform rim highlights.
- **Real Sections & Images**:
  - `Contact` section (EmailJS logic, validation, service/template IDs, env vars, `gajaananthn@gmail.com`, `+94 789 295 665`, and `hero-workstation.webp` untouched functionally; styled as the **Transmit Console** at the tower base).
  - `Footer` (all 4 social links — GitHub, LinkedIn, Instagram, Facebook — styled as Signal Beacons).
- **Lore Captions (`src/data/lore.ts`)**:
  - `"TRANSMISSION BEAM — ACTIVE"`
  - `"AWAITING RETURN SIGNAL"`
- **Portrait-Phone Framing (`aspect < 1`)**:
  - Camera pulls back slightly (`[0, 2.2, -124.5]`, `FOV 58°`, `lookAt: [0, 4.8, -144.0]`) so the spire and upward beam rise prominently in the top 38% of the portrait screen above the full-width Transmit Console form (`>=44px` inputs/buttons, `env(safe-area-inset-bottom)` footer clearance).

---

## Reordered Implementation Roadmap (For Approval)

1. **Phase 2 — Blender Modular Kit (HIGH + LOW LODs)**: Create `/blender-source` (`README.md` + `bpy` scripts), bake AO/lighting where helpful, and export both **HIGH** and **LOW LOD** optimized `.glb` assets into `/public/models` and `/public/textures` (with Blender visual preview inspection).
2. **Phase 3 — 3D World, Quality Tiers & Aspect-Aware Framing (Built Together)**:
   - Implement the single connected Signal Citadel 3D scene, dual `CatmullRomCurve3` camera spline, volumetric fog/god-rays, HDR reflections, instanced Foundry/Neural Garden, animated robotic arms & sentinel drone, and chapter-ahead lazy loading/disposal.
   - Build runtime **HIGH / MEDIUM / LOW / FALLBACK** tier detection (`detect-gpu` + screen/memory/pointer/`PerformanceMonitor`), remembered `Auto / High / Low / Off` Quality toggle, and **aspect-aware portrait/landscape camera FOV & composition framing** directly into the world engine.
3. **Phase 4 — Sections, Relics, Mystery Layer & Motion**:
   - Create approved `src/data/lore.ts` (all counts derived dynamically from `src/data/*.ts`).
   - Frame `hero-portrait.webp` and `hero-workstation.webp` as Archive Hall relics (edge-glow/scanline shader polish), restyle all 7 sections + Footer (preserving `Contact.tsx` EmailJS logic verbatim), add 4 hidden clickable/hoverable architectural glyphs + the Core heart secret + optional muted-by-default Web Audio synth toggle, and finalize GSAP ScrollTrigger spline sync, `dvh`/`svh`, safe-area insets, text scrims, 44px touch targets, and `prefers-reduced-motion` crossfades.
4. **Phase 5 — Performance, Device Matrix & Regression QA**:
   - Audit payload budgets (`<3 MB` desktop / `<1.5 MB` mobile gzipped), draw calls (`<150` desktop / `<60` mobile), tab-hidden/offscreen pause, WebGL context-loss recovery, EmailJS & all links, `oxlint`, `tsc -b && vite build`, and multi-viewport QA.
