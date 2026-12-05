# THE SIGNAL CITADEL — Cinematography, Station System & Storyboard

> **Branch**: `story-citadel`  
> **Palette**: Obsidian Black (`#02040a`) · Deep Midnight Blue (`#061026`) · Brushed Metallic Silver (`#cbd8eb`) · Restrained Electric Blue (`#3f9cff`)  
> **Dynamic Data Rule**: Zero hard-coded counts anywhere (`projects.length`, `skillCategories.length`, `badges.length`, `experience.length`, `SOCIALS.length`).  
> **On-Screen Text Rule**: Only the short approved captions in `src/data/lore.ts` (max ~6 words) + real portfolio content appear on screen. The Story Beats below are **director's notes only** describing purely visual 3D action.  
> **Effects Rule**: Scene exponential fog (`fogExp2`) + additive cone meshes for light shafts (no ray-marching); selective bloom tiered by device.

---

## Phase 2A.5 — Sequential Station System & Enclosed Architecture

1. **Sequential Station Pacing & Variable Holds (Zero Scroll Hijacking)**:
   - Each chapter scrolls through sequential stations (`1` active station overlay at a time with short enter/exit transitions):
     - **Hero (`1` station)**, **Relics (`2` stations)**, **Projects (`projects.length` stations)**, **Signal Tower (`1` station)**: **`~100svh` hold per station**.
     - **Neural Garden (`skillCategories.length` stations)** & **Long Bridge (`experience.length` stations)**: **`~75svh` hold per station**.
     - **Credential Vault Annex (`badges.length` stations)**: **`~45svh` hold per station**.
   - **Dwell Curve**: Camera eases into each station's viewpoint, slows and holds smoothly through the middle of the station's scroll band, then glides through a chapter transition gate into the next station.
   - **Skim Access & Controls**:
     - Fixed minimal **Chapter Progress Indicator** + always-visible **`Skip to contact`** control (`>=44px`).
     - **`View all projects`**, **`View all badges`**, and **`View all experience`** controls open native `<dialog>` full-list views anytime (and render full lists in no-WebGL/fallback mode).
2. **Enclosed Architectural Spaces & Transition Gates**:
   - Every chapter boundary passes through a distinct **architectural gate/doorway silhouette**.
   - **The Archive Halls**, **The Foundry**, and **The Credential Annex** are enclosed structures (walls, ceilings, support columns), contrasting against the open vaulted **Neural Garden** and suspended **Long Bridge** chasm.

---

## Per-Project Machine Archetypes, Props & Anti-Repetition Rules (`src/data/projects.ts`)

Five reusable machine archetypes derived strictly from `projects.ts` `category` and `technologies`, with **one unique prop/payload per vault** and varied pose/accent tint so **no two adjacent vaults share the same pose, color, and prop**:

