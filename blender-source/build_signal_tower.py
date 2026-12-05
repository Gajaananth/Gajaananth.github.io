import math
import os
import sys
import bpy
import bmesh
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from citadel_materials import (
    reset_scene,
    ensure_collection,
    create_citadel_materials,
    add_bevel,
    make_mesh_object,
    bake_vertex_ao,
    export_draco_glb,
)


def build_tower_ring(name: str, radius: float, width: float, thickness: float, z_pos: float, segs: int, bevel_seg: int, mat, col):
    bm = bmesh.new()
    r_in = radius - width * 0.5
    r_out = radius + width * 0.5
    hz = thickness * 0.5

    verts = []
    for i in range(segs):
        a = (i / segs) * math.pi * 2
        ca, sa = math.cos(a), math.sin(a)
        verts.append((
            bm.verts.new((r_in * ca, r_in * sa, -hz)),
            bm.verts.new((r_out * ca, r_out * sa, -hz)),
            bm.verts.new((r_out * ca, r_out * sa, hz)),
            bm.verts.new((r_in * ca, r_in * sa, hz)),
        ))
    for i in range(segs):
        a = verts[i]
        b = verts[(i + 1) % segs]
        bm.faces.new((a[0], a[1], b[1], b[0]))
        bm.faces.new((a[1], a[2], b[2], b[1]))
        bm.faces.new((a[2], a[3], b[3], b[2]))
        bm.faces.new((a[3], a[0], b[0], b[3]))

    # 4 cardinal stabilizer brackets
    for k in range(4):
        ang = (k / 4) * math.pi * 2
        m = (
            Matrix.Rotation(ang, 4, "Z")
            @ Matrix.Translation((r_out + width * 0.35, 0, 0))
            @ Matrix.Diagonal((width * 0.85, width * 0.55, thickness * 1.6, 1.0))
        )
        bmesh.ops.create_cube(bm, size=1.0, matrix=m)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = make_mesh_object(name, bm, mat, col, smooth=True)
    obj.location = (0, 0, z_pos)
    if bevel_seg > 0:
        add_bevel(obj, width=min(width, thickness) * 0.14, segments=bevel_seg)
    return obj


