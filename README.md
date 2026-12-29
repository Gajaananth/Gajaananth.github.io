# Nadarasa Gajaananth — The Signal Citadel (3D Portfolio)

Interactive 3D developer portfolio built with **React 19**, **TypeScript**, **Three.js / React Three Fiber**, **GSAP**, and a custom **Blender 4.2** procedural asset pipeline.

- **Live Portfolio**: [gajaananth.github.io](https://gajaananth.github.io)
- **GitHub**: [github.com/Gajaananth](https://github.com/Gajaananth)
- **Credly Badges**: [Google Cloud Credentials](https://www.credly.com/users/nadarasa-gajaananth/badges/credly)

---

## Architecture & Chapters

As you scroll, a camera spline ([citadelSpline.ts](src/components/3d/citadel/citadelSpline.ts)) guides you through architectural chambers along `-Z`, synced to interactive station cards and accessible `"View all"` modal dialogs:

1. **01 · Arrival (`hero`)** — Counter-rotating brushed-silver Core armillary sphere with a pulsing obsidian-and-blue heart crystal on an elevated dais.
2. **02 · Archive Halls (`about`)** — Enclosed obsidian corridor housing two custom-shader framed relics (`hero-portrait.webp` and `hero-workstation.webp`).
3. **03 · The Foundry (`projects`)** — Gantry-trussed hall with 12 project vault bays paired with bespoke animated machines (`Vault Forge`, `Neural Core`, `Foundry Arm`, `Drone Swarm Relay`, `Signal Conveyor`) and payload props.
4. **04 · Neural Garden (`skills`)** — Clustered 3D neural filament lattice grouped by skill domain (`Frontend`, `Backend`, `Mobile`, `AI & Automation`) with shader signal pulses and a tending arm.
5. **04B · Credential Annex (`badges`)** — 9 credential alcoves with unlocking lock-bars and rotating seal crests linked to Credly.
6. **05 · Achievement Station (`achievements`)** — Three scroll steps for AI Builder Cup, HackerRank Orchestrate, and Gen AI APAC Builder with one certificate card per step, station-ID mapping, `"View all"`, and 3D trophy/core/fan objects.
7. **06 · Long Bridge (`experience`)** — Multi-span chasm bridge flanked by glowing inscription pylons across career milestones.
8. **07 · Signal Tower (`contact`)** — Tiered spire, beacon pylons, additive atmospheric light shaft, contact details, and EmailJS inquiry form.

---

## Adaptive Quality Tiers & Resilience

Tier selection ([src/lib/qualityTier.ts](src/lib/qualityTier.ts)) runs synchronously on first paint with non-blocking `detect-gpu` and Battery/Save-Data probes, then adapts smoothly via `@react-three/drei` `PerformanceMonitor` with hysteresis cooldowns:

| Tier | Target Hardware | GLB LODs | Post-Processing | DPR Cap | Bundle Window |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **`HIGH`** | Capable desktop / laptop | `high` everywhere | Bloom + Vignette + Light Grain | `2.0` | 3 chapters (`±1`) |
| **`MEDIUM`** | Tablets & mid-tier laptops | `high` Core/Tower, `low` chapters | Light Bloom only | `1.5` | 3 chapters (`±1`), reduced instances |
| **`LOW`** | Mobile phones | `low` everywhere | None | `0.75` | 2 chapters (active + next), `30fps` demand loop on mobile |
| **`FALLBACK`** | No WebGL, Save-Data, low battery, repeated context loss, or `Off` toggle | 2D `/fallback/*.webp` stills | CSS scroll/pointer parallax + crossfades | `1.0` | `0` WebGL canvas |

Additional safeguards:
- **HUD Quality Toggle** ([StationHud.tsx](src/ui/StationHud.tsx)): `>= 44px` quality control (`Auto / High / Low / Off`) persisted in `localStorage`.
- **Tab & Visibility Pause**: Automatically switches `<Canvas frameloop="never" />` when hidden or scrolled out of view.
- **Context Loss Recovery**: Restores cleanly on transient `webglcontextlost` / `webglcontextrestored`; transitions permanently to `FALLBACK` after repeated loss.
- **`prefers-reduced-motion`**: Keeps real reduced-motion users still. Ambient motion, arm work cycles, rings, drones, and chapter movement stop while the static scene remains visible.
- **Mobile cache window**: The current active/next bundle window stays mounted on phones so reversing scroll direction does not reload chapter models.
- **Idle-only tier changes**: Adaptive GPU/tier updates are deferred until scrolling has been idle for 900ms.
- **Chapter accents**: Each chapter uses a distinct accent over a dark base so machines and glow objects remain separated from the background.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, CSS Custom Properties + Glassmorphism UI
- **3D & Motion**: `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `detect-gpu`, `gsap`
- **Contact**: `@emailjs/browser`
- **3D Pipeline**: Blender 4.2 (`bpy` scripts in `blender-source/`) + Draco mesh compression (`public/draco/`)
- **Tooling & Hosting**: `oxlint`, Vercel (`vercel.json` immutable cache headers for `/models/`, `/draco/`, `/fallback/`)

---

## Local Development

```bash
npm install
npm run dev
```

Available scripts:

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server (`http://localhost:5173`) |
| `npm run lint` | Run `oxlint` across `src/` |
| `npm run build` | Type-check (`tsc -b`) and create production bundle in `dist/` |
| `npm run preview` | Preview the production build locally |

### Environment Variables

See [.env.example](.env.example) for the optional EmailJS keys:

```env
VITE_EMAILJS_PUBLIC_KEY=
VITE_EMAILJS_SERVICE_ID=
VITE_EMAILJS_TEMPLATE_NOTIFY=
VITE_EMAILJS_TEMPLATE_AUTOREPLY=
```

### Regenerating 3D Assets & Stills

Procedural `bpy` scripts for Blender 4.2, shared obsidian/brushed-silver materials, chapter bundle exporters, and fallback still renderers live in `blender-source/`. See [blender-source/README.md](blender-source/README.md) for regeneration commands.

---

## Project Structure

```text
├── blender-source/          # Procedural Blender 4.2 bpy asset & still scripts
├── docs/                    # Architecture storyboard & FIX_LATER backlog
├── public/
│   ├── assets/              # Project logos & static imagery
│   ├── draco/               # Draco WASM/JS geometry decoder
│   ├── fallback/            # Per-chapter landscape & portrait WebP stills
│   └── models/              # Draco-compressed HIGH & LOW chapter GLB bundles
├── src/
│   ├── components/3d/       # R3F Citadel chapters, spline rig, beams & instancing
│   ├── data/                # Projects, skills, badges, achievements, experience, stations & chapter palettes
│   ├── hooks/               # Active station sync, media queries & reduced motion
│   ├── lib/                 # Startup & runtime quality tier engine
│   ├── sections/            # Hero, About, Projects, Skills, Badges, Achievements, Experience, Contact, Footer
│   ├── ui/                  # GlobalCanvas, FallbackStillsBackdrop, StationHud, Navbar
│   └── utils/               # WebGL capability detection
├── vercel.json              # Immutable cache headers for /models, /draco, /fallback
├── LICENSE                  # MIT License
└── package.json
```

---

## License

Released under the [MIT License](LICENSE).