| # | Project Title | Category / Tags (`projects.ts`) | Machine Archetype | Unique Prop / Payload | Pose / Accent |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 01 | **GVC Agro** | `Finance Management Platform` · `React`, `TypeScript`, `Node.js`, `PostgreSQL`, `Supabase` | **Vault Forge** | Stacked ledger cylinders | Left bay · Steel blue (`#4ea8ff`) |
| 02 | **Tradiq Zium GrowthOS** | `Google Cloud AI Builder Cup 2026 \| Retail and Commerce` · `Gemini`, `Firebase` | **Neural Core** | Rotating tri-facet retail prism | Right bay · Ice cyan (`#7bc8ff`) |
| 03 | **Grade 1 School Finder** | `Grade 1 Admissions Tool` · `OpenStreetMap`, `Geocoding` | **Robotic Arm Assembly Rig** | Glowing map-pin range ring | Left bay · Silver-blue (`#9fc4ec`) |
| 04 | **TZIT Education ERP + LMS** | `Education Management Platform` · `Node.js`, `Education ERP`, `LMS` | **Vault Forge** | Dual tiered archive plinths | Right bay · Deep cobalt (`#3d88f2`) |
| 05 | **Selva NaDhanam** | `Emergency SOS Prototype` · `Flutter`, `Django`, `Python`, `SOS` | **Drone Swarm Relay** | Pulsing vertical signal mast | Left bay · Ice pulse (`#89d2ff`) |
| 06 | **Karuppu** | `AI Application` · `AI`, `Workflow UI`, `Vercel` | **Neural Core** | Orbiting task-node ring | Right bay · Electric blue (`#469dff`) |
| 07 | **TRADIQ ZIUM TECHS** | `Company Website and 3D Brand Guide` · `Next.js`, `Three.js`, `Prisma` | **Robotic Arm Assembly Rig** | Floating 3D brand pylon | Left bay · Brushed silver (`#cbd8eb`) |
| 08 | **Aurelia Coffee** | `Interactive Coffee Storefront` · `React`, `Three.js`, `Cloudflare` | **Robotic Arm Assembly Rig** | Angled origin glass panels | Right bay · Slate blue (`#66b4ff`) |
| 09 | **Acceseries Retail Operations** | `Retail Operations Platform` · `Hono`, `Cloudflare`, `Supabase` | **Signal Conveyor** | Twin sliding stock shuttles | Left bay · Cyan-silver (`#92cffc`) |
| 10 | **BuyMe Supermarket** | `Multi App Grocery Delivery Prototype` · `Flutter`, `React`, `Grocery` | **Drone Swarm Relay** | Suspended dispatch cube | Right bay · Cobalt glow (`#3c8dff`) |
| 11 | **Cake Bloom** | `Online Cake Store` · `React`, `Node.js`, `Express`, `Supabase` | **Signal Conveyor** | Tiered showcase pedestal | Left bay · Pale ice (`#b4dcff`) |
| 12 | **Lanka Mushroom** | `Food and Agriculture Storefront` · `React`, `Vite`, `Framer Motion` | **Robotic Arm Assembly Rig** | Stepped botanical showcase plates | Right bay · Steel cyan (`#5aaeff`) |

---

## Director's Story Beats (Purely Visual 3D Action — Never Displayed On Screen)

### Chapter 0 — The Void (Intro)
- **Station 0.0 (`void`)**: *"A single electric-blue scanline sweeps across obsidian darkness as the silhouette of the Citadel gates locks into view."*

### Chapter 1 — Arrival (`Hero`)
- **Station 1.0 (`hero`)**: *"The dormant Armillary Core aligns its three interlocking silver rings and ignites its faceted obsidian heart; a distant tower beam pierces the far horizon."*

### Chapter 2 — The Archive Halls (`About`, 2 Relic Stations, `100svh` each)
- **Station 2.1 (`relic-0` — `hero-portrait.webp`)**: *"Passing through the entry gate into an enclosed obsidian hall, ceiling spots illuminate the first monolith frame holding the Architect's portrait."*
- **Station 2.2 (`relic-1` — `hero-workstation.webp`)**: *"Deeper down the enclosed colonnade, a second ring-framed monolith lights up, revealing the Architect's dual-monitor workstation."*

