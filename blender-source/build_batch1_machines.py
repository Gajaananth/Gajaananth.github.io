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
from build_batch1_arch import make_mat_list
from build_core import build_machined_ring


def build_vault_forge(lod: str, mats: dict):
    """Vault Forge: stepped plinth + ribbed data column + twin counter-rotating ledger rings."""
    is_high = lod == "high"
    cname = f"Machine_VaultForge_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bevel_seg = 1 if is_high else 0
    ring_seg = 36 if is_high else 18

    # Base plinth & ribbed central data column
    bm = bmesh.new()
    add_cyl(bm, 8, 1.05, 0.94, 0.24, Matrix.Translation((0, 0, 0.12)), 0)
    add_cyl(bm, 8, 0.86, 0.80, 0.08, Matrix.Translation((0, 0, 0.28)), 1)
    add_cyl(bm, 12 if is_high else 8, 0.34, 0.28, 1.38, Matrix.Translation((0, 0, 0.98)), 2)
    for rz in (0.65, 1.05, 1.45):
        add_cyl(bm, 12 if is_high else 8, 0.42, 0.42, 0.07, Matrix.Translation((0, 0, rz)), 1)
    add_cyl(bm, 12 if is_high else 8, 0.30, 0.30, 0.03, Matrix.Translation((0, 0, 1.66)), 4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    col_obj = make_multi_mat_mesh("VaultForge_Column", bm, ml, col, smooth=True)
    if bevel_seg > 0:
        add_bevel(col_obj, 0.012, bevel_seg)

    # Twin counter-rotating ledger rings sharing Core's grooved metallic style
    ring_outer = build_machined_ring(
        "VaultForge_Ring_Outer",
        radius=0.92,
        width=0.14,
        thickness=0.09,
        segments=ring_seg,
        clamp_count=4,
        notch_count=12 if is_high else 6,
        bevel_segments=bevel_seg,
        mats=mats,
        col=col,
        is_high=is_high,
    )
    ring_outer.location = (0, 0, 1.05)
    ring_outer.rotation_euler = (math.radians(22), 0, 0)

    ring_inner = build_machined_ring(
        "VaultForge_Ring_Inner",
        radius=0.68,
        width=0.11,
        thickness=0.075,
        segments=max(16, ring_seg - 6),
        clamp_count=2,
        notch_count=8 if is_high else 4,
        bevel_segments=bevel_seg,
        mats=mats,
        col=col,
        is_high=is_high,
    )
    ring_inner.location = (0, 0, 1.05)
    ring_inner.rotation_euler = (math.radians(-26), math.radians(18), 0)

    root = make_empty("Machine_VaultForge", (0, 0, 0), col)
    for o in (col_obj, ring_outer, ring_inner):
        o.parent = root
    make_empty("Socket_Payload", (0, 0, 1.72), col, parent=root)

    bake_vertex_ao([col_obj, ring_outer, ring_inner])
    return cname, root, count_collection_tris(cname)


def build_neural_core_machine(lod: str, mats: dict):
    """Neural Core machine: containment plinth + triple concentric silver rings + central tri-band prism."""
    is_high = lod == "high"
    cname = f"Machine_NeuralCore_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bevel_seg = 1 if is_high else 0
    ring_seg = 36 if is_high else 18

    # Containment tripod base
    bm_base = bmesh.new()
    add_cyl(bm_base, 8, 1.02, 0.90, 0.22, Matrix.Translation((0, 0, 0.11)), 0)
    add_cyl(bm_base, 8, 0.82, 0.78, 0.04, Matrix.Translation((0, 0, 0.23)), 4, cap_ends=False)
    for k in range(3):
        a = (k / 3) * math.pi * 2
        rot = Matrix.Rotation(a, 4, "Z")
        add_box(bm_base, rot @ Matrix.Translation((0.68, 0, 0.62)) @ Matrix.Rotation(math.radians(-16), 4, "Y") @ Matrix.Diagonal((0.12, 0.16, 0.92, 1.0)), 2)
    bmesh.ops.recalc_face_normals(bm_base, faces=bm_base.faces)
    base_obj = make_multi_mat_mesh("NeuralCore_Cradle", bm_base, ml, col, smooth=False)
    if bevel_seg > 0:
        add_bevel(base_obj, 0.012, bevel_seg)

    # Central faceted obsidian & blue-core prism
    bm_prism = bmesh.new()
    bmesh.ops.create_icosphere(bm_prism, subdivisions=1 if is_high else 0, radius=0.34)
    for v in bm_prism.verts:
        v.co.z *= 1.45
    for f in bm_prism.faces:
        f.material_index = 5 if abs(f.calc_center_median().z) < 0.14 else 0
    bmesh.ops.recalc_face_normals(bm_prism, faces=bm_prism.faces)
    prism = make_multi_mat_mesh("NeuralCore_Prism", bm_prism, ml, col, smooth=False)
    prism.location = (0, 0, 1.15)

    rings = []
    specs = [
        ("NeuralCore_Ring_A", 0.62, 0.09, 0.06, (math.radians(34), math.radians(-18), 0)),
        ("NeuralCore_Ring_B", 0.84, 0.11, 0.07, (math.radians(-28), math.radians(38), 0)),
        ("NeuralCore_Ring_C", 1.04, 0.08, 0.055, (math.radians(62), math.radians(12), math.radians(-20))),
    ]
    for rname, rad, w, t, rot in specs:
        ro = build_machined_ring(
            rname,
            radius=rad,
            width=w,
            thickness=t,
            segments=ring_seg,
            clamp_count=2,
            notch_count=8 if is_high else 4,
            bevel_segments=bevel_seg,
            mats=mats,
            col=col,
            is_high=is_high,
        )
        ro.location = (0, 0, 1.15)
        ro.rotation_euler = rot
        rings.append(ro)

    root = make_empty("Machine_NeuralCore", (0, 0, 0), col)
    for o in (base_obj, prism, *rings):
        o.parent = root
    make_empty("Socket_Payload", (0, 0, 1.88), col, parent=root)

    bake_vertex_ao([base_obj, prism, *rings])
    return cname, root, count_collection_tris(cname)


def build_drone_relay(lod: str, mats: dict):
    """Drone Swarm Relay beacon pad + socket for payload prop."""
    is_high = lod == "high"
    cname = f"Machine_DroneRelay_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    seg = 24 if is_high else 12
    bevel_seg = 1 if is_high else 0

    bm = bmesh.new()
    add_cyl(bm, seg, 1.15, 1.02, 0.18, Matrix.Translation((0, 0, 0.09)), 0)
    add_cyl(bm, seg, 0.90, 0.88, 0.06, Matrix.Translation((0, 0, 0.20)), 1)
    add_cyl(bm, seg, 0.42, 0.34, 0.12, Matrix.Translation((0, 0, 0.28)), 2)
    # 3 perimeter emitter fins matching 3-drone formation
    for k in range(3):
        a = (k / 3) * math.pi * 2
        rot = Matrix.Rotation(a, 4, "Z")
        add_box(bm, rot @ Matrix.Translation((0.86, 0, 0.25)) @ Matrix.Diagonal((0.26, 0.14, 0.14, 1.0)), 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    pad = make_multi_mat_mesh("Relay_Pad", bm, ml, col, smooth=True)
    if bevel_seg > 0:
        add_bevel(pad, 0.01, bevel_seg)

    bm_seam = bmesh.new()
    add_cyl(bm_seam, seg, 0.78, 0.78, 0.03, Matrix.Translation((0, 0, 0.23)), 4, cap_ends=False)
    make_multi_mat_mesh("Relay_Pad_Seam", bm_seam, ml, col, smooth=True)

    root = make_empty("Machine_DroneRelay", (0, 0, 0), col)
    for o in list(col.objects):
        if o != root and o.parent is None:
            o.parent = root
    make_empty("Socket_Payload", (0, 0, 0.35), col, parent=root)

    bake_vertex_ao([pad])
    return cname, root, count_collection_tris(cname)


def build_foundry_drone(lod: str, mats: dict):
    """ONE sleek modular Foundry Swarm Drone ready for x3 instancing in R3F."""
    is_high = lod == "high"
    cname = f"Machine_FoundryDrone_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bevel_seg = 1 if is_high else 0

    bm = bmesh.new()
    # Sleek tapered obsidian hull + upper brushed-silver dorsal shroud
    add_box(bm, Matrix.Diagonal((0.36, 0.46, 0.13, 1.0)), 0)
    add_box(bm, Matrix.Translation((0, 0.04, 0.08)) @ Matrix.Diagonal((0.24, 0.34, 0.06, 1.0)), 1)
    # Twin side thruster pods / swept winglets
    for sx in (-1.0, 1.0):
        add_box(bm, Matrix.Translation((sx * 0.26, -0.02, 0.02)) @ Matrix.Rotation(sx * -0.22, 4, "Y") @ Matrix.Diagonal((0.18, 0.24, 0.05, 1.0)), 1)
        add_cyl(bm, 10 if is_high else 6, 0.09, 0.09, 0.08, Matrix.Translation((sx * 0.32, -0.02, 0.03)), 2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    chassis = make_multi_mat_mesh("Drone_Chassis", bm, ml, col, smooth=True)
    if bevel_seg > 0:
        add_bevel(chassis, 0.008, bevel_seg)

    bm_opt = bmesh.new()
    add_cyl(bm_opt, 10 if is_high else 6, 0.065, 0.045, 0.06, Matrix.Translation((0, 0.14, -0.07)), 4)
    add_box(bm_opt, Matrix.Translation((0, 0.22, 0.01)) @ Matrix.Diagonal((0.18, 0.03, 0.03, 1.0)), 4)
    optic = make_multi_mat_mesh("Drone_Optic", bm_opt, ml, col, smooth=True)

    root = make_empty("Machine_FoundryDrone", (0, 0, 0), col)
    chassis.parent = root
    optic.parent = root
    bake_vertex_ao([chassis])
    return cname, root, count_collection_tris(cname)


def build_signal_conveyor(lod: str, mats: dict):
    """Signal Conveyor: twin brushed-silver rails + illuminated transfer arches + sliding carriage shuttle."""
    is_high = lod == "high"
    cname = f"Machine_SignalConveyor_{lod}"
    col = ensure_collection(cname)
    ml = make_mat_list(mats)
    bevel_seg = 1 if is_high else 0

    bm_bed = bmesh.new()
    # Heavy sleeper bed + twin brushed-silver rails along X
    add_box(bm_bed, Matrix.Translation((0, 0, 0.10)) @ Matrix.Diagonal((2.40, 0.90, 0.18, 1.0)), 0)
    for sy in (-0.30, 0.30):
        add_box(bm_bed, Matrix.Translation((0, sy, 0.24)) @ Matrix.Diagonal((2.32, 0.11, 0.10, 1.0)), 1)
    # Cross sleepers
    for kx in (-0.95, -0.35, 0.35, 0.95):
        add_box(bm_bed, Matrix.Translation((kx, 0, 0.20)) @ Matrix.Diagonal((0.12, 0.78, 0.06, 1.0)), 2)
    # End transfer arch portals
    for sx in (-0.92, 0.92):
        for sy in (-0.42, 0.42):
            add_box(bm_bed, Matrix.Translation((sx, sy, 0.62)) @ Matrix.Diagonal((0.14, 0.12, 0.88, 1.0)), 2)
        add_box(bm_bed, Matrix.Translation((sx, 0, 1.08)) @ Matrix.Diagonal((0.16, 0.98, 0.14, 1.0)), 1)
        add_box(bm_bed, Matrix.Translation((sx, 0, 0.98)) @ Matrix.Diagonal((0.06, 0.78, 0.04, 1.0)), 4)
    bmesh.ops.recalc_face_normals(bm_bed, faces=bm_bed.faces)
    bed = make_multi_mat_mesh("Conveyor_Rails", bm_bed, ml, col, smooth=False)
    if bevel_seg > 0:
        add_bevel(bed, 0.01, bevel_seg)

    # Sliding animatable carriage shuttle + payload socket
    bm_shuttle = bmesh.new()
    add_box(bm_shuttle, Matrix.Translation((0, 0, 0.34)) @ Matrix.Diagonal((0.56, 0.68, 0.14, 1.0)), 1)
    add_box(bm_shuttle, Matrix.Translation((0, 0.345, 0.34)) @ Matrix.Diagonal((0.36, 0.03, 0.04, 1.0)), 4)
    add_box(bm_shuttle, Matrix.Translation((0, -0.345, 0.34)) @ Matrix.Diagonal((0.36, 0.03, 0.04, 1.0)), 4)
    bmesh.ops.recalc_face_normals(bm_shuttle, faces=bm_shuttle.faces)
    shuttle = make_multi_mat_mesh("Conveyor_Shuttle", bm_shuttle, ml, col, smooth=False)
    if bevel_seg > 0:
        add_bevel(shuttle, 0.008, bevel_seg)

    root = make_empty("Machine_SignalConveyor", (0, 0, 0), col)
    bed.parent = root
    shuttle.parent = root
    make_empty("Socket_Payload", (0, 0, 0.42), col, parent=shuttle)

    bake_vertex_ao([bed, shuttle])
    return cname, root, count_collection_tris(cname)