def build_signal_tower_lod(lod: str, mats: dict):
    is_high = lod == "high"
    col_name = f"SignalTower_{lod}"
    col = ensure_collection(col_name)

    bevel_seg = 2 if is_high else 1
    plat_seg = 48 if is_high else 24
    ring_seg = 56 if is_high else 28

    # 1. Circular Stepped Platform Base
    bm_plat = bmesh.new()
    bmesh.ops.create_cone(bm_plat, cap_ends=True, cap_tris=False, segments=plat_seg, radius1=6.8, radius2=6.4, depth=0.45)
    bmesh.ops.create_cone(
        bm_plat,
        cap_ends=True,
        cap_tris=False,
        segments=plat_seg,
        radius1=4.2,
        radius2=3.8,
        depth=0.35,
        matrix=Matrix.Translation((0, 0, 0.36)),
    )
    bmesh.ops.recalc_face_normals(bm_plat, faces=bm_plat.faces)
    platform = make_mesh_object("Tower_Platform", bm_plat, mats["obsidian"], col, smooth=True)
    platform.location = (0, 0, -0.22)
    add_bevel(platform, width=0.03, segments=bevel_seg)

    # Subtle electric blue deck seam ring
    bm_deck_seam = bmesh.new()
    bmesh.ops.create_cone(bm_deck_seam, cap_ends=False, cap_tris=False, segments=plat_seg, radius1=4.24, radius2=4.24, depth=0.04)
    deck_seam = make_mesh_object("Tower_Deck_Seam", bm_deck_seam, mats["blue_glow"], col, smooth=True)
    deck_seam.location = (0, 0, 0.16)

    # 2. Stacked Narrowing Obsidian Spire Tiers + 4 Buttress Fins
    bm_spire = bmesh.new()
    tiers = [
        (0.3, 4.2, 2.05, 1.55),
        (4.2, 8.6, 1.45, 1.02),
        (8.6, 12.6, 0.94, 0.56),
        (12.6, 14.8, 0.48, 0.24),
    ]
    for z0, z1, r0, r1 in tiers:
        h = z1 - z0
        bmesh.ops.create_cone(
            bm_spire,
            cap_ends=True,
            cap_tris=False,
            segments=8,
            radius1=r0,
            radius2=r1,
            depth=h,
            matrix=Matrix.Translation((0, 0, z0 + h * 0.5)),
        )
    # 4 buttress ribs anchoring base
    for i in range(4):
        ang = (i / 4) * math.pi * 2 + math.pi * 0.25
        m = (
            Matrix.Rotation(ang, 4, "Z")
            @ Matrix.Translation((2.15, 0, 2.4))
            @ Matrix.Rotation(math.radians(-16), 4, "Y")
            @ Matrix.Diagonal((0.46, 0.28, 4.8, 1.0))
        )
        bmesh.ops.create_cube(bm_spire, size=1.0, matrix=m)
    bmesh.ops.recalc_face_normals(bm_spire, faces=bm_spire.faces)
    spire = make_mesh_object("Tower_Spire", bm_spire, mats["obsidian"], col, smooth=False)
    add_bevel(spire, width=0.025, segments=bevel_seg)

    # Brushed silver spine ribs proud of spire faces + subtle blue tier seam collars
    bm_ribs = bmesh.new()
    for i in range(4):
        ang = (i / 4) * math.pi * 2
        m = (
            Matrix.Rotation(ang, 4, "Z")
            @ Matrix.Translation((1.16, 0, 7.2))
            @ Matrix.Rotation(math.radians(-6.4), 4, "Y")
            @ Matrix.Diagonal((0.18, 0.16, 13.6, 1.0))
        )
        bmesh.ops.create_cube(bm_ribs, size=1.0, matrix=m)
    bmesh.ops.recalc_face_normals(bm_ribs, faces=bm_ribs.faces)
    ribs = make_mesh_object("Tower_Silver_Ribs", bm_ribs, mats["silver"], col, smooth=False)
    add_bevel(ribs, width=0.012, segments=1)

    # Subtle electric-blue collar seams between spire tiers
    bm_tier_glow = bmesh.new()
    for z_seam, r_seam in ((4.22, 1.56), (8.62, 1.04), (12.62, 0.58)):
        bmesh.ops.create_cone(
            bm_tier_glow,
            cap_ends=False,
            cap_tris=False,
            segments=16,
            radius1=r_seam,
            radius2=r_seam,
            depth=0.05,
            matrix=Matrix.Translation((0, 0, z_seam)),
        )
    bmesh.ops.recalc_face_normals(bm_tier_glow, faces=bm_tier_glow.faces)
    make_mesh_object("Tower_Tier_Seams", bm_tier_glow, mats["blue_glow"], col, smooth=True)

    # 3. Three Separate Rotating Brushed-Silver Rings around Spire
    r1 = build_tower_ring("Tower_Ring_1", 2.55, 0.16, 0.12, 4.3, ring_seg, bevel_seg, mats["silver"], col)
    r2 = build_tower_ring("Tower_Ring_2", 1.95, 0.14, 0.10, 8.6, ring_seg, bevel_seg, mats["silver"], col)
    r3 = build_tower_ring("Tower_Ring_3", 1.38, 0.12, 0.09, 12.6, ring_seg, bevel_seg, mats["silver"], col)

    # 4. Bright Electric-Blue Emitter Tip
    bm_tip = bmesh.new()
    bmesh.ops.create_cone(bm_tip, cap_ends=True, cap_tris=False, segments=8, radius1=0.22, radius2=0.03, depth=0.95)
    bmesh.ops.recalc_face_normals(bm_tip, faces=bm_tip.faces)
    tip = make_mesh_object("Tower_Emitter_Tip", bm_tip, mats["heart_glow"], col, smooth=False)
    tip.location = (0, 0, 15.25)

    bake_vertex_ao([platform, spire, ribs, r1, r2, r3])
    return col_name


def build_beacon_pylon_lod(lod: str, mats: dict):
    """Single instanced-ready Beacon Pylon centered at origin."""
    is_high = lod == "high"
    col_name = f"BeaconPylon_{lod}"
    col = ensure_collection(col_name)
    bevel_seg = 2 if is_high else 1

    bm_body = bmesh.new()
    bmesh.ops.create_cone(bm_body, cap_ends=True, cap_tris=False, segments=6, radius1=0.34, radius2=0.20, depth=2.35)
    bmesh.ops.recalc_face_normals(bm_body, faces=bm_body.faces)
    body = make_mesh_object("Beacon_Pylon_Body", bm_body, mats["obsidian"], col, smooth=False)
    body.location = (0, 0, 1.175)
    add_bevel(body, width=0.015, segments=bevel_seg)

    bm_cap = bmesh.new()
    bmesh.ops.create_cone(bm_cap, cap_ends=True, cap_tris=False, segments=6, radius1=0.23, radius2=0.16, depth=0.16)
    cap = make_mesh_object("Beacon_Pylon_Cap", bm_cap, mats["silver"], col, smooth=False)
    cap.location = (0, 0, 2.40)
    add_bevel(cap, width=0.008, segments=1)

    bm_slit = bmesh.new()
    bmesh.ops.create_cube(bm_slit, size=1.0, matrix=Matrix.Translation((0, 0.22, 1.45)) @ Matrix.Diagonal((0.06, 0.06, 1.15, 1.0)))
    make_mesh_object("Beacon_Pylon_Glow", bm_slit, mats["blue_glow"], col, smooth=False)

    bake_vertex_ao([body, cap])
    return col_name


def main():
    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_signal_tower_lod("high", mats), "signal-tower-high.glb")

    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_signal_tower_lod("low", mats), "signal-tower-low.glb")

    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_beacon_pylon_lod("high", mats), "beacon-pylon-high.glb")

    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_beacon_pylon_lod("low", mats), "beacon-pylon-low.glb")


if __name__ == "__main__":
    main()
