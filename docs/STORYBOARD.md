# THE SIGNAL CITADEL — Cinematography & World Storyboard

> **Branch**: `story-citadel`  
> **Palette**: Obsidian Black (`#02040a`) · Deep Midnight Blue (`#061026`) · Brushed Metallic Silver (`#cbd8eb`) · Restrained Electric Blue (`#3f9cff`)  
> **Dynamic Data Rule**: Zero hard-coded counts anywhere (vaults, seals, beacons, milestones, clusters). All counts derive dynamically from `src/data/*.ts` (`projects.length`, `skillCategories.length`, `badges.length`, `experience.length`, `SOCIALS.length`).  
> **Modular Blender Rule**: Export **ONE** reusable Vault Bay and **ONE** reusable Credential Seal (plus modular monolith/arch/gantry/bridge/beacon pieces), instanced at runtime according to data counts, in both **HIGH** and **LOW** LODs.  
> **Effects Rule**: Scene exponential fog (`fogExp2`) + additive cone meshes for light shafts (no ray-marching); selective bloom tiered by device.

---

## World Spatial Layout (One Continuous Z-Axis Citadel)

The entire portfolio sits inside **one continuous architectural megastructure** suspended at the edge of the void along `-Z`, framed by a distant low-poly Citadel skyline silhouette (`Z: -115 to -165`) and a **faint persistent Signal Tower beam on the horizon visible from Chapter 1 onward** (`Z: -146`):

| Zone | Z-Range | Real Portfolio Section(s) | Primary Assets |
| :--- | :--- | :--- | :--- |
| **0. The Void** | `Z: +28 -> +16` | Intro Reveal (non-blocking overlay) | Citadel Skyline Silhouette, Scanning Beam, Void Fog |
| **1. Arrival** | `Z: +14 -> +2` | `Hero` (`#hero`) | Colossal Dormant/Waking Core Armillary (`Z: 0`) + Distant Horizon Tower Beam |
| **2. The Archive Halls** | `Z: -6 -> -26` | `About` (`#about`) + Architect Relics | Obsidian Monolith Corridor, Ring Frames, `hero-portrait.webp`, `hero-workstation.webp` |
| **3. The Foundry** | `Z: -30 -> -58` | `Projects` (`#projects`) | Long Gantry, `projects.length` Instanced Vault Bays, Robotic Arms, Assembly Rigs |
| **4. The Neural Garden** | `Z: -62 -> -80` | `Skills` (`#skills`) | Instanced Neural Lattice (`skillCategories.length` clusters), Patrol Drones, Tending Arm |
| **4B. Credential Vault Annex** | `Z: -82 -> -94` | `Badges` (`#badges`) | `badges.length` Instanced Silver Seal Monoliths along Garden Exit Gallery |
| **5. The Long Bridge** | `Z: -98 -> -124` | `Experience` (`#experience`) | Modular Bridge Spans over Deep Chasm, `experience.length` Inscription Pylons |
| **6. The Signal Tower** | `Z: -128 -> -154` | `Contact` (`#contact`) + `Footer` | Tower Base Platform, Vertical Spire + Void Beam, Transmit Console, `SOCIALS.length` Beacons |

---

## Pacing & Pure-3D Interludes (`~50svh` Lore Gaps)

- Between consecutive chapters, a **`~50svh` empty scroll gap** (`min-height: 50svh`) opens the screen to the 3D Citadel, displaying **only the quiet lore caption** anchored safely away from the focal object.
- On portrait phones (`aspect < 1`) as well as desktop, this gives each chapter transition a pure, unobstructed 3D reveal moment before the next content panel arrives.
- Content cards and typography sit over soft dark gradient scrims and never obscure the chapter's focal 3D object.

---

## Camera Spline & Inter-Chapter Movement Architecture

1. **Dual Spline System (`CatmullRomCurve3`)**:
   - **Position Spline** travels continuously from `Z = +12.5` down the Citadel axis to `Z = -132` with gentle lateral S-curve sweeps (`X: -2.6 to +2.8`) and elevation shifts (`Y: +0.5 to +3.2`).
   - **LookAt Target Spline** leads `6m–14m` ahead of the camera and banks smoothly toward each chapter's focal structure.
