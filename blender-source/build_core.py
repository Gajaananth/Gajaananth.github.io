import math
import os
import sys
import bpy
import bmesh
from mathutils import Matrix, Vector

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


def make_multi_mat_mesh(name: str, bm, materials: list, col, smooth=True):
    mesh = bpy.data.meshes.new(name)
    for m in materials:
        mesh.materials.append(m)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    from citadel_materials import link_to_collection, set_smooth_by_angle

    link_to_collection(obj, col)
    if smooth:
        set_smooth_by_angle(obj, 34)
    return obj


def build_machined_ring(
    name: str,
    radius: float,
    width: float,
    thickness: float,
    segments: int,
    clamp_count: int,
    notch_count: int,
    bevel_segments: int,
    mats: dict,
    col,
    is_high: bool,
    outer_mat_key: str = "silver",
):
    """
    Builds a thick, layered machinery ring with built-in chamfered edges,
    dual inset panel grooves along faces and outer rim, radial clamp blocks,
    and fine engraved index notches.
    """
    bm = bmesh.new()
    # Material slots: 0 = main metal, 1 = recess (dark channel), 2 = slate clamps, 3 = obsidian trim
    mat_list = [mats[outer_mat_key], mats["recess"], mats["slate"], mats["obsidian"]]

    r_in = radius - width * 0.5
    r_out = radius + width * 0.5
    hz = thickness * 0.5

    if is_high:
        # 16-point stepped cross-section: chamfered outer corners + recessed grooves on front, back, outer rim
        gw = width * 0.19
        gd = thickness * 0.14
        og_h = thickness * 0.24
        og_d = width * 0.11
        r_g1 = radius - gw
        r_g2 = radius + gw
        ch = min(width, thickness) * 0.10

        profile = [
            # Inner bore (ccw in R-Z plane)
            (r_in, -hz * 0.72, 2),
            (r_in + ch, -hz, 0),
            # Bottom face left rail -> groove -> right rail
            (r_g1, -hz, 0),
            (r_g1 + ch * 0.4, -hz + gd, 1),
            (r_g2 - ch * 0.4, -hz + gd, 1),
            (r_g2, -hz, 0),
            # Outer bottom shoulder -> outer rim recessed channel -> outer top shoulder
            (r_out - ch, -hz, 0),
            (r_out, -hz * 0.72, 0),
            (r_out, -og_h, 0),
            (r_out - og_d, -og_h * 0.75, 1),
            (r_out - og_d, og_h * 0.75, 1),
            (r_out, og_h, 0),
            (r_out, hz * 0.72, 0),
            (r_out - ch, hz, 0),
            # Top face right rail -> groove -> left rail
            (r_g2, hz, 0),
            (r_g2 - ch * 0.4, hz - gd, 1),
            (r_g1 + ch * 0.4, hz - gd, 1),
            (r_g1, hz, 0),
            (r_in + ch, hz, 0),
            (r_in, hz * 0.72, 2),
        ]
    else:
        # Clean 10-point chamfered + face-grooved profile for LOW LOD (<6k total)
        gw = width * 0.17
        gd = thickness * 0.12
        ch = min(width, thickness) * 0.11
        r_g1 = radius - gw
        r_g2 = radius + gw
        profile = [
            (r_in, -hz * 0.72, 2),
            (r_in + ch, -hz, 0),
            (r_g1, -hz, 1),
            (r_g2, -hz + gd, 0),
            (r_out, -hz * 0.65, 0),
            (r_out, hz * 0.65, 0),
            (r_g2, hz - gd, 0),
            (r_g1, hz, 1),
            (r_in + ch, hz, 0),
            (r_in, hz * 0.72, 2),
        ]

    n_prof = len(profile)
    loops = []
    for i in range(segments):
        ang = (i / segments) * math.pi * 2
        ca, sa = math.cos(ang), math.sin(ang)
        ring_v = [bm.verts.new((r * ca, r * sa, z)) for (r, z, _) in profile]
        loops.append(ring_v)

    for i in range(segments):
        a = loops[i]
        b = loops[(i + 1) % segments]
        for j in range(n_prof):
            jn = (j + 1) % n_prof
            f = bm.faces.new((a[j], b[j], b[jn], a[jn]))
            f.material_index = profile[j][2]

    # Small machined clamp blocks where counter-rotating axes cross
    for c in range(clamp_count):
        ang = (c / clamp_count) * math.pi * 2
        rot = Matrix.Rotation(ang, 4, "Z")
        arc_len = max(width * 0.85, 0.18)

        # C-clamp slate saddle straddling the ring width and thickness
        ret_body = bmesh.ops.create_cube(
            bm,
            size=1.0,
            matrix=rot @ Matrix.Translation((radius, 0, 0)) @ Matrix.Diagonal((width * 1.18, arc_len, thickness * 1.32, 1.0)),
        )
        for v in ret_body["verts"]:
            for f in v.link_faces:
                f.material_index = 2

        # Outer clamp retaining strap & hex fastener heads on front/back
        ret_strap = bmesh.ops.create_cube(
            bm,
            size=1.0,
            matrix=rot @ Matrix.Translation((r_out + width * 0.08, 0, 0)) @ Matrix.Diagonal((width * 0.22, arc_len * 0.74, thickness * 1.44, 1.0)),
        )
        for v in ret_strap["verts"]:
            for f in v.link_faces:
                f.material_index = 0

        if is_high:
            for sz in (-1.0, 1.0):
                for sr in (-0.30, 0.30):
                    ret_bolt = bmesh.ops.create_cone(
                        bm,
                        cap_ends=True,
                        cap_tris=False,
                        segments=6,
                        radius1=width * 0.09,
                        radius2=width * 0.09,
                        depth=thickness * 0.22,
                        matrix=rot @ Matrix.Translation((radius + sr * width, 0, sz * (thickness * 0.72))),
                    )
                    for v in ret_bolt["verts"]:
                        for f in v.link_faces:
                            f.material_index = 0

    # Fine outer radial index teeth / ticks between clamp blocks
    for k in range(notch_count):
        ang = (k / notch_count) * math.pi * 2 + (math.pi / notch_count) * 0.5
        if any(abs(((ang - (c / clamp_count) * math.pi * 2 + math.pi) % (math.pi * 2)) - math.pi) < 0.16 for c in range(max(1, clamp_count))):
            continue
        is_major = k % 2 == 0
        lug_r = width * (0.24 if is_major else 0.15)
        lug_w = width * (0.22 if is_major else 0.13)
        lug_h = thickness * (0.96 if is_major else 0.62)
        m = (
            Matrix.Rotation(ang, 4, "Z")
            @ Matrix.Translation((r_out + lug_r * 0.32, 0, 0))
            @ Matrix.Diagonal((lug_r, lug_w, lug_h, 1.0))
        )
        ret_tick = bmesh.ops.create_cube(bm, size=1.0, matrix=m)
        for v in ret_tick["verts"]:
            for f in v.link_faces:
                f.material_index = 0

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = make_multi_mat_mesh(name, bm, mat_list, col, smooth=True)
    if bevel_segments > 0:
        add_bevel(obj, width=min(width, thickness) * 0.055, segments=bevel_segments)
    return obj


