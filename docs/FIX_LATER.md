# THE SIGNAL CITADEL — Post-Integration Polish Backlog (`FIX_LATER`)

> Small visual polish items collected during Phase 2B asset production to be addressed **only after Phase 3A world integration**, never blocking kit delivery.

## Phase 2B Step 1 — Hero Assets
- **Core inner cradle clearance & emission balance**: Verify `Core_Heart_Shell` hairline gaps read crisply against live scene exponential fog (`fogExp2`) and check specular balance on `Core_Ring_Mid` clamps under moving scroll camera.
- **Foundry Arm hydraulic piston tracking**: In Phase 3A, wire subtle hinge look-at or clamp joint travel limits per project pose so piston rods stay visually centered in sleeves across all 12 stations.
- **Signal Tower horizon beam tuning**: Calibrate `SignalTowerBeam` height, radial falloff, and slow flicker amplitude once seen from Chapter 1 horizon distance (`160m` away) versus Chapter 6 close-up.

## Phase 2B Step 2 — Batch 1 & Batch 2 Notes
- **Relic Monolith image UV fitting**: In Phase 3A, mount textured `hero-portrait.webp` (`955x1799`) and `hero-workstation.webp` (`2399x1356`) planes flush inside `Frame_Display_Portrait` / `Frame_Display_Landscape` recesses with slight emissive backlight.
- **Architectural seam alignment**: Verify `Asset_HallWall`, `Asset_HallCeiling`, `Asset_HallColumn`, `Asset_ChapterGate`, and `Asset_FoundryGantryTruss` snap cleanly along continuous `6.0m` bays with zero z-fighting at module joints.
- **Annex seal unlock choreography**: Connect `Alcove_LockBar_L`, `Alcove_LockBar_R`, and `Alcove_SealRing` animation curves in Phase 3A to each badge's active scroll trigger.
- **Garden filament spanning**: In Phase 3A, orient & scale instanced `Garden_Filament` segments dynamically between `skillCategories` cluster node world positions.
- **Tending Arm resting pose lighting**: Calibrate secondary fill around `Garden_TendingArm` wrist joint and align skyline silhouette horizon Y-offsets behind `Long Bridge`.
- **Tower fallback still light shaft**: Optionally composite additive beam shader glow or soft cone volume mesh into `tower-{landscape,portrait}.webp` if stronger horizon ray visibility is desired for fallback tier.
- **Checkpoint 1 visual tuning (post-integration)**: Slightly boost `Core_Heart_Glow` emissive strength inside Hero camera angle (`+0.35`) and refine Foundry portrait vault card margin vs overhead truss framing.
- **Checkpoint 2 spline arc-length alignment**: `citadelSpline.ts` uses `getPointAt(u)` (arc-length parameterized), so compact chapters (`garden`, early `annex`) lag slightly behind the chapter threshold gate (`camZ ~ -72` at `garden-frontend` and `camZ ~ -87` at `seal-01`). Switch to per-knot `getPoint()` or knot-t LUT during Phase 3B/4 polish without touching scroll ranges.

## Phase 3B — Removed Standalone Hero GLBs & Tier Draw-Call Polish
- Deleted the 10 standalone GLBs from `public/models/` now duplicated inside chapter bundles (`core-high.glb`, `core-low.glb`, `foundry-arm-high.glb`, `foundry-arm-low.glb`, `prop-map-pin-ring-high.glb`, `prop-map-pin-ring-low.glb`, `signal-tower-high.glb`, `signal-tower-low.glb`, `beacon-pylon-high.glb`, `beacon-pylon-low.glb`).
- **Remaining reference**: `src/ui/AssetShowcaseTest.tsx` (`?preview=assets` standalone Phase 2B debug view) still loads `/models/{core,foundry-arm,prop-map-pin-ring,signal-tower,beacon-pylon}-${lod}.glb`; update it to extract named objects from `bundle-core-arrival-*`, `bundle-foundry-*`, and `bundle-bridge-tower-*` (or remove `?preview=assets`) during cleanup. Note also legacy unused universe components (`src/components/3d/universe/{CelestialStructures,SovereignCoreModel}.tsx`) reference non-existent `/models/{obsidian-monoliths,celestial-ring-world,relay-satellite,sovereign-core}.glb`.
- **MEDIUM tier phone draw calls**: In the `MEDIUM` tier on phones (`390x844` Vault 05), draw calls (`52`) are higher than in `HIGH` (`30`). Apply the same static-geometry merging and instancing (plus matched bundle/vault culling) to the mixed `HIGH`/`LOW` GLB path so `MEDIUM` is never heavier than `HIGH`.
