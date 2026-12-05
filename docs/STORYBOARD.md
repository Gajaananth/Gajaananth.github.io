# THE SIGNAL CITADEL — Cinematography, Station System & Storyboard

> **Branch**: `story-citadel`  
> **Palette**: Obsidian Black (`#02040a`) · Deep Midnight Blue (`#061026`) · Brushed Metallic Silver (`#cbd8eb`) · Restrained Electric Blue (`#3f9cff`)  
> **Dynamic Data Rule**: Zero hard-coded counts anywhere (`projects.length`, `skillCategories.length`, `badges.length`, `experience.length`, `SOCIALS.length`).  
> **Modular Blender Rule**: Export **ONE** reusable machine per archetype, **ONE** reusable Credential Seal, **ONE** Bridge Span/Pylon, etc., instanced dynamically from `src/data/*.ts` in **HIGH** and **LOW** LODs.  
> **Effects Rule**: Scene exponential fog (`fogExp2`) + additive cone meshes for light shafts (no ray-marching); selective bloom tiered by device.

---

## Phase 2A.5 — Sequential Station System Architecture

Instead of presenting Projects, Badges, Experience, or Relics as all-at-once grids, the Citadel unfolds as **sequential stations** along the camera spline:

1. **Station Pacing (Zero Scroll Hijacking)**:
   - Each station owns roughly **`~100svh` (`1 viewport`) of vertical scroll** (plus brief entry/exit transitions and `~50svh` inter-chapter lore interludes).
   - Native document scroll drives `scrollProgress` (`0..1`). Using a **piecewise Hermite / ease-in-hold-out curve** mapped to each station's DOM scroll band, the camera flies smoothly into a station, **slows and holds gently at its focal composition** while the station overlay animates in, and glides smoothly onward as the user continues scrolling.
   - Normal scrolling, scrollbar dragging, and Navbar anchor flight work unobstructed.
2. **One Station Overlay at a Time + Full Skim Access**:
   - Only the active station's real content is shown in the overlay with a concise enter/exit transition.
   - **Projects**: Shows 1 active project at its vault (`"03 / N"`, derived from `projects.length`), preserving its real title, description, tags, `"View details"` modal, GitHub, and Live Demo links unchanged—plus a **"View all projects"** control opening the full searchable/skimmable grid (and automatically shown in no-WebGL / Fallback mode).
   - **Relics (`About`)**: Two sequential stations (`hero-portrait.webp` first, then `hero-workstation.webp`), large and undistorted beside the real About copy/stats.
   - **Skills**: One station per `skillCategories` entry (`4` sequential stations), waking its matching 3D Neural Garden cluster.
   - **Badges**: One Seal station per `badges` entry (`9` sequential stations), unlocking with an electric-blue pulse on arrival while preserving real badge info and Credly link.
   - **Experience**: One Bridge Inscription station per `experience` entry (`3` sequential stations) along the chasm bridge.
   - **Contact**: Final Signal Tower station; `Contact.tsx` logic, EmailJS integration, validation, and `Footer` social beacons remain 100% untouched.
3. **Greybox Silhouette Upgrade (Phase 2A.5, Pre-Blender)**:
   - Upgrade plain boxes to readable primitive silhouettes: **3-joint articulated robotic arm**, **tri-rotor patrol drone**, **vault forge ring rig**, **neural core prism**, **signal conveyor rail**, **tiered tower with rings**, **chamfered monoliths & arches**, and **bridge truss spans**.

---

## Per-Project Machine Archetypes & Mapping Table (`src/data/projects.ts`)

### Proposed 5 Machine Archetypes
1. **`Vault Forge`** — Dual counter-rotating ledger rings around a vertical data-core column with locking brackets *(Finance, ERP, and multi-role data platforms)*.
2. **`Neural Core`** — Suspended crystalline prism surrounded by concentric synaptic rings and pulsing sensor nodes *(AI & Gemini workflow systems)*.
3. **`Robotic Arm Assembly Rig`** — Articulated 3-joint robotic arm rotating over a plinth to assemble glowing interface/3D panels *(Interactive web, 3D, map, and brand storefronts)*.
4. **`Drone Swarm Relay`** — Tri-drone triangular relay formation hovering over a beacon pad *(Flutter mobile & multi-app field/delivery systems)*.
5. **`Signal Conveyor`** — Elevated automated gantry rail routing illuminated order/stock packet modules across transfer gates *(Retail stock/instalment & e-commerce checkout pipelines)*.