2. **Scroll-to-Spline Coupling (Zero Scroll Hijacking)**:
   - Native document scrolling drives `scrollProgress` (`0..1`).
   - Chapter knots on the spline map dynamically to each DOM section's measured scroll midpoint (`ResizeObserver` + scroll recalculation), while `~50svh` lore interludes carry the camera smoothly through transition portals/corridors between chapters.
   - Frame-rate-independent exponential damping (`1 - Math.exp(-5.5 * dt)`) smooths scroll steps without overriding native scroll inertia or scrollbar dragging.
3. **Aspect-Aware Framing**:
   - Runtime camera framing reads `viewport.width / viewport.height` (`aspect`):
     - **Landscape (`aspect >= 1`)**: Standard cinematic `FOV ~44°–46°`, focal object offset slightly toward open negative space opposite text columns.
     - **Portrait (`aspect < 1`)**: Widens `FOV` dynamically (`~54°–58°`), pulls camera back along Z and elevates/pitches `lookAt` so the focal object sits cleanly in the upper 40–48% safe frame above bottom-anchored scrims and cards.
4. **Navbar Anchor Flight & Reduced Motion**:
   - Clicking any `Navbar` link uses native smooth scroll while temporarily tightening camera damping so the camera glides cleanly along the spline to that chapter.
   - `prefers-reduced-motion: reduce` disables continuous spline flight, parallax, and idle spins, snapping gently to discrete chapter viewpoints with crossfades.

---

## Shot List (Chapters 0–6 + Credential Vault Annex)

### Chapter 0 — THE VOID (Intro Sequence, 2.2s, Skippable)
- **Camera Path (Landscape)**: `[0, 1.4, 24]` → `[0, 0.9, 15.5]`, looking at `[0, 0.8, -10]`, `FOV 46°`.
- **Focal Object**: Emerging silhouette of **The Core** and the faint distant **Signal Tower** spire needle piercing the void fog.
- **Layers**:
  - *Foreground*: Single horizontal electric-blue scanning line + sparse void dust.
  - *Midground*: Entry gate monolith silhouettes (`Z: +4`).
  - *Background*: Deep obsidian sky dome (`#02040a`) + distant Citadel skyline (`Z: -145`) + faint distant tower beam hint.
- **Lighting & Fog Mood**: Near-total obsidian darkness, thick deep-midnight exponential fog (`#02050d`, density `0.046`), subtle cold silver rim pulse (`#a9c8f0`).
- **Real Sections & Images**: Non-blocking intro overlay; Hero DOM mounts underneath.
- **Lore Captions (`src/data/lore.ts`)**: `"SIGNAL ACQUIRED"` · `"COORDINATES LOCKED — EDGE OF VOID"`
- **Portrait-Phone Framing (`aspect < 1`)**: `[0, 1.3, 26]` → `[0, 1.0, 17.5]`, `FOV 58°`, centering the scanning pulse and Citadel silhouette in the upper-middle 55% of `100svh` above the `>=44px` Skip control.

---

### Chapter 1 — ARRIVAL (`Hero` / `#hero`)
- **Camera Path (Landscape)**: `[1.8, 0.8, 13.5]` → `[1.2, 0.55, 9.4]`, looking at `[0.15, 0.3, 0]`, `FOV 45°`.
- **Focal Object**: **The Core** (`Z: 0`) — colossal dormant obsidian-and-brushed-silver armillary of interlocking metallic rings around a faceted obsidian heart that ignites with electric-blue light.
- **Layers**:
  - *Foreground*: Subtle obsidian rim plinths (`Z: +5`).
  - *Midground*: **The Core** (`Z: 0`) + additive cone volumetric light shafts.
  - *Background*: Archive entry arches (`Z: -8`), distant Citadel skyline, and **faint persistent Signal Tower vertical beam on the horizon (`Z: -146`)**.
- **Lighting & Fog Mood**: Fog eases to `0.025` (`#030714`); crisp silver key light; Core heart point light ignites (`0.5 -> 5.2`); restrained bloom on Core seams only.
- **Real Sections & Images**:
  - `Hero` section (word-for-word existing copy: eyebrow, `GAJAANANTH`, role, CTAs).
  - `hero-portrait.webp` is kept **visible, crisp, small, and secondary** (compact architectural portrait badge/inset alongside the hero copy) so **The Core** remains the single dominant focal point.