def build_chiseled_heart(is_high: bool, mats: dict, col):
    """
    2x larger (~1.7m tall) faceted chiseled obsidian crystal with 18 clear flat planes
    separated by recessed diagonal channels exposing a saturated electric-blue inner core.
    Never forms a vertical/horizontal cross.
    """
    # 1. Closed 18-plane staggered quartz-crystal core & outer beveled obsidian armor plates
    # (6 upper crown facets + 6 twisted diagonal equatorial facets + 6 lower spire facets = 18 crystal planes)
    bm_base = bmesh.new()
    sides = 6
    z_apex = 1.05
    z_shoulder = 0.42
    r_shoulder = 0.74

    v_top = bm_base.verts.new((0, 0, z_apex))
    v_bot = bm_base.verts.new((0, 0, -z_apex))

    ring_top = []
    ring_bot = []
    twist = math.radians(18)
    for i in range(sides):
        a0 = (i / sides) * math.pi * 2
        a1 = a0 + twist
        r_var = r_shoulder * (1.0 + 0.06 * ((i % 2) * 2 - 1))
        ring_top.append(bm_base.verts.new((r_var * math.cos(a0), r_var * math.sin(a0), z_shoulder)))
        ring_bot.append(bm_base.verts.new((r_var * math.cos(a1), r_var * math.sin(a1), -z_shoulder)))

    for i in range(sides):
        inext = (i + 1) % sides
        bm_base.faces.new((v_top, ring_top[i], ring_top[inext]))
        bm_base.faces.new((ring_top[i], ring_bot[i], ring_bot[inext], ring_top[inext]))
        bm_base.faces.new((ring_bot[inext], ring_bot[i], v_bot))

    bmesh.ops.recalc_face_normals(bm_base, faces=bm_base.faces)

    # Inner conformal electric-blue glow crystal matching exact crystal silhouette, recessed beneath gaps
    bm_glow = bm_base.copy()
    for v in bm_glow.verts:
        v.co *= 0.945
    make_mesh_object("Core_Heart_Glow", bm_glow, mats["heart_glow"], col, smooth=False)

    # Narrow hairline channels (~5% inset) so chiseled obsidian crystal planes dominate with glowing seams only
    bm_plates = bmesh.new()
    gap_shrink = 0.935
    plate_thick = 0.082
    for face in bm_base.faces:
        center = face.calc_center_median()
        normal = face.normal.normalized()
        pts_outer = [center + (v.co - center) * gap_shrink + normal * plate_thick for v in face.verts]
        pts_inner = [center + (v.co - center) * (gap_shrink * 0.96) - normal * 0.025 for v in face.verts]

        vo = [bm_plates.verts.new(p) for p in pts_outer]
        vi = [bm_plates.verts.new(p) for p in pts_inner]
        n = len(vo)
        bm_plates.faces.new(vo)
        bm_plates.faces.new(list(reversed(vi)))
        for k in range(n):
            kn = (k + 1) % n
            bm_plates.faces.new((vo[k], vi[k], vi[kn], vo[kn]))

    bm_base.free()
    bmesh.ops.recalc_face_normals(bm_plates, faces=bm_plates.faces)
    shell = make_mesh_object("Core_Heart_Shell", bm_plates, mats["obsidian"], col, smooth=False)
    add_bevel(shell, width=0.012, segments=1)
    return shell


