import math
import os
import sys
import bpy
from mathutils import Euler, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from citadel_materials import (
    FALLBACK_DIR,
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
)
from build_batch2_life import (
    build_garden_node,
    build_garden_filament,
    build_garden_junction,
    build_garden_patrol_drone,
    build_tending_arm,
    build_chasm_flank,
    build_skyline_silhouettes,
)
from render_previews import setup_studio_render, shoot


def build_batch2_bundles(lod: str, export_bundles: bool = True):
    reset_scene()
    mats = create_citadel_materials()
    stats = {}

    # Garden bundle
    c_node, r_node, stats["Garden_Node"] = build_garden_node(lod, mats)
    c_fil, r_fil, stats["Garden_Filament"] = build_garden_filament(lod, mats)
    c_junc, r_junc, stats["Garden_Junction"] = build_garden_junction(lod, mats)
    c_pdrone, r_pdrone, stats["Garden_PatrolDrone"] = build_garden_patrol_drone(lod, mats)
    c_tarm, r_tarm, stats["Garden_TendingArm"] = build_tending_arm(lod, mats)

    # Bridge + Chasm + Skyline + Tower finalized bundle
    c_span, r_span, stats["Asset_BridgeSpan"] = build_bridge_span(lod, mats)
    c_pylon, r_pylon, stats["Asset_InscriptionPylon"] = build_inscription_pylon(lod, mats)
    c_chasm, r_chasm, stats["Bridge_ChasmFlank"] = build_chasm_flank(lod, mats)
    skylines = build_skyline_silhouettes(lod, mats)
    sky_cols = []
    sky_roots = []
    for cname, root, tcount in skylines:
        stats[root.name] = tcount
        sky_cols.append(cname)
        sky_roots.append(root)
    c_tower = build_signal_tower_lod(lod, mats)
    r_tower, stats["Asset_SignalTower"] = wrap_collection_under_root(c_tower, "Asset_SignalTower", bake_ao=False)
    c_bp = build_beacon_pylon_lod(lod, mats)
    r_bp, stats["Asset_BeaconPylon"] = wrap_collection_under_root(c_bp, "Asset_BeaconPylon", bake_ao=False)

    if export_bundles:
        export_collections_bundle([c_node, c_fil, c_junc, c_pdrone, c_tarm], f"bundle-garden-{lod}.glb")
        export_collections_bundle(
            [c_span, c_pylon, c_chasm, *sky_cols, c_tower, c_bp],
            f"bundle-bridge-tower-{lod}.glb",
        )

    print(f"=== BATCH 2 TRI SUMMARY ({lod.upper()}) ===")
    for k, v in stats.items():
        print(f"  {k:28s}: {v:6d} tris")

    return {
        "node": r_node,
        "fil": r_fil,
        "junc": r_junc,
        "pdrone": r_pdrone,
        "tarm": r_tarm,
        "span": r_span,
        "pylon": r_pylon,
        "chasm": r_chasm,
        "skylines": sky_roots,
        "tower": r_tower,
        "bp": r_bp,
    }


