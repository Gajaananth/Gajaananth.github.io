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
)


def make_mat_list(mats: dict):
    # 0: obsidian, 1: silver, 2: slate, 3: recess, 4: blue_glow, 5: heart_glow
    return [mats["obsidian"], mats["silver"], mats["slate"], mats["recess"], mats["blue_glow"], mats["heart_glow"]]


def finalize_root(col_name: str, root_name: str, bevel_objs=None, bevel_w=0.015, bevel_seg=1):
    if bevel_objs and bevel_seg > 0:
        for o in bevel_objs:
            add_bevel(o, width=bevel_w, segments=bevel_seg)
    col = bpy.data.collections[col_name]
    root = make_empty(root_name, (0, 0, 0), col)
    meshes = []
    for o in list(col.objects):
        if o == root:
            continue
        if o.parent is None:
            o.parent = root
        if o.type == "MESH":
            meshes.append(o)
    bake_vertex_ao(meshes)
    return col_name, root, count_collection_tris(col_name)


def build_chapter_gate(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Asset_ChapterGate_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bm = bmesh.new()

    # Left & Right stepped chamfered obsidian piers + silver inner threshold strips
    for sx in (-1.0, 1.0):
        # Main base plinth shoe
        add_box(bm, Matrix.Translation((sx * 3.55, 0, 0.35)) @ Matrix.Diagonal((1.45, 1.75, 0.70, 1.0)), 0)
        # Main vertical pylon pier
        add_box(bm, Matrix.Translation((sx * 3.50, 0, 2.85)) @ Matrix.Diagonal((1.05, 1.35, 4.40, 1.0)), 0)
        # Inner silver rib & corbel collar
        add_box(bm, Matrix.Translation((sx * 2.92, 0, 2.70)) @ Matrix.Diagonal((0.18, 0.72, 4.20, 1.0)), 1)
        add_box(bm, Matrix.Translation((sx * 3.35, 0, 4.80)) @ Matrix.Diagonal((1.35, 1.50, 0.42, 1.0)), 2)

    # Overhead heavy arch lintel & silver crest beam
    add_box(bm, Matrix.Translation((0, 0, 5.38)) @ Matrix.Diagonal((8.80, 1.55, 0.88, 1.0)), 0)
    add_box(bm, Matrix.Translation((0, 0, 5.90)) @ Matrix.Diagonal((7.60, 1.10, 0.24, 1.0)), 1)
    add_box(bm, Matrix.Translation((0, 0, 5.00)) @ Matrix.Diagonal((5.80, 0.82, 0.18, 1.0)), 3)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    gate_body = make_multi_mat_mesh("Gate_Structure", bm, ml, col, smooth=False)

    # Animatable/glowing electric-blue threshold light seam
    bm_seam = bmesh.new()
    add_box(bm_seam, Matrix.Translation((0, 0.44, 4.92)) @ Matrix.Diagonal((5.60, 0.08, 0.08, 1.0)), 4)
    add_box(bm_seam, Matrix.Translation((0, -0.44, 4.92)) @ Matrix.Diagonal((5.60, 0.08, 0.08, 1.0)), 4)
    for sx in (-1.0, 1.0):
        add_box(bm_seam, Matrix.Translation((sx * 2.80, 0, 2.65)) @ Matrix.Diagonal((0.06, 0.14, 4.10, 1.0)), 4)
    bmesh.ops.recalc_face_normals(bm_seam, faces=bm_seam.faces)
    make_multi_mat_mesh("Gate_LightSeam", bm_seam, ml, col, smooth=False)

    return finalize_root(cname, "Asset_ChapterGate", [gate_body], 0.025, 1 if is_high else 0)


def build_arrival_platform(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Asset_ArrivalPlatform_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bm = bmesh.new()
    seg = 32 if is_high else 16

    add_cyl(bm, seg, 4.6, 4.2, 0.34, Matrix.Translation((0, 0, -0.35)), 0)
    add_cyl(bm, seg, 3.8, 3.6, 0.16, Matrix.Translation((0, 0, -0.10)), 2)
    add_cyl(bm, seg, 3.1, 2.95, 0.10, Matrix.Translation((0, 0, 0.03)), 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    body = make_multi_mat_mesh("Arrival_Platform_Deck", bm, ml, col, smooth=True)

    bm_seam = bmesh.new()
    add_cyl(bm_seam, seg, 3.65, 3.65, 0.04, Matrix.Translation((0, 0, -0.02)), 4, cap_ends=False)
    bmesh.ops.recalc_face_normals(bm_seam, faces=bm_seam.faces)
    make_multi_mat_mesh("Arrival_Platform_Seam", bm_seam, ml, col, smooth=True)

    return finalize_root(cname, "Asset_ArrivalPlatform", [body], 0.02, 1 if is_high else 0)


def build_relic_monolith(kind: str, lod: str, mats: dict):
    """Obsidian monolith with recessed relic display frame sized to portrait (955x1799) or landscape (2399x1356)."""
    is_high = lod == "high"
    is_port = kind == "portrait"
    cname = f"Asset_RelicMonolith_{'Portrait' if is_port else 'Landscape'}_{lod}"
    root_name = f"Asset_RelicMonolith_{'Portrait' if is_port else 'Landscape'}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)

    # Frame window ratio matches real assets (portrait ~0.53, landscape ~1.77)
    win_w, win_h = (1.30, 2.44) if is_port else (2.72, 1.54)
    mono_w = win_w + 0.72
    mono_h = win_h + 0.96
    center_z = mono_h * 0.5 + 0.25

    bm = bmesh.new()
    # Base plinth shoe
    add_box(bm, Matrix.Translation((0, 0, 0.16)) @ Matrix.Diagonal((mono_w + 0.42, 0.96, 0.32, 1.0)), 2)
    # Recessed dark backplate behind image slot
    add_box(bm, Matrix.Translation((0, 0.08, center_z)) @ Matrix.Diagonal((mono_w - 0.14, 0.28, mono_h - 0.14, 1.0)), 3)
    # Outer obsidian bezel pillars (facing -Y Blender == +Z Three.js visitor camera)
    side_w = (mono_w - win_w) * 0.5
    top_h = (mono_h - win_h) * 0.5
    for sx in (-1.0, 1.0):
        add_box(bm, Matrix.Translation((sx * (win_w * 0.5 + side_w * 0.5), -0.04, center_z)) @ Matrix.Diagonal((side_w, 0.44, mono_h, 1.0)), 0)
        # Silver corner clamp bars
        for sz in (-1.0, 1.0):
            add_box(
                bm,
                Matrix.Translation((sx * (win_w * 0.5 + 0.12), -0.24, center_z + sz * (win_h * 0.5 + 0.08)))
                @ Matrix.Diagonal((0.30, 0.10, 0.16, 1.0)),
                1,
            )
    add_box(bm, Matrix.Translation((0, -0.04, center_z + win_h * 0.5 + top_h * 0.5)) @ Matrix.Diagonal((win_w, 0.44, top_h, 1.0)), 0)
    add_box(bm, Matrix.Translation((0, -0.04, center_z - win_h * 0.5 - top_h * 0.5)) @ Matrix.Diagonal((win_w, 0.44, top_h, 1.0)), 0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    body = make_multi_mat_mesh("Monolith_Body", bm, ml, col, smooth=False)

    # Inner brushed-silver bevel collar + thin electric-blue perimeter glow seam
    bm_seam = bmesh.new()
    bw = 0.045
    add_box(bm_seam, Matrix.Translation((0, -0.18, center_z + win_h * 0.5 + bw * 0.5)) @ Matrix.Diagonal((win_w + bw * 2, 0.05, bw, 1.0)), 4)
    add_box(bm_seam, Matrix.Translation((0, -0.18, center_z - win_h * 0.5 - bw * 0.5)) @ Matrix.Diagonal((win_w + bw * 2, 0.05, bw, 1.0)), 4)
    for sx in (-1.0, 1.0):
        add_box(bm_seam, Matrix.Translation((sx * (win_w * 0.5 + bw * 0.5), -0.18, center_z)) @ Matrix.Diagonal((bw, 0.05, win_h, 1.0)), 4)
    bmesh.ops.recalc_face_normals(bm_seam, faces=bm_seam.faces)
    make_multi_mat_mesh("Monolith_FrameSeam", bm_seam, ml, col, smooth=False)

    # Clean recessed display mount surface (plane facing -Y in Blender -> +Z in glTF for textured artwork)
    bm_disp = bmesh.new()
    v0 = bm_disp.verts.new((-win_w * 0.49, -0.08, center_z - win_h * 0.49))
    v1 = bm_disp.verts.new((win_w * 0.49, -0.08, center_z - win_h * 0.49))
    v2 = bm_disp.verts.new((win_w * 0.49, -0.08, center_z + win_h * 0.49))
    v3 = bm_disp.verts.new((-win_w * 0.49, -0.08, center_z + win_h * 0.49))
    f = bm_disp.faces.new((v0, v1, v2, v3))
    uv_layer = bm_disp.loops.layers.uv.new("UVMap")
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(f.loops, uvs):
        loop[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm_disp, faces=bm_disp.faces)
    for face in bm_disp.faces:
        if face.normal.y > 0:
            face.normal_flip()
    make_multi_mat_mesh(f"Frame_Display_{'Portrait' if is_port else 'Landscape'}", bm_disp, ml, col, smooth=False)

    return finalize_root(cname, root_name, [body], 0.02, 1 if is_high else 0)


def build_hall_wall(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Asset_HallWall_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bm = bmesh.new()

    # 6.0m modular wall bay along Y (so tiling along Z in Three.js snaps every 6.0m), 6.2m tall
    add_box(bm, Matrix.Translation((0, 0, 3.1)) @ Matrix.Diagonal((0.46, 6.0, 6.2, 1.0)), 0)
    add_box(bm, Matrix.Translation((0.18, 0, 0.35)) @ Matrix.Diagonal((0.56, 6.0, 0.70, 1.0)), 2)
    # Recessed fluted vertical panel ribs & brushed-silver dado rail
    for dy in (-2.0, 0.0, 2.0):
        add_box(bm, Matrix.Translation((0.26, dy, 3.15)) @ Matrix.Diagonal((0.20, 0.42, 5.4, 1.0)), 0)
        add_box(bm, Matrix.Translation((0.36, dy, 3.15)) @ Matrix.Diagonal((0.06, 0.14, 5.2, 1.0)), 1)
    add_box(bm, Matrix.Translation((0.25, 0, 1.15)) @ Matrix.Diagonal((0.08, 6.0, 0.10, 1.0)), 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    wall = make_multi_mat_mesh("Hall_Wall_Panel", bm, ml, col, smooth=False)

    bm_seam = bmesh.new()
    add_box(bm_seam, Matrix.Translation((0.28, 0, 1.06)) @ Matrix.Diagonal((0.04, 6.0, 0.04, 1.0)), 4)
    make_multi_mat_mesh("Hall_Wall_Seam", bm_seam, ml, col, smooth=False)

    return finalize_root(cname, "Asset_HallWall", [wall], 0.015, 1 if is_high else 0)


def build_hall_ceiling(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Asset_HallCeiling_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bm = bmesh.new()

    # Coffered 9.6m wide (X) x 6.0m long (Y) ceiling canopy module at local Z = 5.8m
    add_box(bm, Matrix.Translation((0, 0, 6.05)) @ Matrix.Diagonal((9.6, 6.0, 0.42, 1.0)), 0)
    for dy in (-2.2, 0.0, 2.2):
        add_box(bm, Matrix.Translation((0, dy, 5.72)) @ Matrix.Diagonal((9.2, 0.45, 0.34, 1.0)), 2)
        add_box(bm, Matrix.Translation((0, dy, 5.52)) @ Matrix.Diagonal((7.8, 0.18, 0.08, 1.0)), 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ceil = make_multi_mat_mesh("Hall_Ceiling_Deck", bm, ml, col, smooth=False)

    bm_seam = bmesh.new()
    add_box(bm_seam, Matrix.Translation((0, 0, 5.80)) @ Matrix.Diagonal((0.18, 5.6, 0.06, 1.0)), 4)
    make_multi_mat_mesh("Hall_Ceiling_Seam", bm_seam, ml, col, smooth=False)

    return finalize_root(cname, "Asset_HallCeiling", [ceil], 0.018, 1 if is_high else 0)


def build_hall_column(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Asset_HallColumn_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bm = bmesh.new()

    # 6.0m octagonal beveled column with silver collars & blue vertical key seam
    add_cyl(bm, 8, 0.56, 0.44, 0.55, Matrix.Translation((0, 0, 0.275)), 2)
    add_cyl(bm, 8, 0.44, 0.42, 0.12, Matrix.Translation((0, 0, 0.61)), 1)
    add_cyl(bm, 8, 0.38, 0.34, 4.65, Matrix.Translation((0, 0, 3.00)), 0)
    add_cyl(bm, 8, 0.36, 0.46, 0.14, Matrix.Translation((0, 0, 5.40)), 1)
    add_cyl(bm, 8, 0.46, 0.58, 0.48, Matrix.Translation((0, 0, 5.72)), 2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    body = make_multi_mat_mesh("Hall_Column_Shaft", bm, ml, col, smooth=False)

    bm_seam = bmesh.new()
    add_box(bm_seam, Matrix.Translation((0, 0.36, 3.00)) @ Matrix.Diagonal((0.05, 0.04, 4.20, 1.0)), 4)
    make_multi_mat_mesh("Hall_Column_Seam", bm_seam, ml, col, smooth=False)

    return finalize_root(cname, "Asset_HallColumn", [body], 0.015, 1 if is_high else 0)


def build_foundry_gantry_truss(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Asset_FoundryGantryTruss_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bm = bmesh.new()

    # 11.2m span overhead industrial truss bridge girder with vertical/diagonal bracing
    span = 11.2
    for sz in (5.05, 5.75):
        for sy in (-0.32, 0.32):
            add_box(bm, Matrix.Translation((0, sy, sz)) @ Matrix.Diagonal((span, 0.14, 0.14, 1.0)), 1)
    bays = 8 if is_high else 6
    step = span / bays
    for k in range(bays + 1):
        x = -span * 0.5 + k * step
        for sy in (-0.32, 0.32):
            add_box(bm, Matrix.Translation((x, sy, 5.40)) @ Matrix.Diagonal((0.10, 0.12, 0.72, 1.0)), 2)
    for k in range(bays):
        x0 = -span * 0.5 + (k + 0.5) * step
        tilt = math.atan2(0.70, step) * (1 if k % 2 == 0 else -1)
        for sy in (-0.32, 0.32):
            add_box(bm, Matrix.Translation((x0, sy, 5.40)) @ Matrix.Rotation(tilt, 4, "Y") @ Matrix.Diagonal((0.09, 0.09, 1.15, 1.0)), 1)
    # Twin downward crane spotlight housings
    for lx in (-2.6, 2.6):
        add_box(bm, Matrix.Translation((lx, 0, 4.92)) @ Matrix.Diagonal((0.46, 0.42, 0.22, 1.0)), 0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    truss = make_multi_mat_mesh("Foundry_Gantry_Frame", bm, ml, col, smooth=False)

    bm_seam = bmesh.new()
    for lx in (-2.6, 2.6):
        add_box(bm_seam, Matrix.Translation((lx, 0, 4.80)) @ Matrix.Diagonal((0.32, 0.28, 0.04, 1.0)), 4)
    make_multi_mat_mesh("Foundry_Gantry_Lights", bm_seam, ml, col, smooth=False)

    return finalize_root(cname, "Asset_FoundryGantryTruss", [truss], 0.01, 1 if is_high else 0)


def build_vault_bay(lod: str, mats: dict):
    """ONE reusable Foundry vault bay with glowing seam and sockets for Machine + Payload Prop."""
    is_high = lod == "high"
    cname = f"Asset_VaultBay_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bm = bmesh.new()

    # Chamfered octagonal deck platform + dark back enclosure rib + silver bumper trim
    add_cyl(bm, 8, 2.05, 1.92, 0.26, Matrix.Translation((0, 0, -0.45)), 0)
    add_cyl(bm, 8, 1.72, 1.68, 0.12, Matrix.Translation((0, 0, -0.26)), 1)
    # Back buttress portal behind bay (Y = +1.68 so bay opens toward -Y Blender / +Z Three.js)
    add_box(bm, Matrix.Translation((0, 1.68, 1.35)) @ Matrix.Diagonal((2.80, 0.34, 3.20, 1.0)), 0)
    for sx in (-1.28, 1.28):
        add_box(bm, Matrix.Translation((sx, 1.42, 1.35)) @ Matrix.Diagonal((0.28, 0.54, 3.20, 1.0)), 2)
    add_box(bm, Matrix.Translation((0, 1.38, 2.86)) @ Matrix.Diagonal((3.10, 0.70, 0.32, 1.0)), 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bay_body = make_multi_mat_mesh("VaultBay_Structure", bm, ml, col, smooth=False)

    # Glowing perimeter seam around deck & alcove rib
    bm_seam = bmesh.new()
    add_cyl(bm_seam, 16 if is_high else 8, 1.78, 1.78, 0.036, Matrix.Translation((0, 0, -0.31)), 4, cap_ends=False)
    add_box(bm_seam, Matrix.Translation((0, 1.48, 2.66)) @ Matrix.Diagonal((2.20, 0.06, 0.06, 1.0)), 4)
    make_multi_mat_mesh("VaultBay_Seam", bm_seam, ml, col, smooth=True)

    # Named sockets for R3F phase integration
    make_empty("Socket_Machine", (0, 0.15, -0.20), col)
    make_empty("Socket_Payload", (0, -0.45, -0.20), col)

    return finalize_root(cname, "Asset_VaultBay", [bay_body], 0.016, 1 if is_high else 0)


def build_bridge_span(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Asset_BridgeSpan_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bm = bmesh.new()

    # 6.0m modular truss bridge deck along Y
    add_box(bm, Matrix.Translation((0, 0, -0.62)) @ Matrix.Diagonal((4.5, 6.0, 0.34, 1.0)), 0)
    # Brushed-silver deck edge curbs & top guardrails
    for sx in (-2.12, 2.12):
        add_box(bm, Matrix.Translation((sx, 0, -0.40)) @ Matrix.Diagonal((0.26, 6.0, 0.16, 1.0)), 1)
        add_box(bm, Matrix.Translation((sx, 0, 0.44)) @ Matrix.Diagonal((0.12, 6.0, 0.12, 1.0)), 1)
        for dy in (-2.4, -0.8, 0.8, 2.4):
            add_box(bm, Matrix.Translation((sx, dy, -0.02)) @ Matrix.Diagonal((0.10, 0.10, 0.84, 1.0)), 2)
    # Under-slung diagonal cross-truss ribs
    for dy in (-2.0, 0.0, 2.0):
        add_box(bm, Matrix.Translation((0, dy, -1.05)) @ Matrix.Diagonal((4.2, 0.22, 0.55, 1.0)), 2)
        for sx in (-1.65, 1.65):
            add_box(bm, Matrix.Translation((sx, dy, -1.05)) @ Matrix.Rotation(sx * 0.25, 4, "Y") @ Matrix.Diagonal((0.12, 0.16, 0.95, 1.0)), 1)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    span = make_multi_mat_mesh("Bridge_Span_Structure", bm, ml, col, smooth=False)

    bm_seam = bmesh.new()
    for sx in (-1.85, 1.85):
        add_box(bm_seam, Matrix.Translation((sx, 0, -0.44)) @ Matrix.Diagonal((0.04, 6.0, 0.03, 1.0)), 4)
    make_multi_mat_mesh("Bridge_Span_Seam", bm_seam, ml, col, smooth=False)

    return finalize_root(cname, "Asset_BridgeSpan", [span], 0.012, 1 if is_high else 0)


def build_inscription_pylon(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Asset_InscriptionPylon_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bm = bmesh.new()

    add_box(bm, Matrix.Translation((0, 0, 0.18)) @ Matrix.Diagonal((0.78, 0.78, 0.36, 1.0)), 2)
    add_box(bm, Matrix.Translation((0, 0, 1.52)) @ Matrix.Diagonal((0.52, 0.52, 2.38, 1.0)), 0)
    add_box(bm, Matrix.Translation((0, 0, 2.78)) @ Matrix.Diagonal((0.40, 0.40, 0.22, 1.0)), 1)
    # Recessed brushed-silver inscription tablet plate on front face (-Y Blender / +Z Three.js)
    add_box(bm, Matrix.Translation((0, -0.26, 1.62)) @ Matrix.Diagonal((0.36, 0.06, 1.65, 1.0)), 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    body = make_multi_mat_mesh("Inscription_Pylon_Body", bm, ml, col, smooth=False)

    bm_glow = bmesh.new()
    add_box(bm_glow, Matrix.Translation((0, -0.295, 1.62)) @ Matrix.Diagonal((0.06, 0.03, 1.48, 1.0)), 4)
    make_multi_mat_mesh("Pylon_GlowStrip", bm_glow, ml, col, smooth=False)

    return finalize_root(cname, "Asset_InscriptionPylon", [body], 0.012, 1 if is_high else 0)


def build_credential_alcove(lod: str, mats: dict):
    """Credential seal monolith alcove with sliding lock bars + animatable seal crest ring."""
    is_high = lod == "high"
    cname = f"Asset_CredentialAlcove_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bevel_seg = 1 if is_high else 0

    # 1. Heavy obsidian chamfered alcove housing (facing -Y Blender / +Z Three.js)
    bm = bmesh.new()
    add_box(bm, Matrix.Translation((0, 0, 0.15)) @ Matrix.Diagonal((1.42, 0.92, 0.30, 1.0)), 2)
    add_box(bm, Matrix.Translation((0, 0.14, 1.28)) @ Matrix.Diagonal((1.22, 0.56, 2.10, 1.0)), 0)
    for sx in (-0.54, 0.54):
        add_box(bm, Matrix.Translation((sx, -0.12, 1.28)) @ Matrix.Diagonal((0.20, 0.34, 2.02, 1.0)), 2)
    add_box(bm, Matrix.Translation((0, -0.14, 2.34)) @ Matrix.Diagonal((1.34, 0.64, 0.24, 1.0)), 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    alcove_body = make_multi_mat_mesh("Alcove_Housing", bm, ml, col, smooth=False)
    if bevel_seg > 0:
        add_bevel(alcove_body, 0.015, bevel_seg)

    # 2. Separate sliding metallic lock bars (animatable in R3F on active seal station)
    lock_bars = []
    for label, sx in (("Alcove_LockBar_L", -0.24), ("Alcove_LockBar_R", 0.24)):
        bm_bar = bmesh.new()
        add_box(bm_bar, Matrix.Translation((sx, -0.22, 1.28)) @ Matrix.Diagonal((0.12, 0.08, 1.22, 1.0)), 1)
        bmesh.ops.recalc_face_normals(bm_bar, faces=bm_bar.faces)
        bar = make_multi_mat_mesh(label, bm_bar, ml, col, smooth=False)
        if bevel_seg > 0:
            add_bevel(bar, 0.008, bevel_seg)
        lock_bars.append(bar)

    # 3. Rotating seal crest ring & electric-blue center emblem
    bm_ring = bmesh.new()
    rseg = 24 if is_high else 12
    for i in range(rseg):
        a = (i / rseg) * math.pi * 2
        m = Matrix.Translation((math.cos(a) * 0.34, -0.26, 1.38 + math.sin(a) * 0.34)) @ Matrix.Rotation(a, 4, "Y") @ Matrix.Diagonal((0.055, 0.06, 0.10, 1.0))
        add_box(bm_ring, m, 1)
    bmesh.ops.recalc_face_normals(bm_ring, faces=bm_ring.faces)
    seal_ring = make_multi_mat_mesh("Alcove_SealRing", bm_ring, ml, col, smooth=True)

    bm_crest = bmesh.new()
    add_cyl(bm_crest, 6, 0.20, 0.16, 0.08, Matrix.Translation((0, -0.24, 1.38)) @ Matrix.Rotation(math.pi / 2, 4, "X"), 1)
    add_cyl(bm_crest, 6, 0.11, 0.11, 0.10, Matrix.Translation((0, -0.25, 1.38)) @ Matrix.Rotation(math.pi / 2, 4, "X"), 4)
    bmesh.ops.recalc_face_normals(bm_crest, faces=bm_crest.faces)
    seal_crest = make_multi_mat_mesh("Alcove_SealCrest", bm_crest, ml, col, smooth=False)

    col_obj = bpy.data.collections[cname]
    root = make_empty("Asset_CredentialAlcove", (0, 0, 0), col_obj)
    for o in [alcove_body, *lock_bars, seal_ring, seal_crest]:
        o.parent = root
    bake_vertex_ao([alcove_body, *lock_bars, seal_ring, seal_crest])
    return cname, root, count_collection_tris(cname)
