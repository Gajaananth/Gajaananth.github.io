import math
import os
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from citadel_materials import (
    PREVIEWS_DIR,
    reset_scene,
    create_citadel_materials,
    export_collections_bundle,
    wrap_collection_under_root,
)
from build_core import build_core_lod
from build_foundry_arm import build_foundry_arm_lod, build_prop_map_pin_ring
from build_signal_tower import build_signal_tower_lod, build_beacon_pylon_lod
from build_batch1_arch import (
    build_chapter_gate,
    build_arrival_platform,
    build_relic_monolith,
    build_hall_wall,
    build_hall_ceiling,
    build_hall_column,
    build_foundry_gantry_truss,
    build_vault_bay,
    build_bridge_span,
    build_inscription_pylon,
    build_credential_alcove,
)
from build_batch1_machines import (
    build_vault_forge,
    build_neural_core_machine,
    build_drone_relay,
    build_foundry_drone,
    build_signal_conveyor,
)
from build_batch1_props import (
    build_prop_ledger_cylinders,
    build_prop_retail_prism,
    build_prop_archive_plinths,
    build_prop_signal_mast,
    build_prop_task_node_ring,
    build_prop_brand_pylon,
    build_prop_glass_panels,
    build_prop_stock_shuttles,
    build_prop_dispatch_cube,
    build_prop_showcase_pedestal,
    build_prop_botanical_plates,
)
from render_previews import setup_studio_render, shoot


def build_batch1_lod(lod: str, export_bundles: bool = True):
    reset_scene()
    mats = create_citadel_materials()
    stats = {}

    # Hero Core + Arrival
    c_core = build_core_lod(lod, mats)
    r_core, t_core = wrap_collection_under_root(c_core, "Asset_Core", bake_ao=False)
    stats["Asset_Core"] = t_core

    c_gate, r_gate, stats["Asset_ChapterGate"] = build_chapter_gate(lod, mats)
    c_plat, r_plat, stats["Asset_ArrivalPlatform"] = build_arrival_platform(lod, mats)

    # Archive
    c_wall, r_wall, stats["Asset_HallWall"] = build_hall_wall(lod, mats)
    c_ceil, r_ceil, stats["Asset_HallCeiling"] = build_hall_ceiling(lod, mats)
    c_col, r_col, stats["Asset_HallColumn"] = build_hall_column(lod, mats)
    c_rp, r_rp, stats["Asset_RelicMonolith_Portrait"] = build_relic_monolith("portrait", lod, mats)
    c_rl, r_rl, stats["Asset_RelicMonolith_Landscape"] = build_relic_monolith("landscape", lod, mats)

    # Foundry (Bay + Gantry + Machines + 12 Props)
    c_bay, r_bay, stats["Asset_VaultBay"] = build_vault_bay(lod, mats)
    c_gantry, r_gantry, stats["Asset_FoundryGantryTruss"] = build_foundry_gantry_truss(lod, mats)
    c_arm = build_foundry_arm_lod(lod, mats)
    r_arm, stats["Machine_FoundryArm"] = wrap_collection_under_root(c_arm, "Machine_FoundryArm", bake_ao=False)
    c_vf, r_vf, stats["Machine_VaultForge"] = build_vault_forge(lod, mats)
    c_nc, r_nc, stats["Machine_NeuralCore"] = build_neural_core_machine(lod, mats)
    c_dr, r_dr, stats["Machine_DroneRelay"] = build_drone_relay(lod, mats)
    c_fd, r_fd, stats["Machine_FoundryDrone"] = build_foundry_drone(lod, mats)
    c_sc, r_sc, stats["Machine_SignalConveyor"] = build_signal_conveyor(lod, mats)

    c_pmap = build_prop_map_pin_ring(lod, mats)
    r_pmap, stats["Prop_MapPinRing"] = wrap_collection_under_root(c_pmap, "Prop_MapPinRing", bake_ao=False)
    props = [
        build_prop_ledger_cylinders(lod, mats),
        build_prop_retail_prism(lod, mats),
        build_prop_archive_plinths(lod, mats),
        build_prop_signal_mast(lod, mats),
        build_prop_task_node_ring(lod, mats),
        build_prop_brand_pylon(lod, mats),
        build_prop_glass_panels(lod, mats),
        build_prop_stock_shuttles(lod, mats),
        build_prop_dispatch_cube(lod, mats),
        build_prop_showcase_pedestal(lod, mats),
        build_prop_botanical_plates(lod, mats),
    ]
    prop_cols = [c_pmap]
    prop_roots = [r_pmap]
    for cname, root, tcount in props:
        stats[root.name] = tcount
        prop_cols.append(cname)
        prop_roots.append(root)

    # Annex
    c_alc, r_alc, stats["Asset_CredentialAlcove"] = build_credential_alcove(lod, mats)

    # Bridge + Tower Hero reference
    c_span, r_span, stats["Asset_BridgeSpan"] = build_bridge_span(lod, mats)
    c_pylon, r_pylon, stats["Asset_InscriptionPylon"] = build_inscription_pylon(lod, mats)
    c_tower = build_signal_tower_lod(lod, mats)
    r_tower, stats["Asset_SignalTower"] = wrap_collection_under_root(c_tower, "Asset_SignalTower", bake_ao=False)
    c_bp = build_beacon_pylon_lod(lod, mats)
    r_bp, stats["Asset_BeaconPylon"] = wrap_collection_under_root(c_bp, "Asset_BeaconPylon", bake_ao=False)

    if export_bundles:
        export_collections_bundle([c_core, c_plat, c_gate], f"bundle-core-arrival-{lod}.glb")
        export_collections_bundle([c_wall, c_ceil, c_col, c_rp, c_rl], f"bundle-archive-{lod}.glb")
        export_collections_bundle(
            [c_bay, c_gantry, c_arm, c_vf, c_nc, c_dr, c_fd, c_sc, *prop_cols],
            f"bundle-foundry-{lod}.glb",
        )
        export_collections_bundle([c_alc], f"bundle-annex-{lod}.glb")
        export_collections_bundle([c_span, c_pylon, c_tower, c_bp], f"bundle-bridge-tower-{lod}.glb")

    print(f"=== BATCH 1 TRI SUMMARY ({lod.upper()}) ===")
    for k, v in stats.items():
        print(f"  {k:32s}: {v:6d} tris")

    roots = {
        "core": r_core,
        "gate": r_gate,
        "plat": r_plat,
        "wall": r_wall,
        "ceil": r_ceil,
        "col": r_col,
        "rp": r_rp,
        "rl": r_rl,
        "bay": r_bay,
        "gantry": r_gantry,
        "arm": r_arm,
        "vf": r_vf,
        "nc": r_nc,
        "dr": r_dr,
        "fd": r_fd,
        "sc": r_sc,
        "alc": r_alc,
        "span": r_span,
        "pylon": r_pylon,
        "tower": r_tower,
        "props": prop_roots,
        "bp": r_bp,
    }
    return roots