def render_batch2_contact_sheet():
    roots = build_batch2_bundles("high", export_bundles=False)

    # Back skyline & tower silhouette row
    roots["skylines"][0].location = (-10.0, 14.0, -2.0)
    roots["skylines"][1].location = (-4.0, 16.0, -3.0)
    roots["skylines"][2].location = (2.5, 14.0, -2.0)
    roots["tower"].location = (11.0, 14.0, -1.0)
    roots["tower"].scale = (0.52, 0.52, 0.52)
    roots["chasm"].location = (5.5, 8.0, 2.5)
    roots["chasm"].scale = (0.75, 0.75, 0.75)

    # Mid bridge & tending arm row
    roots["span"].location = (6.5, 1.5, 0.8)
    roots["pylon"].location = (9.5, -0.5, 0.0)
    roots["bp"].location = (11.5, -0.5, 0.0)
    roots["tarm"].location = (-1.5, 1.5, 0.0)

    # Front garden cluster + drone life pieces
    roots["node"].location = (-9.0, -3.5, 1.0)
    roots["junc"].location = (-6.2, -3.5, 1.0)
    roots["fil"].location = (-7.6, -3.5, 1.0)
    roots["fil"].rotation_euler = (0, 0, math.pi / 2)
    roots["fil"].scale = (1.0, 2.2, 1.0)
    roots["pdrone"].location = (-4.0, -2.8, 2.1)
    roots["pdrone"].scale = (1.6, 1.6, 1.6)

    cam = setup_studio_render(bpy.context.scene)
    bpy.context.scene.render.resolution_x = 1920
    bpy.context.scene.render.resolution_y = 1080
    cam.data.lens = 32

    for name, loc, e, col_rgb in [
        ("B2_Key", (4.0, -22.0, 16.0), 8000, (0.90, 0.95, 1.0)),
        ("B2_Rim", (-14.0, 18.0, 14.0), 6500, (0.24, 0.68, 1.0)),
        ("B2_Fill", (0.0, -18.0, 4.5), 2400, (0.75, 0.88, 1.0)),
    ]:
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = e
        ld.color = col_rgb
        ld.size = 11.0
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = loc
        direction = Vector((0, 3.0, 2.0)) - lo.location
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(lo)

    shoot(cam, bpy.context.scene, (0.0, -21.0, 8.0), (0.5, 2.5, 2.2), "batch2-contact-sheet.png")


def dup_root(root, loc, rot_z=0.0, scale=1.0):
    parent_empty = bpy.data.objects.new(f"{root.name}_Inst", None)
    parent_empty.location = loc
    parent_empty.rotation_euler = (0, 0, rot_z)
    parent_empty.scale = (scale, scale, scale)
    bpy.context.scene.collection.objects.link(parent_empty)

    def copy_tree(src, dst_parent):
        for ch in src.children:
            nc = ch.copy()
            if ch.data:
                nc.data = ch.data
            bpy.context.scene.collection.objects.link(nc)
            nc.parent = dst_parent
            copy_tree(ch, nc)

    copy_tree(root, parent_empty)
    return parent_empty