def build_heart_cage(is_high: bool, mats: dict, col):
    """
    Slim inner 3-rib bracket cradle + polar retention sockets + inner gimbal bearing ring
    holding the chiseled heart physically in place inside Core_Ring_Inner.
    Uses 120-degree triad ribs (not 90-deg cross).
    """
    bm = bmesh.new()
    mat_list = [mats["silver"], mats["slate"]]

    # 1. Top & bottom polar cap sockets cradling the crystal tips
    for sz in (-1.0, 1.0):
        ret_cap = bmesh.ops.create_cone(
            bm,
            cap_ends=True,
            cap_tris=False,
            segments=12 if is_high else 6,
            radius1=0.19 if sz > 0 else 0.11,
            radius2=0.11 if sz > 0 else 0.19,
            depth=0.14,
            matrix=Matrix.Translation((0, 0, sz * 1.04)),
        )
        for v in ret_cap["verts"]:
            for f in v.link_faces:
                f.material_index = 1

    # 2. Inner gimbal bearing collar bridging cage to Core_Ring_Inner bore
    ring_seg = 48 if is_high else 24
    r_c1, r_c2, hz_c = 0.96, 1.03, 0.036
    c_verts = []
    for i in range(ring_seg):
        a = (i / ring_seg) * math.pi * 2
        ca, sa = math.cos(a), math.sin(a)
        c_verts.append((
            bm.verts.new((r_c1 * ca, r_c1 * sa, -hz_c)),
            bm.verts.new((r_c2 * ca, r_c2 * sa, -hz_c)),
            bm.verts.new((r_c2 * ca, r_c2 * sa, hz_c)),
            bm.verts.new((r_c1 * ca, r_c1 * sa, hz_c)),
        ))
    for i in range(ring_seg):
        a = c_verts[i]
        b = c_verts[(i + 1) % ring_seg]
        for q in ((a[0], b[0], b[1], a[1]), (a[1], b[1], b[2], a[2]), (a[2], b[2], b[3], a[3]), (a[3], b[3], b[0], a[0])):
            f = bm.faces.new(q)
            f.material_index = 0

    # 3. Three curved cradle ribs (120 deg spacing) arching from bottom polar cap -> equator clamp -> top polar cap
    rib_steps = 12 if is_high else 6
    for arm in range(3):
        ang = (arm / 3.0) * math.pi * 2 + math.radians(20)
        rot = Matrix.Rotation(ang, 4, "Z")

        # Arch curve points in R-Z plane
        pts = []
        for s in range(rib_steps + 1):
            t = -1.0 + 2.0 * (s / rib_steps)  # -1 bottom .. +1 top
            z = t * 1.04
            r = 0.14 + (1.0 - t * t) * 0.84
            pts.append(Vector((r, 0, z)))

        for s in range(rib_steps):
            p0, p1 = pts[s], pts[s + 1]
            mid = (p0 + p1) * 0.5
            seg_vec = p1 - p0
            seg_len = seg_vec.length
            tilt = math.atan2(seg_vec.x, seg_vec.z)
            m = rot @ Matrix.Translation(mid) @ Matrix.Rotation(tilt, 4, "Y") @ Matrix.Diagonal((0.048, 0.056, seg_len * 1.08, 1.0))
            ret_rib = bmesh.ops.create_cube(bm, size=1.0, matrix=m)
            for v in ret_rib["verts"]:
                for f in v.link_faces:
                    f.material_index = 0

        # Mid-clamp retention block gripping waist & outer collar pin
        ret_pin = bmesh.ops.create_cube(
            bm,
            size=1.0,
            matrix=rot @ Matrix.Translation((0.91, 0, 0)) @ Matrix.Diagonal((0.18, 0.11, 0.14, 1.0)),
        )
        for v in ret_pin["verts"]:
            for f in v.link_faces:
                f.material_index = 1

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    cage = make_multi_mat_mesh("Core_Heart_Cage", bm, mat_list, col, smooth=True)
    if is_high:
        add_bevel(cage, width=0.008, segments=1)
    return cage