- **Lore Captions (`src/data/lore.ts`)**: `"THE CORE REMEMBERS"` · `"ARMILLARY CORE — IGNITION DETECTED"`
- **Portrait-Phone Framing (`aspect < 1`)**: `FOV 56°`, camera `[0, 1.05, 12.4]` looking at `[0, 0.85, 0]`, placing **The Core** cleanly in the upper 45% of the viewport above the Hero copy and compact secondary portrait inset (backed by a soft bottom scrim).

---

### Chapter 2 — THE ARCHIVE HALLS (`About` / `#about`)
- **Camera Path (Landscape)**: Glides through the entry arch into the monolith colonnade (`[-1.5, 1.0, -6.5]` → `[0.8, 1.1, -18.5]`), looking toward `[0, 0.9, -24.5]`, `FOV 45°`.
- **Focal Object**: **Architect Relic Monoliths** — two monumental obsidian-and-silver ring-framed monoliths revealing the Architect's preserved visual relics.
- **Layers**:
  - *Foreground*: Passing obsidian arch ribs (`Z: -7`, `Z: -12`).
  - *Midground*: Left & right Relic Monolith frames (`Z: -14`, `Z: -19`) + subtle additive cone light shafts from overhead skylights.
  - *Background*: Foundry entrance gateway (`Z: -26`) + distant horizon Signal Tower beam still faintly visible down the central axis.
- **Lighting & Fog Mood**: Quiet museum-vault mood (`#040917`, density `0.023`); crisp silver overhead spots on monolith faces; subtle electric-blue edge glow and faint scanline shader polish on relic frames.
- **Real Sections & Images**:
  - `About` section (all original bio copy and stats `{projects.length}+`, `Sri Lanka`, `Worldwide` word-for-word).
  - **Large Framed Relic Reveal**: Both `hero-portrait.webp` and `hero-workstation.webp` appear large, unmistakable, and clearly recognizable inside obsidian-silver ring/monolith frames.
- **Lore Captions (`src/data/lore.ts`)**: `"ARCHIVE 01 — ARCHITECT RELICS"` · `"TRACE CONFIRMED — ORIGIN UNKNOWN"`
- **Portrait-Phone Framing (`aspect < 1`)**: `[0, 1.25, -7.0]` → `[0, 1.2, -19.0]`, `FOV 55°`, centering the monolith colonnade in the upper viewport band above the About copy and large stacked Relic frames.

---

### Chapter 3 — THE FOUNDRY (`Projects` / `#projects`)
- **Camera Path (Landscape)**: Sweeps along the elevated Foundry gantry (`[-2.2, 1.65, -28.5]` → `[2.0, 1.85, -49.0]`), looking across the illuminated vault bays (`lookAt: [0, 0.6, -44.0]`). Project card hover/tap wakes the matching vault light/rig motion and gently nudges the camera.
- **Focal Object**: **The Foundry Gantry & Reusable Vault Bays** (`projects.length` instanced from **1 modular Vault Bay**) + articulated **Robotic Arms** & **Assembly Rigs** still operating autonomously.
- **Layers**:
  - *Foreground*: Overhead gantry beams & inspection rails (`Z: -32` to `-50`).
  - *Midground*: `projects.length` instanced Vault Bays lit from within + animated 3-joint Robotic Arms & Assembly Rigs.
  - *Background*: Industrial chasm and Neural Garden threshold (`Z: -62`) + distant Signal Tower beam on the horizon.
- **Lighting & Fog Mood**: Deep industrial midnight (`#030816`, density `0.020`); brushed silver gantry highlights + electric-blue internal vault glow + subtle additive downward light cones.
- **Real Sections & Images**: `Projects` section (all real `projects` entries, thumbnails, modals, GitHub & Live Demo links preserved 100%).
- **Lore Captions (`src/data/lore.ts`)**: `"THE FOUNDRY STILL BUILDS"` · `` `${projects.length} VAULTS — POWER ONLINE` ``
- **Portrait-Phone Framing (`aspect < 1`)**: `[0, 2.35, -29.5]` → `[0, 2.35, -50.5]`, `FOV 58°`, pitching `lookAt` slightly downward so the gantry vaults and moving robotic arm sit clearly in the upper band above single-column project cards.

---