### Chapter 3 — The Foundry (`Projects`, `projects.length` = 12 Vault Stations, `100svh` each)
- **Vault 01 (`gvc-agro`)**: *"Beyond the Foundry gate, twin Vault Forge rings spin around stacked ledger cylinders inside an enclosed steel bay."*
- **Vault 02 (`tradiq-zium-growthos`)**: *"Across the gantry, a Neural Core rotates three glowing prism shards inside concentric containment rings."*
- **Vault 03 (`school-finder`)**: *"A three-joint robotic arm sweeps over a map-pin ring, aligning concentric perimeter arcs."*
- **Vault 04 (`tzit-education-erp-lms`)**: *"Dual Vault Forge columns rotate opposing collar gears above twin stepped archive plinths."*
- **Vault 05 (`selva-nadhanam`)**: *"Three silhouette drones rise in formation around a central beacon mast, pulsing blue relays across the bay."*
- **Vault 06 (`karuppu`)**: *"A compact Neural Core draws orbiting task cubes inward into a steady orbital ring."*
- **Vault 07 (`tradiq-zium`)**: *"The three-joint arm lifts a rotating geometric brand pylon into the spotlight at the center of the bay."*
- **Vault 08 (`aurelia-coffee`)**: *"Articulated arm joints tilt angled glass display panels smoothly beneath overhead gantry lights."*
- **Vault 09 (`acceseries`)**: *"A Signal Conveyor slides illuminated shuttle modules back and forth along twin silver rails."*
- **Vault 10 (`buyme-supermarket`)**: *"Three patrol drones hover in a tilted triangle, circling a suspended cargo cube above the bay pad."*
- **Vault 11 (`cakebloom`)**: *"The automated conveyor advances a tiered showcase pedestal through twin illuminated transfer arches."*
- **Vault 12 (`lanka-mushroom`)**: *"The Foundry's final robotic arm angles three stepped showcase plates toward the ceiling beam before the exit gate."*

### Chapter 4 — The Neural Garden (`Skills`, `skillCategories.length` = 4 Stations, `75svh` each)
- **Garden 01 (`frontend`)**: *"Stepping through the Garden gate, the Frontend lattice cluster brightens along crisp silver-blue filaments while a patrol drone circles overhead."*
- **Garden 02 (`backend`)**: *"An articulated tending arm pivots toward the Backend cluster, stabilizing its central vertical node column."*
- **Garden 03 (`mobile`)**: *"Three detached Mobile cluster nodes bob in formation as the patrol drone dips between their connecting lines."*
- **Garden 04 (`ai`)**: *"The fourth cluster at the crest of the Neural Garden flares bright electric blue, pulsing light across the whole lattice."*

### Chapter 4B — Credential Vault Annex (`Badges`, `badges.length` = 9 Seal Stations, `45svh` each)
- **Seal 01 (`cloud-vision`)**: *"Inside the enclosed Credential Annex, the first obsidian monolith slot slides open with a sharp blue unlock pulse."*
- **Seal 02 (`iam-roles`)**: *"Twin metallic collar bars part on the second monolith, revealing an illuminated silver seal."*
- **Seal 03 (`speech-language`)**: *"The third alcove ring snaps into alignment as its central seal crest lights up."*
- **Seal 04 (`cloud-compute`)**: *"Heavy vertical plates retract inside the fourth bay, exposing a glowing compute core plate."*
- **Seal 05 (`document-ai`)**: *"A thin horizontal beam sweeps across the fifth monolith face as its seal locks bright."*
- **Seal 06 (`ai-studio`)**: *"The sixth alcove emits a steady blue flare from behind its beveled silver frame."*
- **Seal 07 (`appsheet`)**: *"Modular side brackets clamp inward around the seventh monolith crest without a pause."*
- **Seal 08 (`bigquery`)**: *"Tall parallel light bars ignite down the eighth bay, framing its illuminated seal."*
- **Seal 09 (`apps-script-appsheet`)**: *"The ninth and final seal locks into silver alignment as the exit gate onto the chasm bridge opens."*

### Chapter 5 — The Long Bridge (`Experience`, `experience.length` = 3 Stations, `75svh` each)
- **Span 01 (`freelance`)**: *"Stepping onto the open truss bridge over the chasm, the first silver inscription pylon ignites beside the rail."*
- **Span 02 (`amber`)**: *"Midway across the abyss, the second bridge pylon lights up as a sentinel drone glides past the truss."*
- **Span 03 (`bit`)**: *"At the far end of the span, the third pylon illuminates before the towering gate of the Signal Tower."*

### Chapter 6 — The Signal Tower (`Contact` + `Footer`, `100svh`)
- **Station 6.0 (`contact`)**: *"On the circular Tower platform, interlocking spire rings lock steady and fire a luminous vertical beam into the void above the Transmit Console."*