def shoot_chapter_pair(cam, scene, prefix: str, cam_l, tgt_l, cam_p, tgt_p, lens_l=32, lens_p=28):
    os.makedirs(FALLBACK_DIR, exist_ok=True)
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 88

    # Landscape 16:9 (1280x720)
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    cam.data.lens = lens_l
    cam.location = Vector(cam_l)
    cam.rotation_euler = (Vector(tgt_l) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(FALLBACK_DIR, f"{prefix}-landscape.webp")
    bpy.ops.render.render(write_still=True)

    # Portrait 9:16 (720x1280)
    scene.render.resolution_x = 720
    scene.render.resolution_y = 1280
    cam.data.lens = lens_p
    cam.location = Vector(cam_p)
    cam.rotation_euler = (Vector(tgt_p) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(FALLBACK_DIR, f"{prefix}-portrait.webp")
    bpy.ops.render.render(write_still=True)


def setup_fallback_lighting(scene):
    world = bpy.data.worlds.new("CitadelStillWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes["Background"]
    bg.inputs["Color"].default_value = (0.004, 0.008, 0.020, 1.0)
    bg.inputs["Strength"].default_value = 1.1
    # World volume fog for atmospheric Citadel stills
    out = nt.nodes["World Output"]
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Color"].default_value = (0.04, 0.12, 0.28, 1.0)
    vol.inputs["Density"].default_value = 0.0045
    nt.links.new(vol.outputs["Volume"], out.inputs["Volume"])

    scene.render.engine = (
        "BLENDER_EEVEE_NEXT"
        if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
        else "BLENDER_EEVEE"
    )
    cam_data = bpy.data.cameras.new("StillCam")
    cam = bpy.data.objects.new("StillCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam


def add_still_light(scene, name, loc, tgt, energy, color, size=6.0):
    ld = bpy.data.lights.new(name=name, type="AREA")
    ld.energy = energy
    ld.color = color
    ld.size = size
    lo = bpy.data.objects.new(name=name, object_data=ld)
    lo.location = loc
    lo.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(lo)


def render_all_chapter_stills():
    # Build complete reusable stage sets cleanly per chapter to get bespoke lighting & composition
    # 1. VOID (Chapter 0) & ARRIVAL (Chapter 1)
    reset_scene()
    mats = create_citadel_materials()
    cam = setup_fallback_lighting(bpy.context.scene)
    c_core = build_core_lod("high", mats)
    r_core, _ = wrap_collection_under_root(c_core, "S_Core", bake_ao=False)
    _, r_gate, _ = build_chapter_gate("high", mats)
    _, r_plat, _ = build_arrival_platform("high", mats)
    c_twr = build_signal_tower_lod("high", mats)
    r_twr, _ = wrap_collection_under_root(c_twr, "S_Tower", bake_ao=False)

    r_plat.location = (0, 0, -0.3)
    r_core.location = (0, 0, 2.55)
    r_gate.location = (0, 8.5, -0.2)
    r_twr.location = (4.5, 42.0, -2.0)
    r_twr.scale = (0.75, 0.75, 0.75)

    add_still_light(bpy.context.scene, "Key", (6.0, -8.0, 9.0), (0, 2, 2), 3800, (0.88, 0.94, 1.0), 6.0)
    add_still_light(bpy.context.scene, "Rim", (-7.0, 8.0, 8.0), (0, 0, 2), 3200, (0.20, 0.64, 1.0), 6.0)

    # Arrival still: Core + platform + gate behind
    shoot_chapter_pair(cam, bpy.context.scene, "arrival", (1.6, -7.2, 2.8), (0.0, 0.5, 2.3), (0.5, -9.8, 2.6), (0.0, 0.5, 2.1), 32, 28)

    # Void still: Move Core back slightly & frame threshold Gate silhouette across mist
    r_core.location = (0, 4.5, 2.4)
    shoot_chapter_pair(cam, bpy.context.scene, "void", (0.0, -4.5, 2.5), (0.0, 8.5, 2.6), (0.0, -6.5, 2.4), (0.0, 8.5, 2.5), 35, 30)

    # 2. ARCHIVE (Chapter 2)
    reset_scene()
    mats = create_citadel_materials()
    cam = setup_fallback_lighting(bpy.context.scene)
    _, r_wall, _ = build_hall_wall("high", mats)
    _, r_ceil, _ = build_hall_ceiling("high", mats)
    _, r_col, _ = build_hall_column("high", mats)
    _, r_rp, _ = build_relic_monolith("portrait", "high", mats)
    _, r_rl, _ = build_relic_monolith("landscape", "high", mats)
    r_wall.location = (-4.5, 6.0, 0)
    dup_root(r_wall, (4.5, 6.0, 0), math.pi)
    dup_root(r_wall, (-4.5, 12.0, 0), 0)
    dup_root(r_wall, (4.5, 12.0, 0), math.pi)
    r_ceil.location = (0, 6.0, 0)
    dup_root(r_ceil, (0, 12.0, 0), 0)
    r_col.location = (-3.6, 5.0, 0)
    dup_root(r_col, (3.6, 5.0, 0), 0)
    r_rp.location = (-1.9, 6.2, 0.1)
    r_rp.rotation_euler = (0, 0, -0.28)
    r_rl.location = (2.1, 10.2, 0.1)
    r_rl.rotation_euler = (0, 0, 0.25)
    add_still_light(bpy.context.scene, "SpotL", (-1.6, 4.0, 5.2), (-1.9, 6.2, 1.8), 2600, (0.85, 0.93, 1.0), 3.0)
    add_still_light(bpy.context.scene, "SpotR", (1.6, 8.0, 5.2), (2.1, 10.2, 1.8), 2400, (0.28, 0.72, 1.0), 3.5)
    shoot_chapter_pair(cam, bpy.context.scene, "archive", (0.2, -1.6, 2.2), (-0.4, 7.5, 1.8), (0.0, -3.2, 2.2), (-0.6, 7.5, 1.8), 30, 26)

    # 3. FOUNDRY (Chapter 3)
    reset_scene()
    mats = create_citadel_materials()
    cam = setup_fallback_lighting(bpy.context.scene)
    _, r_bay, _ = build_vault_bay("high", mats)
    _, r_gan, _ = build_foundry_gantry_truss("high", mats)
    c_arm = build_foundry_arm_lod("high", mats)
    r_arm, _ = wrap_collection_under_root(c_arm, "S_Arm", bake_ao=False)
    _, r_vf, _ = build_vault_forge("high", mats)
    _, r_nc, _ = build_neural_core_machine("high", mats)
    c_pin = build_prop_map_pin_ring("high", mats)
    r_pin, _ = wrap_collection_under_root(c_pin, "S_Pin", bake_ao=False)
    _, r_led, _ = build_prop_ledger_cylinders("high", mats)

    r_gan.location = (0, 5.5, 0)
    dup_root(r_gan, (0, 11.5, 0), 0)
    r_bay.location = (-2.6, 5.5, 0.4)
    r_bay.rotation_euler = (0, 0, -0.35)
    r_arm.location = (-2.6, 5.5, 0.25)
    r_pin.location = (-2.3, 4.6, 0.25)
    dup_root(r_bay, (2.8, 9.5, 0.4), 0.35)
    r_vf.location = (2.8, 9.5, 0.25)
    r_led.location = (2.8, 9.5, 1.97)
    r_nc.location = (-2.6, 13.5, 0.25)
    add_still_light(bpy.context.scene, "F_Key", (2.0, 0.0, 5.0), (0, 7.5, 1.5), 4200, (0.90, 0.95, 1.0), 5.0)
    add_still_light(bpy.context.scene, "F_Rim", (-5.0, 12.0, 4.5), (0, 6.5, 1.5), 3400, (0.20, 0.65, 1.0), 5.0)
    shoot_chapter_pair(cam, bpy.context.scene, "foundry", (1.2, -1.8, 2.2), (-0.4, 7.2, 1.5), (0.6, -3.5, 2.2), (-0.6, 6.8, 1.5), 32, 26)

    # 4. GARDEN (Chapter 4)
    reset_scene()
    mats = create_citadel_materials()
    cam = setup_fallback_lighting(bpy.context.scene)
    _, r_node, _ = build_garden_node("high", mats)
    _, r_fil, _ = build_garden_filament("high", mats)
    _, r_junc, _ = build_garden_junction("high", mats)
    _, r_pd, _ = build_garden_patrol_drone("high", mats)
    _, r_ta, _ = build_tending_arm("high", mats)
    r_ta.location = (0, 6.5, -0.2)
    r_node.location = (-2.6, 5.8, 1.5)
    dup_root(r_node, (2.6, 6.2, 1.8), 0, 1.1)
    dup_root(r_node, (0.2, 9.2, 2.3), 0, 1.25)
    r_junc.location = (0.0, 6.0, 1.6)
    r_fil.location = (-1.3, 5.9, 1.55)
    r_fil.rotation_euler = (0, 0, math.pi / 2)
    r_fil.scale = (1.0, 2.6, 1.0)
    dup_root(r_fil, (1.3, 6.1, 1.7), math.pi / 2, 2.5)
    r_pd.location = (1.8, 4.8, 3.1)
    r_pd.rotation_euler = (0.12, -0.18, 0.35)
    add_still_light(bpy.context.scene, "G_Key", (4.5, -1.0, 6.0), (0, 6.5, 1.5), 3600, (0.85, 0.94, 1.0), 5.0)
    add_still_light(bpy.context.scene, "G_Rim", (-5.0, 11.0, 5.0), (0, 6.5, 1.5), 3200, (0.22, 0.68, 1.0), 5.0)
    shoot_chapter_pair(cam, bpy.context.scene, "garden", (0.2, -1.8, 2.4), (0.0, 6.8, 1.4), (0.0, -3.8, 2.5), (0.0, 6.5, 1.4), 32, 26)

    # 5. ANNEX (Chapter 4B)
    reset_scene()
    mats = create_citadel_materials()
    cam = setup_fallback_lighting(bpy.context.scene)
    _, r_wall, _ = build_hall_wall("high", mats)
    _, r_ceil, _ = build_hall_ceiling("high", mats)
    _, r_alc, _ = build_credential_alcove("high", mats)
    r_wall.location = (-4.0, 6.0, 0)
    dup_root(r_wall, (4.0, 6.0, 0), math.pi)
    r_ceil.location = (0, 6.0, 0)
    r_alc.location = (-2.1, 5.0, 0)
    r_alc.rotation_euler = (0, 0, -0.25)
    dup_root(r_alc, (2.1, 7.2, 0), 0.25)
    dup_root(r_alc, (-2.1, 9.6, 0), -0.25)
    add_still_light(bpy.context.scene, "A_Key", (2.0, -1.0, 4.5), (0, 6.5, 1.5), 3400, (0.85, 0.94, 1.0), 4.5)
    add_still_light(bpy.context.scene, "A_Rim", (-2.0, 10.5, 4.0), (0, 6.0, 1.5), 2600, (0.22, 0.68, 1.0), 4.5)
    shoot_chapter_pair(cam, bpy.context.scene, "annex", (0.2, -1.2, 2.0), (0.0, 7.2, 1.5), (0.0, -2.5, 2.0), (0.0, 7.2, 1.4), 30, 26)

    # 6. BRIDGE (Chapter 5) & TOWER (Chapter 6)
    reset_scene()
    mats = create_citadel_materials()
    cam = setup_fallback_lighting(bpy.context.scene)
    _, r_span, _ = build_bridge_span("high", mats)
    _, r_pylon, _ = build_inscription_pylon("high", mats)
    _, r_chasm, _ = build_chasm_flank("high", mats)
    skies = build_skyline_silhouettes("high", mats)
    c_twr = build_signal_tower_lod("high", mats)
    r_twr, _ = wrap_collection_under_root(c_twr, "F_Tower", bake_ao=False)
    c_bp = build_beacon_pylon_lod("high", mats)
    r_bp, _ = wrap_collection_under_root(c_bp, "F_BP", bake_ao=False)

    r_span.location = (0, 6.0, 0.5)
    dup_root(r_span, (0, 12.0, 0.5), 0)
    r_pylon.location = (-2.1, 5.2, 0.1)
    dup_root(r_pylon, (2.1, 10.2, 0.1), 0)
    r_chasm.location = (-6.5, 10.0, 0)
    dup_root(r_chasm, (6.8, 14.0, 0.5), 1.4)
    skies[0][1].location = (-12.0, 32.0, -6.0)
    skies[1][1].location = (11.0, 36.0, -8.0)
    skies[2][1].location = (-6.0, 42.0, -5.0)
    r_twr.location = (0, 22.0, 0.0)
    r_twr.scale = (0.70, 0.70, 0.70)
    for k in range(4):
        a = (k / 4) * math.pi * 2 + 0.6
        dup_root(r_bp, (math.cos(a) * 4.2, 22.0 + math.sin(a) * 4.2, 0.0), -a)

    add_still_light(bpy.context.scene, "BT_Key", (8.0, -4.0, 12.0), (0, 14.0, 4.0), 6500, (0.88, 0.95, 1.0), 7.0)
    add_still_light(bpy.context.scene, "BT_Rim", (-9.0, 26.0, 10.0), (0, 14.0, 4.0), 5000, (0.20, 0.66, 1.0), 7.0)

    shoot_chapter_pair(cam, bpy.context.scene, "bridge", (0.6, -2.5, 2.2), (0.0, 16.0, 2.6), (0.4, -3.5, 2.2), (0.0, 16.0, 3.0), 30, 26)
    shoot_chapter_pair(cam, bpy.context.scene, "tower", (0.0, 8.5, 3.2), (0.0, 22.0, 6.8), (0.0, 6.2, 3.4), (0.0, 22.0, 7.6), 28, 24)


if __name__ == "__main__":
    build_batch2_bundles("high", export_bundles=True)
    build_batch2_bundles("low", export_bundles=True)
    render_batch2_contact_sheet()
    render_all_chapter_stills()