### Chapter 4 — THE NEURAL GARDEN (`Skills` / `#skills`)
- **Camera Path (Landscape)**: Enters the open Garden sanctuary (`[1.8, 1.4, -60.0]` → `[-1.2, 1.6, -74.0]`), orbiting gently around `[0, 1.0, -70.0]`.
- **Focal Object**: **The Neural Lattice** — instanced glowing nodes & filaments grouped dynamically by `skillCategories.length`, with signals pulsing along edges, tended by an articulated **Robotic Arm** and orbiting **Patrol Drones**.
- **Layers**:
  - *Foreground*: Passing Patrol Drone & thin synaptic filament strands.
  - *Midground*: Instanced Neural Lattice (`Z: -70`) + tending Robotic Arm (`Z: -73`) + additive glow cones.
  - *Background*: Credential Vault Annex exit gallery (`Z: -84`) + faint horizon Signal Tower beam.
- **Lighting & Fog Mood**: Deep-blue synaptic bioluminescence (`#040c1f`, density `0.018`); hovering/tapping a skill category isolates and energizes its matching node cluster.
- **Real Sections & Images**: `Skills` section (all `skillCategories` tabs & items preserved word-for-word, synced live to the 3D lattice).
- **Lore Captions (`src/data/lore.ts`)**: `"THE LATTICE STILL GROWS"` · `` `${skillCategories.length} CLUSTERS — SYNAPSE ACTIVE` ``
- **Portrait-Phone Framing (`aspect < 1`)**: `[0, 1.85, -61.5]` → `[0, 1.75, -73.0]`, `FOV 56°`, framing the Neural Lattice + Patrol Drone + Robotic Arm in the upper 45% above skill category buttons (`>=44px` tap targets).

---

### Chapter 4B — THE CREDENTIAL VAULT ANNEX (`Badges` / `#badges`)
- **Camera Path (Landscape)**: Glides down the exit gallery (`[-1.0, 1.2, -80.5]` → `[0.6, 1.1, -91.0]`), looking toward `[0, 0.9, -96.0]`.
- **Focal Object**: **Reusable Credential Seal Alcoves** (`badges.length` instanced from **1 modular Seal Pylon**) recessed along the gallery walls before the chasm opens.
- **Layers**:
  - *Foreground*: Gateway frame ribs (`Z: -81`).
  - *Midground*: `badges.length` instanced obsidian-silver Seal Alcoves (`Z: -84` to `-92`).
  - *Background*: Chasm opening onto **The Long Bridge** with the Signal Tower beam rising beyond.
- **Lighting & Fog Mood**: Crisp silver gallery light, midnight blue fog (`#040918`, density `0.020`), subtle electric-blue seal crests.
- **Real Sections & Images**: `Badges` section (all `badges` entries and Credly link preserved 100%).
- **Lore Captions (`src/data/lore.ts`)**: `` `${badges.length} SEALS — VERIFIED` ``
- **Portrait-Phone Framing (`aspect < 1`)**: `[0, 1.3, -81.0]` → `[0, 1.25, -91.5]`, `FOV 55°`, keeping the Seal Alcoves and chasm threshold clear above the badge grid.

---

### Chapter 5 — THE LONG BRIDGE (`Experience` / `#experience`)
- **Camera Path (Landscape)**: Walks steadily along the suspended chasm bridge (`[0.5, 1.45, -96.0]` → `[-0.4, 1.55, -120.0]`), looking forward toward `[0, 2.2, -144.0]`.
- **Focal Object**: **Modular Bridge Spans & Inscription Pylons** (`experience.length` milestone beacons spaced along the span) crossing the void toward the Signal Tower.
- **Layers**:
  - *Foreground*: Brushed silver deck rails & milestone beacons (`Z: -102` to `-118`).
  - *Midground*: Bridge trusses + sentinel patrol drone escorting beside the span.
  - *Background*: Deep chasm abyss below and **The Signal Tower** spire & beam rising ahead (`Z: -146`).
- **Lighting & Fog Mood**: Monumental chasm scale; deep abyssal fog (`#030713`, density `0.016`); cool horizon rim light silhouetting bridge arches and the approaching tower.
- **Real Sections & Images**: `Experience` section (all `experience` timeline entries preserved word-for-word).
- **Lore Captions (`src/data/lore.ts`)**: `"SPANS ACROSS THE CHASM"` · `` `${experience.length} CHRONICLES — INTACT` ``
- **Portrait-Phone Framing (`aspect < 1`)**: `[0, 1.9, -97.0]` → `[0, 1.9, -120.0]`, `FOV 57°`, raising camera slightly so bridge rails, inscription pylons, and the approaching Signal Tower beam stay unobstructed above the timeline cards.

