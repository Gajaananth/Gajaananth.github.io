# Signal Citadel — Blender 4.2 Asset Pipeline (`Phase 2B`)

Procedural `bpy` scripts generating the modular 3D kit for **The Signal Citadel**, exporting Draco-compressed **HIGH** and **LOW** LOD `.glb` assets to `/public/models` and multi-angle preview renders to `/docs/previews`.

## Requirements
- **Blender 4.2 LTS** (`E:\tools\blender\blender-4.2.0-windows-x64\blender.exe`)
- Built-in Blender glTF 2.0 exporter with Draco mesh compression (`extern_draco.dll`)

## Files
- `citadel_materials.py` — Shared Obsidian, Brushed Silver, and Electric Blue Emission materials, smooth-by-angle sharp edges, ray-traced vertex Ambient Occlusion baker, and Draco GLB exporter.
- `build_core.py` — Generates **The Core** (`core-high.glb`, `core-low.glb`).
- `build_foundry_arm.py` — Generates the 3-joint **Foundry Arm Machine** (`foundry-arm-high.glb`, `foundry-arm-low.glb`) and swappable **Map-Pin Ring** payload (`prop-map-pin-ring-high.glb`, `prop-map-pin-ring-low.glb`).
- `build_signal_tower.py` — Generates **The Signal Tower** (`signal-tower-high.glb`, `signal-tower-low.glb`) and instanced-ready **Beacon Pylon** (`beacon-pylon-high.glb`, `beacon-pylon-low.glb`).
- `render_previews.py` — Renders front, 45°, and close-up EEVEE previews into `/docs/previews`.

## Regenerate All Phase 2B Step 1 Assets

From `D:\portfolio\gajaananth-live`:

```powershell
$BLENDER = "E:\tools\blender\blender-4.2.0-windows-x64\blender.exe"
& $BLENDER --background --python blender-source/build_core.py
& $BLENDER --background --python blender-source/build_foundry_arm.py
& $BLENDER --background --python blender-source/build_signal_tower.py
& $BLENDER --background --python blender-source/render_previews.py
```