### Project → Archetype Mapping (Derived Strictly from `src/data/projects.ts`)

| # | Project Title | Category (`projects.ts`) | Technologies (`projects.ts`) | Machine Archetype |
| :-: | :--- | :--- | :--- | :--- |
| 01 | **GVC Agro** | `Finance Management Platform` | `React`, `TypeScript`, `Node.js`, `PostgreSQL`, `Supabase` | **Vault Forge** |
| 02 | **Tradiq Zium GrowthOS** | `Google Cloud AI Builder Cup 2026 \| Retail and Commerce` | `React`, `TypeScript`, `Node.js`, `Gemini`, `Firebase` | **Neural Core** |
| 03 | **Grade 1 School Finder** | `Grade 1 Admissions Tool` | `React`, `TypeScript`, `Vercel`, `OpenStreetMap`, `Geocoding` | **Robotic Arm Assembly Rig** |
| 04 | **TZIT Education ERP + LMS** | `Education Management Platform` | `React`, `TypeScript`, `Node.js`, `Education ERP`, `LMS` | **Vault Forge** |
| 05 | **Selva NaDhanam** | `Emergency SOS Prototype` | `Flutter`, `Django`, `Python`, `SOS`, `Resilient UX` | **Drone Swarm Relay** |
| 06 | **Karuppu** | `AI Application` | `React`, `TypeScript`, `AI`, `Workflow UI`, `Vercel` | **Neural Core** |
| 07 | **TRADIQ ZIUM TECHS** | `Company Website and 3D Brand Guide` | `Next.js`, `React`, `Three.js`, `Express`, `Prisma`, `PostgreSQL` | **Robotic Arm Assembly Rig** |
| 08 | **Aurelia Coffee** | `Interactive Coffee Storefront` | `React`, `Three.js`, `Firebase`, `Cloudflare` | **Robotic Arm Assembly Rig** |
| 09 | **Acceseries Retail Operations** | `Retail Operations Platform` | `React`, `TypeScript`, `Hono`, `Cloudflare`, `Supabase` | **Signal Conveyor** |
| 10 | **BuyMe Supermarket** | `Multi App Grocery Delivery Prototype` | `Flutter`, `React`, `TypeScript`, `Grocery` | **Drone Swarm Relay** |
| 11 | **Cake Bloom** | `Online Cake Store` | `React`, `Node.js`, `Express`, `Supabase` | **Signal Conveyor** |
| 12 | **Lanka Mushroom** | `Food and Agriculture Storefront` | `React`, `JavaScript`, `Vite`, `Framer Motion` | **Robotic Arm Assembly Rig** |

---

## World Spatial Layout & Camera Spline

The Citadel runs continuously along `-Z` (`Z: +28` → `-165`) with a distant skyline silhouette (`Z: -175`) and a **faint persistent Signal Tower beam visible on the horizon from Chapter 1 onward** (`Z: -158`):

- **Chapter 0 — The Void** (`Z: +26 → +15`): Intro reveal (2.2s, skippable).
- **Chapter 1 — Arrival (`Hero`)** (`Z: 0`): Colossal Armillary Core.
- **Chapter 2 — The Archive Halls (`About`, 2 Relic Stations)** (`Z: -12 → -26`): Arch corridor & dual monolith relic bays.
- **Chapter 3 — The Foundry (`Projects`, `projects.length` Vault Stations)** (`Z: -34 → -82`): Long gantry with `projects.length` sequential machine bays (`4.0m` spacing).
- **Chapter 4 — The Neural Garden (`Skills`, `skillCategories.length` Stations)** (`Z: -90 → -106`): Living 4-cluster neural lattice tended by an articulated arm and patrol drone.
- **Chapter 4B — Credential Vault Annex (`Badges`, `badges.length` Stations)** (`Z: -112 → -130`): Gallery of sequential unlocking seals.
- **Chapter 5 — The Long Bridge (`Experience`, `experience.length` Stations)** (`Z: -136 → -152`): Truss bridge spanning the chasm toward the Tower.
- **Chapter 6 — The Signal Tower (`Contact` + `Footer`)** (`Z: -158`): Circular tower base, ringed spire firing the void beam, and `SOCIALS.length` perimeter beacons.

