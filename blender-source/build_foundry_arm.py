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
    link_to_collection,
    create_citadel_materials,
    add_bevel,
    make_mesh_object,
    bake_vertex_ao,
    export_draco_glb,
)


def make_empty(name: str, location, col, parent=None):
    empty = bpy.data.objects.new(name, None)
    empty.empty_display_type = "PLAIN_AXES"
    empty.empty_display_size = 0.25
    empty.location = location
    link_to_collection(empty, col)
    if parent:
        empty.parent = parent
    return empty


def build_foundry_arm_lod(lod: str, mats: dict):
    is_high = lod == "high"
    col_name = f"FoundryArm_{lod}"
    col = ensure_collection(col_name)

    bevel_seg = 2 if is_high else 1
    cyl_seg = 24 if is_high else 12

    # 1. Stepped Obsidian Plinth with Silver Trim & Electric Blue Seam
    bm_plinth = bmesh.new()
    bmesh.ops.create_cone(bm_plinth, cap_ends=True, cap_tris=False, segments=8, radius1=1.22, radius2=1.08, depth=0.34)
    bmesh.ops.recalc_face_normals(bm_plinth, faces=bm_plinth.faces)
    plinth = make_mesh_object("Arm_Plinth", bm_plinth, mats["obsidian"], col, smooth=False)
    plinth.location = (0, 0, 0.17)
    add_bevel(plinth, width=0.022, segments=bevel_seg)

    bm_trim = bmesh.new()
    bmesh.ops.create_cone(bm_trim, cap_ends=True, cap_tris=False, segments=8, radius1=1.10, radius2=1.02, depth=0.08)
    trim = make_mesh_object("Arm_Plinth_Trim", bm_trim, mats["silver"], col, smooth=False)
    trim.location = (0, 0, 0.36)
    add_bevel(trim, width=0.01, segments=1)

    bm_seam = bmesh.new()
    bmesh.ops.create_cone(bm_seam, cap_ends=False, cap_tris=False, segments=16, radius1=1.15, radius2=1.15, depth=0.032)
    seam = make_mesh_object("Arm_Plinth_Seam", bm_seam, mats["blue_glow"], col, smooth=True)
    seam.location = (0, 0, 0.28)

    # 2. Hierarchical Joint Rig: Joint_Base -> Joint_Shoulder -> Joint_Elbow -> Socket_Payload
    joint_base = make_empty("Joint_Base", (0, 0, 0.40), col)

    # Rotating turret base + clevis brackets
    bm_turret = bmesh.new()
    bmesh.ops.create_cone(bm_turret, cap_ends=True, cap_tris=False, segments=cyl_seg, radius1=0.46, radius2=0.40, depth=0.28)
    for sx in (-1.0, 1.0):
        bmesh.ops.create_cube(
            bm_turret,
            size=1.0,
            matrix=Matrix.Translation((sx * 0.24, 0, 0.28)) @ Matrix.Diagonal((0.12, 0.34, 0.38, 1.0)),
        )
    bmesh.ops.recalc_face_normals(bm_turret, faces=bm_turret.faces)
    turret = make_mesh_object("Arm_Turret", bm_turret, mats["slate"], col, smooth=True)
    turret.location = (0, 0, 0.14)
    turret.parent = joint_base
    add_bevel(turret, width=0.014, segments=bevel_seg)

    # Joint_Shoulder
    joint_shoulder = make_empty("Joint_Shoulder", (0, 0, 0.44), col, parent=joint_base)

    # Shoulder housing drum + lower boom segment
    bm_lower = bmesh.new()
    # Joint housing cylinder along X
    bmesh.ops.create_cone(
        bm_lower,
        cap_ends=True,
        cap_tris=False,
        segments=cyl_seg,
        radius1=0.22,
        radius2=0.22,
        depth=0.58,
        matrix=Matrix.Rotation(math.pi / 2, 4, "Y"),
    )
    # Main obsidian lower arm boom
    bmesh.ops.create_cube(
        bm_lower,
        size=1.0,
        matrix=Matrix.Translation((0, 0, 0.58)) @ Matrix.Diagonal((0.26, 0.28, 1.12, 1.0)),
    )
    # Brushed silver side struts
    for sx in (-1.0, 1.0):
        bmesh.ops.create_cube(
            bm_lower,
            size=1.0,
            matrix=Matrix.Translation((sx * 0.16, 0, 0.58)) @ Matrix.Diagonal((0.04, 0.20, 1.02, 1.0)),
        )
    bmesh.ops.recalc_face_normals(bm_lower, faces=bm_lower.faces)
    seg_lower = make_mesh_object("Arm_Segment_Lower", bm_lower, mats["obsidian"], col, smooth=True)
    seg_lower.parent = joint_shoulder
    add_bevel(seg_lower, width=0.015, segments=bevel_seg)

    # Emissive conduit strip on lower boom
    bm_lower_glow = bmesh.new()
    bmesh.ops.create_cube(
        bm_lower_glow,
        size=1.0,
        matrix=Matrix.Translation((0, 0.15, 0.58)) @ Matrix.Diagonal((0.04, 0.02, 0.84, 1.0)),
    )
    lower_glow = make_mesh_object("Arm_Lower_Seam", bm_lower_glow, mats["blue_glow"], col, smooth=False)
    lower_glow.parent = joint_shoulder

    # Joint_Elbow
    joint_elbow = make_empty("Joint_Elbow", (0, 0, 1.14), col, parent=joint_shoulder)

    # Elbow housing + forearm segment + wrist collar
    bm_upper = bmesh.new()
    bmesh.ops.create_cone(
        bm_upper,
        cap_ends=True,
        cap_tris=False,
        segments=cyl_seg,
        radius1=0.18,
        radius2=0.18,
        depth=0.46,
        matrix=Matrix.Rotation(math.pi / 2, 4, "Y"),
    )
    bmesh.ops.create_cube(
        bm_upper,
        size=1.0,
        matrix=Matrix.Translation((0, 0, 0.48)) @ Matrix.Diagonal((0.18, 0.20, 0.92, 1.0)),
    )
    # Wrist socket collar
    bmesh.ops.create_cone(
        bm_upper,
        cap_ends=True,
        cap_tris=False,
        segments=cyl_seg,
        radius1=0.16,
        radius2=0.12,
        depth=0.14,
        matrix=Matrix.Translation((0, 0, 0.96)),
    )
    bmesh.ops.recalc_face_normals(bm_upper, faces=bm_upper.faces)
    seg_upper = make_mesh_object("Arm_Segment_Upper", bm_upper, mats["silver"], col, smooth=True)
    seg_upper.parent = joint_elbow
    add_bevel(seg_upper, width=0.012, segments=bevel_seg)

    # Swappable payload socket empty at end-effector
    make_empty("Socket_Payload", (0, 0, 1.06), col, parent=joint_elbow)

    # Default cinematic resting pose in Blender (animated dynamically in R3F)
    joint_shoulder.rotation_euler = (math.radians(24), 0, 0)
    joint_elbow.rotation_euler = (math.radians(-62), 0, 0)

    bake_vertex_ao([plinth, trim, turret, seg_lower, seg_upper])
    return col_name