def render_batch1_contact_sheet():
    roots = build_batch1_lod("high", export_bundles=False)

    # Arrange rows cleanly on a gallery floor in XY plane (+Z up) facing -Y camera
    # Row 3 (Back, Y = +14): Architecture modules + Gate + Tower
    roots["tower"].location = (18.0, 18.0, 0.0)
    roots["tower"].scale = (0.48, 0.48, 0.48)
    roots["gate"].location = (-14.0, 15.0, 0.0)
    roots["gantry"].location = (-2.0, 15.0, 0.0)
    roots["ceil"].location = (9.5, 15.0, 0.0)
    roots["wall"].location = (-22.0, 14.0, 0.0)
    roots["wall"].rotation_euler = (0, 0, -math.pi * 0.35)
    roots["col"].location = (-19.5, 11.0, 0.0)

    # Row 2 (Mid, Y = +5.5): Hero Core + Relic Monoliths + Bridge + Bay + Alcove
    roots["core"].location = (-16.0, 5.5, 3.0)
    roots["plat"].location = (-16.0, 5.5, 0.4)
    roots["plat"].scale = (0.65, 0.65, 0.65)
    roots["rp"].location = (-9.5, 6.0, 0.0)
    roots["rl"].location = (-4.5, 6.0, 0.0)
    roots["bay"].location = (2.0, 6.0, 0.5)
    roots["alc"].location = (7.2, 6.0, 0.0)
    roots["span"].location = (13.0, 6.0, 1.0)
    roots["pylon"].location = (16.5, 4.5, 0.0)
    roots["bp"].location = (18.5, 4.5, 0.0)

    # Row 1 (Front-Mid, Y = -2.5): All 5 Foundry Machines side-by-side
    roots["arm"].location = (-12.5, -2.5, 0.0)
    roots["vf"].location = (-6.5, -2.5, 0.0)
    roots["nc"].location = (-1.0, -2.5, 0.0)
    roots["dr"].location = (4.5, -2.5, 0.0)
    roots["fd"].location = (4.5, -2.5, 1.45)
    roots["sc"].location = (10.5, -2.5, 0.0)

    # Front Row (Y = -7.5, X = -11.5 .. +11.5): All 12 Payload Props lined up cleanly inside frame
    for idx, pr in enumerate(roots["props"]):
        px = -11.5 + idx * 2.08
        pr.location = (px, -7.5, 0.0)
        pr.scale = (1.38, 1.38, 1.38)

    cam = setup_studio_render(bpy.context.scene)
    bpy.context.scene.render.resolution_x = 1920
    bpy.context.scene.render.resolution_y = 1080
    cam.data.lens = 32

    # Add broad gallery lighting so every row reads sharply
    for name, loc, e, col_rgb in [
        ("Sheet_Key", (4.0, -24.0, 18.0), 8500, (0.90, 0.95, 1.0)),
        ("Sheet_Rim", (-16.0, 22.0, 16.0), 7000, (0.25, 0.68, 1.0)),
        ("Sheet_FrontFill", (0.0, -22.0, 6.0), 2800, (0.75, 0.88, 1.0)),
    ]:
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = e
        ld.color = col_rgb
        ld.size = 12.0
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = loc
        direction = Vector((0, 3.0, 1.8)) - lo.location
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(lo)

    shoot(cam, bpy.context.scene, (0.0, -27.5, 11.5), (-0.5, 3.5, 1.6), "batch1-contact-sheet.png")


if __name__ == "__main__":
    build_batch1_lod("high", export_bundles=True)
    build_batch1_lod("low", export_bundles=True)
    render_batch1_contact_sheet()