---

## Complete Station List & Story Beats

### Chapter 0 — The Void (Intro)
- **Station 0.0 (`void`)**: *"The Void: a faint transmission line cuts through obsidian darkness as the silhouette of the Citadel locks onto our receiver."*

### Chapter 1 — Arrival (`Hero`)
- **Station 1.0 (`hero` — The Core)**: *"Arrival: the dormant Armillary Core senses the stray signal, aligns its three rings, and ignites its blue heart."*
  - *Framing (Landscape / Portrait)*: Landscape `[0.35, 0.75, 11.4] -> [-1.55, 0.35, 0]` (`FOV 45°`); Portrait `[0, 1.15, 13.4] -> [0, 0.15, 0]` (`FOV 56°`), keeping `hero-portrait.webp` small and secondary so the Core dominates.

### Chapter 2 — The Archive Halls (`About`, 2 Stations)
- **Station 2.1 (`relic-portrait` — `hero-portrait.webp`)**: *"Relic 01: overhead vault spots ignite along the obsidian corridor, unsealing the first likeness of the vanished Architect."*
- **Station 2.2 (`relic-workstation` — `hero-workstation.webp`)**: *"Relic 02: deeper inside the inner alcove, the Architect's twin-screen console flickers back to life under a quiet scanline."*
  - *Framing (Landscape / Portrait)*: Landscape glides `Z: -7.5 -> -20.5` (`FOV 45°`); Portrait holds `Y: 1.95` (`FOV 55°`) framing each monolith relic arch in the upper viewport band above the large image frame & About card.

### Chapter 3 — The Foundry (`Projects`, `projects.length` = 12 Sequential Vault Stations)
- **Vault 01 (`gvc-agro` — Vault Forge)**: *"Vault 01: the Vault Forge spins up twin ledger rings, locking customer and loan streams into glowing balance."*
- **Vault 02 (`tradiq-zium-growthos` — Neural Core)**: *"Vault 02: a Neural Core pulses across multilingual nodes, sorting seasonal signals before handing priority packets downstream."*
- **Vault 03 (`school-finder` — Robotic Arm Assembly Rig)**: *"Vault 03: the three-joint robotic arm sweeps a precision arc, projecting a glowing distance ring across mapped coordinates."*
- **Vault 04 (`tzit-education-erp-lms` — Vault Forge)**: *"Vault 04: twin forge columns synchronize academic ledgers as evaluation seals rotate into alignment."*
- **Vault 05 (`selva-nadhanam` — Drone Swarm Relay)**: *"Vault 05: three emergency relay drones break formation and bounce an SOS pulse across fallback paths."*
- **Vault 06 (`karuppu` — Neural Core)**: *"Vault 06: the Neural Core compresses scattered task threads into a single calm orbital workflow."*
- **Vault 07 (`tradiq-zium` — Robotic Arm Assembly Rig)**: *"Vault 07: the robotic arm finishes assembling a holographic brand pylon and sets its three-dimensional guide rotating."*
- **Vault 08 (`aurelia-coffee` — Robotic Arm Assembly Rig)**: *"Vault 08: articulated joints calibrate floating storefront glass panels while blue rim lights trace origin arcs."*
- **Vault 09 (`acceseries` — Signal Conveyor)**: *"Vault 09: the Signal Conveyor routes stock and receipt packets smoothly across synced gantry rails."*
- **Vault 10 (`buyme-supermarket` — Drone Swarm Relay)**: *"Vault 10: customer, store, and rider drones hover in triangle formation, passing delivery telemetry between decks."*
- **Vault 11 (`cakebloom` — Signal Conveyor)**: *"Vault 11: illuminated order modules glide down the automated conveyor toward dispatch bays."*
- **Vault 12 (`lanka-mushroom` — Robotic Arm Assembly Rig)**: *"Vault 12: the assembly arm tilts showcase panels into the light, completing the Foundry's final line."*
  - *Framing (Landscape / Portrait)*: Landscape sweeps lateral left/right beside each alternating gantry bay (`FOV 46°`); Portrait centers over the gantry (`Y: 2.35`, `FOV 58°`) keeping the active machine silhouette in the upper 40% above the single-project card.