def build_core_lod(lod: str, mats: dict):
    is_high = lod == "high"
    col_name = f"Core_{lod}"
    col = ensure_collection(col_name)

    bevel_seg = 1 if is_high else 0
    ring_seg = 44 if is_high else 24

    # 1. Larger faceted obsidian chiseled crystal + slim 3-rib cradle cage
    heart_shell = build_chiseled_heart(is_high, mats, col)
    cage = build_heart_cage(is_high, mats, col)

    # 2. Three thick, layered brushed-silver rings with inset grooves, clamp blocks & distinct widths
    ring_inner = build_machined_ring(
        "Core_Ring_Inner",
        radius=1.22,
        width=0.23,
        thickness=0.145,
        segments=ring_seg,
        clamp_count=4,
        notch_count=16 if is_high else 8,
        bevel_segments=bevel_seg,
        mats=mats,
        col=col,
        is_high=is_high,
    )
    ring_inner.rotation_euler = (math.radians(32), math.radians(-18), 0)

    ring_mid = build_machined_ring(
        "Core_Ring_Mid",
        radius=1.74,
        width=0.31,
        thickness=0.175,
        segments=ring_seg + (8 if is_high else 4),
        clamp_count=4,
        notch_count=20 if is_high else 8,
        bevel_segments=bevel_seg,
        mats=mats,
        col=col,
        is_high=is_high,
    )
    ring_mid.rotation_euler = (math.radians(-26), math.radians(40), math.radians(14))

    ring_outer = build_machined_ring(
        "Core_Ring_Outer",
        radius=2.24,
        width=0.20,
        thickness=0.135,
        segments=ring_seg + (12 if is_high else 4),
        clamp_count=4,
        notch_count=24 if is_high else 8,
        bevel_segments=bevel_seg,
        mats=mats,
        col=col,
        is_high=is_high,
    )
    ring_outer.rotation_euler = (math.radians(58), math.radians(16), math.radians(-24))

    # 3. Thin outer orbital horizon ring with fine index notches & crossing clamp lugs
    orbital = build_machined_ring(
        "Core_Orbital_Notched",
        radius=2.66,
        width=0.105,
        thickness=0.078,
        segments=ring_seg + (16 if is_high else 8),
        clamp_count=4,
        notch_count=24 if is_high else 12,
        bevel_segments=0,
        mats=mats,
        col=col,
        is_high=is_high,
        outer_mat_key="obsidian",
    )
    orbital.rotation_euler = (math.radians(14), math.radians(-24), math.radians(8))

    bake_vertex_ao([heart_shell, cage, ring_inner, ring_mid, ring_outer, orbital])
    return col_name


def main():
    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_core_lod("high", mats), "core-high.glb")

    reset_scene()
    mats = create_citadel_materials()
    export_draco_glb(build_core_lod("low", mats), "core-low.glb")


if __name__ == "__main__":
    main()