def build_prop_map_pin_ring(lod: str, mats: dict):
    is_high = lod == "high"
    col_name = f"PropMapPinRing_{lod}"
    col = ensure_collection(col_name)

    ring_seg = 48 if is_high else 24
    bevel_seg = 2 if is_high else 1

    # Concentric silver calibration ring
    bm_ring = bmesh.new()
    r_in, r_out, hz = 0.42, 0.50, 0.024
    verts = []
    for i in range(ring_seg):
        a = (i / ring_seg) * math.pi * 2
        ca, sa = math.cos(a), math.sin(a)
        verts.append((
            bm_ring.verts.new((r_in * ca, r_in * sa, -hz)),
            bm_ring.verts.new((r_out * ca, r_out * sa, -hz)),
            bm_ring.verts.new((r_out * ca, r_out * sa, hz)),
            bm_ring.verts.new((r_in * ca, r_in * sa, hz)),
        ))
    for i in range(ring_seg):
        a = verts[i]
        b = verts[(i + 1) % ring_seg]
        bm_ring.faces.new((a[0], a[1], b[1], b[0]))
        bm_ring.faces.new((a[1], a[2], b[2], b[1]))
        bm_ring.faces.new((a[2], a[3], b[3], b[2]))
        bm_ring.faces.new((a[3], a[0], b[0], b[3]))
    bmesh.ops.recalc_face_normals(bm_ring, faces=bm_ring.faces)
    outer_ring = make_mesh_object("Prop_Ring_Silver", bm_ring, mats["silver"], col, smooth=True)
    add_bevel(outer_ring, width=0.006, segments=bevel_seg)

    # Inner glowing blue range circle
    bm_glow = bmesh.new()
    bmesh.ops.create_circle(bm_glow, cap_ends=False, radius=0.34, segments=ring_seg)
    for e in list(bm_glow.edges):
        e.select = True
    ret = bmesh.ops.extrude_edge_only(bm_glow, edges=bm_glow.edges)
    verts_top = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm_glow, verts=verts_top, vec=(0, 0, 0.025))
    bmesh.ops.recalc_face_normals(bm_glow, faces=bm_glow.faces)
    glow_ring = make_mesh_object("Prop_Ring_Glow", bm_glow, mats["blue_glow"], col, smooth=True)

    # Faceted obsidian & blue map-pin beacon at center
    bm_pin = bmesh.new()
    bmesh.ops.create_cone(bm_pin, cap_ends=True, cap_tris=False, segments=8 if is_high else 6, radius1=0.02, radius2=0.14, depth=0.34)
    bmesh.ops.recalc_face_normals(bm_pin, faces=bm_pin.faces)
    pin_body = make_mesh_object("Prop_MapPin_Body", bm_pin, mats["obsidian"], col, smooth=False)
    pin_body.location = (0, 0, 0.20)
    add_bevel(pin_body, width=0.008, segments=1)

    bm_gem = bmesh.new()
    bmesh.ops.create_icosphere(bm_gem, subdivisions=1, radius=0.075)
    pin_gem = make_mesh_object("Prop_MapPin_Gem", bm_gem, mats["heart_glow"], col, smooth=False)
    pin_gem.location = (0, 0, 0.39)

    bake_vertex_ao([outer_ring, pin_body])
    return col_name


def main():
    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_foundry_arm_lod("high", mats), "foundry-arm-high.glb")

    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_foundry_arm_lod("low", mats), "foundry-arm-low.glb")

    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_prop_map_pin_ring("high", mats), "prop-map-pin-ring-high.glb")

    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_prop_map_pin_ring("low", mats), "prop-map-pin-ring-low.glb")


if __name__ == "__main__":
    main()