### Chapter 4 — The Neural Garden (`Skills`, `skillCategories.length` = 4 Stations)
- **Garden 01 (`frontend`)**: *"Garden 01: the Frontend cluster wakes first, threading crisp silver-blue filaments across interface nodes while a patrol drone watches."*
- **Garden 02 (`backend`)**: *"Garden 02: deeper in the lattice, Backend power trunks illuminate as the tending robotic arm stabilizes core data conduits."*
- **Garden 03 (`mobile`)**: *"Garden 03: detached mobile nodes hover in a tight triangle, relaying offline-resilient pulses to a passing drone."*
- **Garden 04 (`ai`)**: *"Garden 04: the crown of the Neural Garden ignites, firing rapid blue signals through every automated synapse."*
  - *Framing (Landscape / Portrait)*: Orbit moves smoothly around the 4 clusters (`Z: -89 -> -105`); Portrait frames the active glowing cluster & tending arm in the upper 45% above the active skill category panel.

### Chapter 4B — Credential Vault Annex (`Badges`, `badges.length` = 9 Stations)
- **Seal 01 (`cloud-vision`)**: *"Seal 01: the first obsidian seal unlocks with a blue pulse as optical-analysis runes settle into silver relief."*
- **Seal 02 (`iam-roles`)**: *"Seal 02: twin perimeter locks rotate open, verifying identity and access boundaries along the gallery wall."*
- **Seal 03 (`speech-language`)**: *"Seal 03: acoustic wave rings ripple across the monolith face as the language seal unlatches."*
- **Seal 04 (`cloud-compute`)**: *"Seal 04: deep infrastructure plates slide apart, revealing the core compute crest beneath."*
- **Seal 05 (`document-ai`)**: *"Seal 05: a scanning beam sweeps the monolith slot, locking captured data shards into crystalline form."*
- **Seal 06 (`ai-studio`)**: *"Seal 06: prototype emitters flare softly inside the alcove as the AI Studio crest rises."*
- **Seal 07 (`appsheet`)**: *"Seal 07: modular silver brackets snap together around the seventh seal without a sound."*
- **Seal 08 (`bigquery`)**: *"Seal 08: dense vertical light columns align inside the vault, indexing deep analytical streams."*
- **Seal 09 (`apps-script-appsheet`)**: *"Seal 09: the final gallery seal clicks into place, unbolting the threshold onto the chasm bridge."*
  - *Framing (Landscape / Portrait)*: Camera tracks down the gallery center-axis pausing at each alternating seal pylon (`Z: -112 -> -130`); Portrait keeps the unlocking seal pylon clear in the upper band above the single-badge card.

### Chapter 5 — The Long Bridge (`Experience`, `experience.length` = 3 Stations)
- **Span 01 (`freelance` — 2024 to now)**: *"Span 01: the first bridge pylon ignites over the chasm, carving the Architect's present craft into silver."*
- **Span 02 (`amber` — 2023 to 2024)**: *"Span 02: midway over the abyss, the UK solutions chronicle hums as a sentinel drone glides past the bridge truss."*
- **Span 03 (`bit` — 2026)**: *"Span 03: the final bridge inscription lights up at the foot of the Tower, tying academic foundations to live systems."*
  - *Framing (Landscape / Portrait)*: Camera walks along the truss bridge (`Z: -136 -> -150`) with the Signal Tower ahead; Portrait pitches slightly down (`Y: 2.05`, `FOV 57°`) showing bridge trusses + approaching beam above the active timeline card.

### Chapter 6 — The Signal Tower (`Contact` + `Footer`)
- **Station 6.0 (`contact` — The Signal Tower)**: *"Tower Base: the spire locks its rings and sends a steady beam into the void—opening the transmit console for your reply."*
  - *Framing (Landscape / Portrait)*: Landscape arrives on the circular base platform (`[-1.6, 2.3, -148] -> [-0.4, 5.2, -162]`); Portrait frames the ringed spire and void beam in the upper ~35% above the EmailJS Transmit Console and `SOCIALS.length` beacon links.