---

### Chapter 6 — THE SIGNAL TOWER (`Contact` / `#contact` + `Footer`)
- **Camera Path (Landscape)**: Arrives on the Tower Base Platform (`[0, 1.6, -126.0]` → `[0, 2.1, -133.5]`), tilting upward toward the Spire (`lookAt: [0, 4.4, -146.0]`).
- **Focal Object**: **The Signal Tower Spire** (`Z: -146`) firing a tall additive volumetric cone **Transmission Beam** straight into the void, ringed by `SOCIALS.length` instanced **Signal Beacons**.
- **Layers**:
  - *Foreground*: Circular transmit platform rim & rising updraft dust.
  - *Midground*: **The Signal Tower** + additive cone beam + `SOCIALS.length` Beacon Pylons.
  - *Background*: Infinite obsidian sky dome & distant Citadel horizon behind.
- **Lighting & Fog Mood**: Quiet, luminous resolution; fog opens (`#030611`, density `0.013`); serene electric-blue spire beam + brushed-silver platform highlights.
- **Real Sections & Images**:
  - `Contact` section (EmailJS logic, validation, service/template IDs, env vars, `gajaananthn@gmail.com`, `+94 789 295 665`, and submit behavior **completely untouched**; styled as the **Transmit Console** at the tower base).
  - `Footer` (`SOCIALS.length` social links styled as Signal Beacons).
- **Lore Captions (`src/data/lore.ts`)**: `"TRANSMISSION BEAM — ACTIVE"` · `"AWAITING RETURN SIGNAL"`
- **Portrait-Phone Framing (`aspect < 1`)**: `[0, 2.25, -124.5]`, `FOV 58°`, `lookAt: [0, 4.9, -146.0]`, framing the Spire and upward beam in the upper 38% of the portrait screen above the full-width Transmit Console form (`>=44px` targets, `env(safe-area-inset-bottom)` clearance).

---

## Reordered Implementation Roadmap

1. **Phase 2A — GREYBOX (Current)**: Plain primitive boxes/cylinders/cones along the real Citadel layout, dual `CatmullRomCurve3` spline, scroll-to-spline sync, `~50svh` inter-chapter lore gaps, faint persistent horizon Tower beam, and portrait/landscape aspect-aware framing. Verify on desktop + phone-size viewports and **stop to show screenshots**.
2. **Phase 2B — Blender Modular Kit & Chapter Stills**: Create `/blender-source` (`bpy` scripts + `README.md`), bake AO/vertex colors, export **HIGH + LOW LOD** GLBs (ONE reusable Vault Bay, ONE reusable Seal, Core, monoliths, arches, gantries, bridge span, spire, platforms, animated robotic arm, patrol drone, assembly rig, neural nodes/filaments, skyline) to `/public/models` + `/public/textures`, and render **1 cinematic fallback still per chapter in both landscape + portrait crops**.
3. **Phase 3A — World Integration & Asset Lazy-Loading**: Swap greybox placeholders for real Blender assets, add `fogExp2`, additive cone light shafts, instanced Foundry/Garden/Bridge/Beacons, animated robotics & sentinel drone, and chapter-ahead lazy loading + resource disposal.
4. **Phase 3B — Quality Tiers, Toggle & Fallback**: Wire runtime `HIGH / MEDIUM / LOW / FALLBACK` tier selection (`detect-gpu` + device heuristics + `PerformanceMonitor`), remembered `Auto / High / Low / Off` Quality toggle, tiered post-processing bloom/vignette/grain, and Blender still Fallback mode.
5. **Phase 4 — Sections, Relics, Mystery Layer & Motion**: Wire `src/data/lore.ts`, Archive relic frames (`hero-portrait.webp` + `hero-workstation.webp`) with subtle shader polish, 4 hidden architectural glyphs, Core heart secret, optional muted-by-default sound toggle, `dvh`/`svh` + safe-area insets, text scrims, 44px touch targets, and `prefers-reduced-motion`.
6. **Phase 5 — Performance, Device Matrix & Regression QA**: Verify payloads (`<3 MB` desktop / `<1.5 MB` mobile gzipped), draw calls (`<150` / `<60`), tab-hidden/offscreen pause, WebGL context-loss recovery, EmailJS & all links, `oxlint`, and `tsc -b && vite build`.
