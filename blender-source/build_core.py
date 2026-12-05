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


def build_armillary_ring(
    name: str,
    radius: float,
    width: float,
    thickness: float,
    segments: int,
    notch_count: int,
    glyph_groups: int,
    bevel_segments: int,
    mat,
    col,
):
    """
    Builds a chamfered metallic armillary ring with fine radial tick notches and
    engraved glyph-like ridge blocks along its face.
    """
    bm = bmesh.new()
    r_in = radius - width * 0.5
    r_out = radius + width * 0.5
    hz = thickness * 0.5

    ring_verts = []
    for i in range(segments):
        a = (i / segments) * math.pi * 2
        ca, sa = math.cos(a), math.sin(a)
        # Subtle hexagonal/beveled cross-section for metallic catchlights
        v0 = bm.verts.new((r_in * ca, r_in * sa, -hz * 0.8))
        v1 = bm.verts.new((r_out * ca, r_out * sa, -hz))
        v2 = bm.verts.new((r_out * ca, r_out * sa, hz))
        v3 = bm.verts.new((r_in * ca, r_in * sa, hz * 0.8))
        ring_verts.append((v0, v1, v2, v3))

    for i in range(segments):
        a = ring_verts[i]
        b = ring_verts[(i + 1) % segments]
        bm.faces.new((a[0], a[1], b[1], b[0]))
        bm.faces.new((a[1], a[2], b[2], b[1]))
        bm.faces.new((a[2], a[3], b[3], b[2]))
        bm.faces.new((a[3], a[0], b[0], b[3]))

    # Fine radial tick notches on outer rim
    for k in range(notch_count):
        ang = (k / notch_count) * math.pi * 2
        is_cardinal = notch_count >= 8 and k % max(1, notch_count // 4) == 0
        lug_len = width * (0.72 if is_cardinal else 0.34)
        lug_w = width * (0.48 if is_cardinal else 0.24)
        lug_h = thickness * (1.42 if is_cardinal else 1.15)
        m = (
            Matrix.Rotation(ang, 4, "Z")
            @ Matrix.Translation((r_out + lug_len * 0.3, 0, 0))
            @ Matrix.Diagonal((lug_len, lug_w, lug_h, 1.0))
        )
        bmesh.ops.create_cube(bm, size=1.0, matrix=m)

    # Engraved glyph-like stepped relief plates spaced around ring face
    for g in range(glyph_groups):
        base_ang = (g / max(1, glyph_groups)) * math.pi * 2 + 0.18
        for sub in (-1, 0, 1):
            ang = base_ang + sub * 0.065
            bar_len = width * (0.88 if sub == 0 else 0.56)
            m = (
                Matrix.Rotation(ang, 4, "Z")
                @ Matrix.Translation((radius, 0, hz * 1.08))
                @ Matrix.Diagonal((bar_len, width * 0.16, thickness * 0.22, 1.0))
            )
            bmesh.ops.create_cube(bm, size=1.0, matrix=m)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = make_mesh_object(name, bm, mat, col, smooth=True)
    if bevel_segments > 0:
        add_bevel(obj, width=min(width, thickness) * 0.12, segments=bevel_segments)
    return obj


def build_core_lod(lod: str, mats: dict):
    is_high = lod == "high"
    col_name = f"Core_{lod}"
    col = ensure_collection(col_name)

    bevel_seg = 2 if is_high else 1
    ring_seg = 72 if is_high else 36

    # 1. Faceted low-poly electric-blue interior heart crystal
    bm_glow = bmesh.new()
    bmesh.ops.create_icosphere(bm_glow, subdivisions=1 if is_high else 1, radius=0.42)
    for v in bm_glow.verts:
        v.co.z *= 1.55
    bmesh.ops.recalc_face_normals(bm_glow, faces=bm_glow.faces)
    heart_glow = make_mesh_object("Core_Heart_Glow", bm_glow, mats["heart_glow"], col, smooth=False)

    # 2. Faceted split obsidian heart shell (6 open armor petals showing glowing core through gaps)
    bm_shell = bmesh.new()
    petal_count = 6
    for i in range(petal_count):
        ang = (i / petal_count) * math.pi * 2
        for z_sign in (-1.0, 1.0):
            m = (
                Matrix.Rotation(ang, 4, "Z")
                @ Matrix.Translation((0.50, 0, z_sign * 0.36))
                @ Matrix.Rotation(z_sign * math.radians(20), 4, "Y")
                @ Matrix.Diagonal((0.18, 0.24, 0.64, 1.0))
            )
            ret = bmesh.ops.create_cube(bm_shell, size=1.0, matrix=m)
            for v in ret["verts"]:
                if z_sign * v.co.z > 0.56:
                    v.co.x *= 0.45
                    v.co.y *= 0.45
    bmesh.ops.recalc_face_normals(bm_shell, faces=bm_shell.faces)
    heart_shell = make_mesh_object("Core_Heart_Shell", bm_shell, mats["obsidian"], col, smooth=False)
    add_bevel(heart_shell, width=0.015, segments=bevel_seg)

    # Central glowing collar ring around core waist
    build_armillary_ring(
        "Core_Heart_Collar",
        radius=0.72,
        width=0.032,
        thickness=0.032,
        segments=40 if is_high else 24,
        notch_count=6,
        glyph_groups=0,
        bevel_segments=0,
        mat=mats["blue_glow"],
        col=col,
    )

    # 3. Three interlocking brushed-silver rings at distinct tilts (separate meshes for counter-rotation)
    ring_inner = build_armillary_ring(
        "Core_Ring_Inner",
        radius=1.18,
        width=0.095,
        thickness=0.06,
        segments=ring_seg,
        notch_count=12 if is_high else 6,
        glyph_groups=4 if is_high else 2,
        bevel_segments=bevel_seg,
        mat=mats["silver"],
        col=col,
    )
    ring_inner.rotation_euler = (math.radians(34), math.radians(-18), 0)

    ring_mid = build_armillary_ring(
        "Core_Ring_Mid",
        radius=1.64,
        width=0.125,
        thickness=0.072,
        segments=ring_seg + 8,
        notch_count=16 if is_high else 8,
        glyph_groups=6 if is_high else 3,
        bevel_segments=bevel_seg,
        mat=mats["silver"],
        col=col,
    )
    ring_mid.rotation_euler = (math.radians(-28), math.radians(42), math.radians(14))

    ring_outer = build_armillary_ring(
        "Core_Ring_Outer",
        radius=2.12,
        width=0.09,
        thickness=0.058,
        segments=ring_seg + 12,
        notch_count=12 if is_high else 8,
        glyph_groups=4 if is_high else 2,
        bevel_segments=bevel_seg,
        mat=mats["silver"],
        col=col,
    )
    ring_outer.rotation_euler = (math.radians(62), math.radians(18), math.radians(-26))

    # 4. Thin outer orbital ring with fine notches
    orbital = build_armillary_ring(
        "Core_Orbital_Notched",
        radius=2.56,
        width=0.048,
        thickness=0.036,
        segments=ring_seg + 16,
        notch_count=24 if is_high else 12,
        glyph_groups=4 if is_high else 0,
        bevel_segments=1 if is_high else 0,
        mat=mats["obsidian"],
        col=col,
    )
    orbital.rotation_euler = (math.radians(14), math.radians(-24), math.radians(8))

    bake_vertex_ao([heart_shell, ring_inner, ring_mid, ring_outer, orbital])
    return col_name


def main():
    reset_scene()
    mats = create_citadel_materials()
    high_col = build_core_lod("high", mats)
    export_draco_glb(high_col, "core-high.glb")

    reset_scene()
    mats = create_citadel_materials()
    low_col = build_core_lod("low", mats)
    export_draco_glb(low_col, "core-low.glb")


if __name__ == "__main__":
    main()
