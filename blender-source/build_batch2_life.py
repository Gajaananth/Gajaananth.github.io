import math
import os
import sys
import bpy
import bmesh
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from citadel_materials import (
    ensure_collection,
    make_empty,
    make_multi_mat_mesh,
    add_box,
    add_cyl,
    add_bevel,
    bake_vertex_ao,
    count_collection_tris,
    wrap_collection_under_root,
)
from build_batch1_arch import make_mat_list
from build_foundry_arm import build_foundry_arm_lod


def build_garden_node(lod: str, mats: dict):
    """Instance-ready Neural Garden cluster node with pedestal stem, silver collar, and inner crystal."""
    is_high = lod == "high"
    cname = f"Garden_Node_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    seg = 16 if is_high else 8

    # Base stem pedestal
    bm = bmesh.new()
    add_cyl(bm, seg, 0.34, 0.24, 0.28, Matrix.Translation((0, 0, -0.78)), 0)
    add_cyl(bm, seg, 0.16, 0.11, 0.62, Matrix.Translation((0, 0, -0.34)), 2)
    # Brushed-silver equatorial gimbal collar holding crystal
    add_cyl(bm, seg, 0.44, 0.44, 0.08, Matrix.Identity(4), 1, cap_ends=False)
    for sx in (-1.0, 1.0):
        add_box(bm, Matrix.Translation((sx * 0.44, 0, 0)) @ Matrix.Diagonal((0.10, 0.12, 0.22, 1.0)), 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    stem = make_multi_mat_mesh("Garden_Node_Collar", bm, ml, col, smooth=True)
    if is_high:
        add_bevel(stem, 0.008, 1)

    bm_core = bmesh.new()
    bmesh.ops.create_icosphere(bm_core, subdivisions=1 if is_high else 0, radius=0.36)
    for f in bm_core.faces:
        f.material_index = 5
    bmesh.ops.recalc_face_normals(bm_core, faces=bm_core.faces)
    core = make_multi_mat_mesh("Garden_Node_Core", bm_core, ml, col, smooth=False)

    root = make_empty("Garden_Node", (0, 0, 0), col)
    stem.parent = root
    core.parent = root
    bake_vertex_ao([stem])
    return cname, root, count_collection_tris(cname)


def build_garden_filament(lod: str, mats: dict):
    """Instance-ready 1.0m unit neural filament waveguide (along Y axis) for dynamic spanning."""
    is_high = lod == "high"
    cname = f"Garden_Filament_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)

    bm = bmesh.new()
    rot_y = Matrix.Rotation(math.pi / 2, 4, "X")
    add_cyl(bm, 8 if is_high else 6, 0.028, 0.028, 1.0, rot_y, 1)
    add_cyl(bm, 6, 0.016, 0.016, 0.96, Matrix.Translation((0, 0, 0.02)) @ rot_y, 4)
    # Center coupling rib
    add_cyl(bm, 8 if is_high else 6, 0.048, 0.048, 0.10, rot_y, 2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    fil = make_multi_mat_mesh("Garden_Filament_Rod", bm, ml, col, smooth=True)

    root = make_empty("Garden_Filament", (0, 0, 0), col)
    fil.parent = root
    bake_vertex_ao([fil])
    return cname, root, count_collection_tris(cname)


def build_garden_junction(lod: str, mats: dict):
    """Instance-ready multi-port silver/obsidian neural junction manifold."""
    is_high = lod == "high"
    cname = f"Garden_Junction_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)

    bm = bmesh.new()
    add_box(bm, Matrix.Diagonal((0.26, 0.26, 0.26, 1.0)), 2)
    for rot in (Matrix.Identity(4), Matrix.Rotation(math.pi / 2, 4, "X"), Matrix.Rotation(math.pi / 2, 4, "Y")):
        add_cyl(bm, 8 if is_high else 6, 0.075, 0.075, 0.36, rot, 1)
    ret = bmesh.ops.create_icosphere(bm, subdivisions=0, radius=0.11)
    for v in ret["verts"]:
        for f in v.link_faces:
            f.material_index = 4
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    hub = make_multi_mat_mesh("Garden_Junction_Hub", bm, ml, col, smooth=False)
    if is_high:
        add_bevel(hub, 0.008, 1)

    root = make_empty("Garden_Junction", (0, 0, 0), col)
    hub.parent = root
    bake_vertex_ao([hub])
    return cname, root, count_collection_tris(cname)


def build_garden_patrol_drone(lod: str, mats: dict):
    """Sleek swept-wing Neural Garden reconnaissance patrol drone (facing -Y front)."""
    is_high = lod == "high"
    cname = f"Garden_PatrolDrone_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)

    bm = bmesh.new()
    # Tapered obsidian diamond body + silver dorsal spine
    add_box(bm, Matrix.Diagonal((0.46, 0.62, 0.14, 1.0)), 0)
    add_box(bm, Matrix.Translation((0, -0.04, 0.09)) @ Matrix.Diagonal((0.24, 0.44, 0.07, 1.0)), 1)
    # Forward-swept ducted stabilizer wings
    for sx in (-1.0, 1.0):
        m_wing = (
            Matrix.Translation((sx * 0.42, 0.06, 0.01))
            @ Matrix.Rotation(sx * 0.28, 4, "Z")
            @ Matrix.Diagonal((0.44, 0.18, 0.045, 1.0))
        )
        add_box(bm, m_wing, 1)
        add_cyl(bm, 12 if is_high else 6, 0.11, 0.11, 0.08, Matrix.Translation((sx * 0.54, 0.12, 0.02)), 2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    body = make_multi_mat_mesh("PatrolDrone_Body", bm, ml, col, smooth=True)
    if is_high:
        add_bevel(body, 0.008, 1)

    # Ventral scanning optic + forward eye bar
    bm_scan = bmesh.new()
    add_cyl(bm_scan, 10 if is_high else 6, 0.075, 0.045, 0.08, Matrix.Translation((0, -0.14, -0.09)), 5)
    add_box(bm_scan, Matrix.Translation((0, -0.315, 0.01)) @ Matrix.Diagonal((0.22, 0.03, 0.03, 1.0)), 4)
    scanner = make_multi_mat_mesh("PatrolDrone_Scanner", bm_scan, ml, col, smooth=True)

    root = make_empty("Garden_PatrolDrone", (0, 0, 0), col)
    body.parent = root
    scanner.parent = root
    bake_vertex_ao([body])
    return cname, root, count_collection_tris(cname)


def build_tending_arm(lod: str, mats: dict):
    """Reuses the Foundry Arm rig posed distinctly for tending Neural Garden clusters."""
    cname = build_foundry_arm_lod(lod, mats)
    # Rename collection and adjust default tending pose cleanly without duplicating mesh builder
    col = bpy.data.collections[cname]
    new_cname = f"Garden_TendingArm_{lod}"
    col.name = new_cname
    root = make_empty("Garden_TendingArm", (0, 0, 0), col)
    for o in list(col.objects):
        if o != root and o.parent is None:
            o.parent = root
    if "Joint_Base" in bpy.data.objects:
        jb = col.objects.get("Joint_Base") or bpy.data.objects["Joint_Base"]
        jb.rotation_euler = (0, 0, math.radians(18))
    if "Joint_Shoulder" in bpy.data.objects:
        js = col.objects.get("Joint_Shoulder") or bpy.data.objects["Joint_Shoulder"]
        js.rotation_euler = (math.radians(36), 0, 0)
    if "Joint_Elbow" in bpy.data.objects:
        je = col.objects.get("Joint_Elbow") or bpy.data.objects["Joint_Elbow"]
        je.rotation_euler = (math.radians(-82), 0, 0)
    return new_cname, root, count_collection_tris(new_cname)


def build_chasm_flank(lod: str, mats: dict):
    """Faceted obsidian chasm cliff pinnacle flanking the Long Bridge abyss."""
    is_high = lod == "high"
    cname = f"Bridge_ChasmFlank_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)

    bm = bmesh.new()
    add_cyl(bm, 6 if is_high else 5, 2.8, 1.15, 11.5, Matrix.Translation((0, 0, -5.2)), 0)
    add_cyl(bm, 6 if is_high else 5, 1.8, 0.55, 7.2, Matrix.Translation((0.95, 0.65, -3.4)), 2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    flank = make_multi_mat_mesh("Chasm_Flank_Rock", bm, ml, col, smooth=False)

    root = make_empty("Bridge_ChasmFlank", (0, 0, 0), col)
    flank.parent = root
    bake_vertex_ao([flank])
    return cname, root, count_collection_tris(cname)


def build_skyline_silhouettes(lod: str, mats: dict):
    """Three ultra-low-poly distant Citadel megastructure silhouettes with slim vertical beacons."""
    ml = make_mat_list(mats)
    specs = [
        ("Skyline_Silhouette_A", 2.8, 16.0, 2.2),
        ("Skyline_Silhouette_B", 3.6, 23.0, 2.8),
        ("Skyline_Silhouette_C", 2.2, 12.5, 1.8),
    ]
    out = []
    for name, w, h, d in specs:
        cname = f"{name}_{lod}"
        col = ensure_collection(cname)
        bm = bmesh.new()
        add_box(bm, Matrix.Translation((0, 0, h * 0.5)) @ Matrix.Diagonal((w, d, h, 1.0)), 0)
        add_box(bm, Matrix.Translation((0, 0, h * 0.85)) @ Matrix.Diagonal((w * 0.55, d * 0.6, h * 0.34, 1.0)), 2)
        add_box(bm, Matrix.Translation((0, -d * 0.51, h * 0.55)) @ Matrix.Diagonal((0.12, 0.04, h * 0.65, 1.0)), 4)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh_obj = make_multi_mat_mesh(f"{name}_Mesh", bm, ml, col, smooth=False)

        root = make_empty(name, (0, 0, 0), col)
        mesh_obj.parent = root
        out.append((cname, root, count_collection_tris(cname)))
    return out
