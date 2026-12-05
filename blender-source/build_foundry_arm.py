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
    link_to_collection,
    set_smooth_by_angle,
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


def make_multi_mat_mesh(name: str, bm, materials: list, col, smooth=True):
    mesh = bpy.data.meshes.new(name)
    for m in materials:
        mesh.materials.append(m)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    link_to_collection(obj, col)
    if smooth:
        set_smooth_by_angle(obj, 34)
    return obj


def add_box(bm, matrix, mat_index=0):
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=matrix)
    for v in ret["verts"]:
        for f in v.link_faces:
            f.material_index = mat_index
    return ret


def add_cyl(bm, segments, r1, r2, depth, matrix, mat_index=0, cap_ends=True):
    ret = bmesh.ops.create_cone(
        bm,
        cap_ends=cap_ends,
        cap_tris=False,
        segments=segments,
        radius1=r1,
        radius2=r2,
        depth=depth,
        matrix=matrix,
    )
    for v in ret["verts"]:
        for f in v.link_faces:
            f.material_index = mat_index
    return ret


def add_conduit_tube(bm, points, radius, sides, mat_index=0):
    """Sweeps a closed tubular cable conduit smoothly along a polyline."""
    rings = []
    n_pts = len(points)
    for idx, pt in enumerate(points):
        if idx == 0:
            tangent = (points[1] - points[0]).normalized()
        elif idx == n_pts - 1:
            tangent = (points[-1] - points[-2]).normalized()
        else:
            tangent = (points[idx + 1] - points[idx - 1]).normalized()
        up = Vector((1, 0, 0)) if abs(tangent.x) < 0.85 else Vector((0, 1, 0))
        binorm = tangent.cross(up).normalized()
        norm = binorm.cross(tangent).normalized()

        ring = []
        for s in range(sides):
            ang = (s / sides) * math.pi * 2
            offset = (binorm * math.cos(ang) + norm * math.sin(ang)) * radius
            ring.append(bm.verts.new(pt + offset))
        rings.append(ring)

    for i in range(n_pts - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(sides):
            sn = (s + 1) % sides
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.material_index = mat_index


def add_bolt_ring(bm, center_x, radius_pos, count, bolt_r, bolt_depth, mat_index=1):
    """Adds radial hex bolt heads around both X-facing cheeks of a joint drum."""
    for sx in (-1.0, 1.0):
        for k in range(count):
            ang = (k / count) * math.pi * 2
            y = math.cos(ang) * radius_pos
            z = math.sin(ang) * radius_pos
            m = Matrix.Translation((sx * center_x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, "Y")
            add_cyl(bm, 6, bolt_r, bolt_r * 0.88, bolt_depth, m, mat_index=mat_index)


def build_foundry_arm_lod(lod: str, mats: dict):
    """
    Upgraded Foundry Machine (HIGH ~8-12k tris, LOW <3k tris):
    - Layered obsidian/slate/silver plinth preserving its crisp blue seam
    - Separate named joints: Joint_Base -> Joint_Shoulder -> Joint_Elbow -> Socket_Payload
    - Brushed-silver booms with thicker lower segment, recessed panel-line grooves,
      chamfered bolted joint housings, hydraulic pistons at shoulder & elbow,
      armored cable conduits, and thin blue joint rim lines for dark-scene contrast.
    """
    is_high = lod == "high"
    col_name = f"FoundryArm_{lod}"
    col = ensure_collection(col_name)

    bevel_seg = 1 if is_high else 0
    cyl_seg = 20 if is_high else 10
    tube_sides = 8 if is_high else 5
    bolt_count = 8 if is_high else 6
    mat_list = [mats["silver"], mats["slate"], mats["recess"], mats["obsidian"], mats["blue_glow"]]

    # 1. Layered Plinth (obsidian lower foundation -> recessed groove -> blue seam -> silver collar -> bolted lugs)
    bm_plinth = bmesh.new()
    # Base heavy octagonal pedestal
    add_cyl(bm_plinth, 8, 1.34, 1.24, 0.24, Matrix.Translation((0, 0, 0.12)), mat_index=3)
    # Recessed slate tier above seam
    add_cyl(bm_plinth, 8, 1.18, 1.12, 0.10, Matrix.Translation((0, 0, 0.29)), mat_index=1)
    # Chamfered brushed-silver top collar flange
    add_cyl(bm_plinth, 8, 1.08, 0.96, 0.08, Matrix.Translation((0, 0, 0.38)), mat_index=0)
    # Perimeter bolted tie-down blocks
    for i in range(8):
        ang = (i / 8) * math.pi * 2 + math.pi / 8
        rot = Matrix.Rotation(ang, 4, "Z")
        add_box(bm_plinth, rot @ Matrix.Translation((1.16, 0, 0.24)) @ Matrix.Diagonal((0.18, 0.14, 0.14, 1.0)), mat_index=1)
        if is_high:
            add_cyl(bm_plinth, 6, 0.032, 0.032, 0.05, rot @ Matrix.Translation((1.17, 0, 0.32)), mat_index=0)
    bmesh.ops.recalc_face_normals(bm_plinth, faces=bm_plinth.faces)
    plinth = make_multi_mat_mesh("Arm_Plinth", bm_plinth, mat_list, col, smooth=False)
    add_bevel(plinth, width=0.016, segments=bevel_seg) if bevel_seg > 0 else None

    # Crisp Plinth Electric-Blue Seam Ring
    bm_seam = bmesh.new()
    add_cyl(bm_seam, 16 if is_high else 8, 1.22, 1.22, 0.032, Matrix.Translation((0, 0, 0.24)), mat_index=0, cap_ends=False)
    bmesh.ops.recalc_face_normals(bm_seam, faces=bm_seam.faces)
    make_mesh_object("Arm_Plinth_Seam", bm_seam, mats["blue_glow"], col, smooth=True)

    # 2. Joint_Base: Rotary Turret + Thin Emissive Blue Line + Bolted Clevis Yokes
    joint_base = make_empty("Joint_Base", (0, 0, 0.42), col)

    bm_turret = bmesh.new()
    # Turntable drum
    add_cyl(bm_turret, cyl_seg, 0.56, 0.50, 0.20, Matrix.Translation((0, 0, 0.10)), mat_index=0)
    # Thin emissive blue joint indicator ring right at rotary base collar
    add_cyl(bm_turret, cyl_seg, 0.57, 0.57, 0.024, Matrix.Translation((0, 0, 0.045)), mat_index=4, cap_ends=False)
    # Dark slate pedestal neck
    add_cyl(bm_turret, cyl_seg, 0.46, 0.42, 0.12, Matrix.Translation((0, 0, 0.25)), mat_index=1)
    # Twin chamfered clevis cheek towers holding the shoulder axle
    for sx in (-1.0, 1.0):
        add_box(bm_turret, Matrix.Translation((sx * 0.27, 0, 0.42)) @ Matrix.Diagonal((0.14, 0.42, 0.40, 1.0)), mat_index=0)
        add_box(bm_turret, Matrix.Translation((sx * 0.34, 0, 0.42)) @ Matrix.Diagonal((0.04, 0.30, 0.28, 1.0)), mat_index=1)
    # Rear counterweight housing & shoulder piston lower lug
    add_box(bm_turret, Matrix.Translation((0, -0.32, 0.28)) @ Matrix.Diagonal((0.40, 0.28, 0.22, 1.0)), mat_index=3)
    if is_high:
        for k in range(8):
            ang = (k / 8) * math.pi * 2
            add_cyl(bm_turret, 6, 0.022, 0.022, 0.03, Matrix.Translation((0.48 * math.cos(ang), 0.48 * math.sin(ang), 0.20)), mat_index=0)
    bmesh.ops.recalc_face_normals(bm_turret, faces=bm_turret.faces)
    turret = make_multi_mat_mesh("Arm_Turret", bm_turret, mat_list, col, smooth=True)
    turret.parent = joint_base
    if bevel_seg > 0:
        add_bevel(turret, width=0.014, segments=bevel_seg)

    # 3. Joint_Shoulder: Chamfered Bolted Housing + Thicker Lower Brushed-Silver Boom + Piston + Conduits
    joint_shoulder = make_empty("Joint_Shoulder", (0, 0, 0.50), col, parent=joint_base)

    bm_lower = bmesh.new()
    rot_x_axis = Matrix.Rotation(math.pi / 2, 4, "Y")
    # Chamfered shoulder drum housing + end bearing caps + visible bolts + thin blue joint rim lines
    add_cyl(bm_lower, cyl_seg, 0.28, 0.28, 0.48, rot_x_axis, mat_index=1)
    add_cyl(bm_lower, cyl_seg, 0.25, 0.25, 0.72, rot_x_axis, mat_index=0)
    for sx in (-1.0, 1.0):
        # Outer cap & chamfered hub
        add_cyl(bm_lower, cyl_seg, 0.20, 0.16, 0.07, Matrix.Translation((sx * 0.39, 0, 0)) @ rot_x_axis, mat_index=1)
        # Thin emissive blue joint ring on each shoulder drum cheek
        add_cyl(bm_lower, cyl_seg, 0.256, 0.256, 0.022, Matrix.Translation((sx * 0.355, 0, 0)) @ rot_x_axis, mat_index=4, cap_ends=False)
    add_bolt_ring(bm_lower, center_x=0.43, radius_pos=0.135, count=bolt_count, bolt_r=0.025, bolt_depth=0.032, mat_index=0)

    # Thicker forged brushed-silver lower segment boom (height 1.22 along local Z)
    add_box(bm_lower, Matrix.Translation((0, 0, 0.62)) @ Matrix.Diagonal((0.36, 0.38, 1.18, 1.0)), mat_index=0)
    # Recessed dark panel-line grooves milled down front, back, and both outer cheeks
    add_box(bm_lower, Matrix.Translation((0, 0.192, 0.62)) @ Matrix.Diagonal((0.11, 0.024, 0.92, 1.0)), mat_index=2)
    add_box(bm_lower, Matrix.Translation((0, -0.192, 0.62)) @ Matrix.Diagonal((0.11, 0.024, 0.92, 1.0)), mat_index=2)
    for sx in (-1.0, 1.0):
        # Side lightening groove pocket
        add_box(bm_lower, Matrix.Translation((sx * 0.184, 0, 0.62)) @ Matrix.Diagonal((0.024, 0.15, 0.88, 1.0)), mat_index=2)
        # Horizontal panel-line rib bands along lower boom
        for z_band in (0.34, 0.62, 0.90):
            add_box(bm_lower, Matrix.Translation((0, 0, z_band)) @ Matrix.Diagonal((0.39, 0.41, 0.055, 1.0)), mat_index=1)
            add_box(bm_lower, Matrix.Translation((sx * 0.196, 0, z_band)) @ Matrix.Diagonal((0.03, 0.32, 0.045, 1.0)), mat_index=0)

    # Hydraulic Piston at Shoulder (twin-actuated rear cylinder barrel + chrome rod spanning joint clevis -> mid-boom bracket)
    for sx in (-1.0, 1.0):
        p0 = Vector((sx * 0.22, -0.25, -0.06))
        p1 = Vector((sx * 0.22, -0.23, 0.72))
        mid = (p0 + p1) * 0.5
        dvec = p1 - p0
        # Bracket lugs at base & mid-boom
        add_box(bm_lower, Matrix.Translation((sx * 0.22, -0.22, -0.04)) @ Matrix.Diagonal((0.08, 0.12, 0.10, 1.0)), mat_index=1)
        add_box(bm_lower, Matrix.Translation((sx * 0.22, -0.21, 0.74)) @ Matrix.Diagonal((0.08, 0.12, 0.10, 1.0)), mat_index=1)
        # Cylinder barrel (lower) + silver sliding piston rod (upper)
        barrel_mid = p0 + dvec * 0.34
        rod_mid = p0 + dvec * 0.68
        add_cyl(bm_lower, 12 if is_high else 8, 0.056, 0.056, 0.46, Matrix.Translation(barrel_mid), mat_index=3)
        add_cyl(bm_lower, 12 if is_high else 8, 0.032, 0.032, 0.48, Matrix.Translation(rod_mid), mat_index=0)

    # Armored Cable Conduits running along lower boom flanks into elbow collar
    conduit_steps = 6 if is_high else 3
    for sx in (-1.0, 1.0):
        for lane_y in (-0.11, 0.11):
            pts = []
            for s in range(conduit_steps + 1):
                t = s / conduit_steps
                bow = math.sin(t * math.pi) * 0.045
                pts.append(Vector((sx * (0.21 + bow), lane_y, 0.14 + t * 0.96)))
            add_conduit_tube(bm_lower, pts, radius=0.025, sides=tube_sides, mat_index=2)

    bmesh.ops.recalc_face_normals(bm_lower, faces=bm_lower.faces)
    seg_lower = make_multi_mat_mesh("Arm_Segment_Lower", bm_lower, mat_list, col, smooth=True)
    seg_lower.parent = joint_shoulder
    if bevel_seg > 0:
        add_bevel(seg_lower, width=0.011, segments=bevel_seg)

    # 4. Joint_Elbow: Chamfered Bolted Elbow + Upper Brushed-Silver Forearm + Piston + Conduits + Socket
    joint_elbow = make_empty("Joint_Elbow", (0, 0, 1.24), col, parent=joint_shoulder)

    bm_upper = bmesh.new()
    # Chamfered elbow drum + end caps + visible radial hex bolts + thin blue joint rim lines
    add_cyl(bm_upper, cyl_seg, 0.22, 0.22, 0.44, rot_x_axis, mat_index=1)
    add_cyl(bm_upper, cyl_seg, 0.195, 0.195, 0.58, rot_x_axis, mat_index=0)
    for sx in (-1.0, 1.0):
        add_cyl(bm_upper, cyl_seg, 0.155, 0.125, 0.06, Matrix.Translation((sx * 0.31, 0, 0)) @ rot_x_axis, mat_index=1)
        add_cyl(bm_upper, cyl_seg, 0.20, 0.20, 0.020, Matrix.Translation((sx * 0.285, 0, 0)) @ rot_x_axis, mat_index=4, cap_ends=False)
    add_bolt_ring(bm_upper, center_x=0.345, radius_pos=0.105, count=bolt_count, bolt_r=0.020, bolt_depth=0.028, mat_index=0)

    # Brushed-silver tapered forearm boom
    add_box(bm_upper, Matrix.Translation((0, 0, 0.50)) @ Matrix.Diagonal((0.24, 0.26, 0.94, 1.0)), mat_index=0)
    # Recessed panel-line grooves along front/back/sides of upper segment
    add_box(bm_upper, Matrix.Translation((0, 0.132, 0.50)) @ Matrix.Diagonal((0.08, 0.020, 0.72, 1.0)), mat_index=2)
    add_box(bm_upper, Matrix.Translation((0, -0.132, 0.50)) @ Matrix.Diagonal((0.08, 0.020, 0.72, 1.0)), mat_index=2)
    for sx in (-1.0, 1.0):
        add_box(bm_upper, Matrix.Translation((sx * 0.122, 0, 0.50)) @ Matrix.Diagonal((0.020, 0.10, 0.70, 1.0)), mat_index=2)
    # Forearm clamping collars
    for z_collar in (0.30, 0.68):
        add_box(bm_upper, Matrix.Translation((0, 0, z_collar)) @ Matrix.Diagonal((0.27, 0.29, 0.048, 1.0)), mat_index=1)

    # Hydraulic Piston at Elbow (centered anterior/front actuator linking elbow lug to forearm collar)
    add_box(bm_upper, Matrix.Translation((0, 0.16, 0.08)) @ Matrix.Diagonal((0.09, 0.10, 0.08, 1.0)), mat_index=1)
    add_box(bm_upper, Matrix.Translation((0, 0.15, 0.68)) @ Matrix.Diagonal((0.09, 0.10, 0.08, 1.0)), mat_index=1)
    add_cyl(bm_upper, 12 if is_high else 8, 0.044, 0.044, 0.34, Matrix.Translation((0, 0.165, 0.26)), mat_index=3)
    add_cyl(bm_upper, 12 if is_high else 8, 0.025, 0.025, 0.36, Matrix.Translation((0, 0.165, 0.52)), mat_index=0)

    # Armored Cable Conduits along upper forearm flanks
    for sx in (-1.0, 1.0):
        pts = []
        for s in range(conduit_steps + 1):
            t = s / conduit_steps
            bow = math.sin(t * math.pi) * 0.036
            pts.append(Vector((sx * (0.145 + bow), -0.06, 0.10 + t * 0.78)))
        add_conduit_tube(bm_upper, pts, radius=0.020, sides=tube_sides, mat_index=2)

    # Wrist Socket Collar Assembly + thin emissive blue wrist ring + radial bolts
    add_cyl(bm_upper, cyl_seg, 0.21, 0.17, 0.12, Matrix.Translation((0, 0, 0.96)), mat_index=1)
    add_cyl(bm_upper, cyl_seg, 0.195, 0.195, 0.018, Matrix.Translation((0, 0, 1.01)), mat_index=4, cap_ends=False)
    add_cyl(bm_upper, cyl_seg, 0.17, 0.14, 0.07, Matrix.Translation((0, 0, 1.045)), mat_index=0)
    if is_high:
        for k in range(6):
            ang = (k / 6) * math.pi * 2
            add_cyl(bm_upper, 6, 0.016, 0.016, 0.025, Matrix.Translation((0.15 * math.cos(ang), 0.15 * math.sin(ang), 0.96)), mat_index=0)

    bmesh.ops.recalc_face_normals(bm_upper, faces=bm_upper.faces)
    seg_upper = make_multi_mat_mesh("Arm_Segment_Upper", bm_upper, mat_list, col, smooth=True)
    seg_upper.parent = joint_elbow
    if bevel_seg > 0:
        add_bevel(seg_upper, width=0.010, segments=bevel_seg)

    # Swappable payload socket empty at end-effector (compatible with prop-map-pin-ring)
    make_empty("Socket_Payload", (0, 0, 1.08), col, parent=joint_elbow)

    # Default resting pose in Blender (animated dynamically in R3F)
    joint_shoulder.rotation_euler = (math.radians(24), 0, 0)
    joint_elbow.rotation_euler = (math.radians(-62), 0, 0)

    bake_vertex_ao([plinth, turret, seg_lower, seg_upper])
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
    make_mesh_object("Prop_Ring_Glow", bm_glow, mats["blue_glow"], col, smooth=True)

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
