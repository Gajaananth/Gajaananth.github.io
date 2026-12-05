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


def _finish_prop(cname: str, root_name: str, bm, ml, col, bevel_w=0.006, is_high=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = make_multi_mat_mesh(f"{root_name}_Mesh", bm, ml, col, smooth=True)
    if is_high and bevel_w > 0:
        add_bevel(obj, bevel_w, 1)
    root = make_empty(root_name, (0, 0, 0), col)
    obj.parent = root
    bake_vertex_ao([obj])
    return cname, root, count_collection_tris(cname)


def build_prop_ledger_cylinders(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_LedgerCylinders_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    seg = 16 if is_high else 10
    # Base mount disc + twin stepped calibrated ledger drums with thin blue rings
    add_cyl(bm, seg, 0.38, 0.36, 0.06, Matrix.Translation((0, 0, 0.03)), 2)
    for x, h in ((-0.16, 0.44), (0.16, 0.62)):
        add_cyl(bm, seg, 0.12, 0.12, h, Matrix.Translation((x, 0, 0.06 + h * 0.5)), 0)
        add_cyl(bm, seg, 0.132, 0.132, 0.04, Matrix.Translation((x, 0, 0.08 + h * 0.78)), 1)
        add_cyl(bm, seg, 0.126, 0.126, 0.02, Matrix.Translation((x, 0, 0.08 + h * 0.48)), 4, cap_ends=False)
    return _finish_prop(cname, "Prop_LedgerCylinders", bm, make_mat_list(mats), col, 0.005, is_high)


def build_prop_retail_prism(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_RetailPrism_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    add_cyl(bm, 12 if is_high else 8, 0.30, 0.26, 0.07, Matrix.Translation((0, 0, 0.035)), 2)
    for x, z, sc in ((-0.22, 0.28, 0.13), (0.0, 0.42, 0.17), (0.22, 0.28, 0.13)):
        ret = bmesh.ops.create_icosphere(bm, subdivisions=0, radius=sc)
        for v in ret["verts"]:
            v.co.z *= 1.35
            v.co.x += x
            v.co.z += z
            for f in v.link_faces:
                f.material_index = 1 if z < 0.35 else 5
    return _finish_prop(cname, "Prop_RetailPrism", bm, make_mat_list(mats), col, 0.0, False)


def build_prop_archive_plinths(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_ArchivePlinths_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    add_box(bm, Matrix.Translation((0, 0, 0.03)) @ Matrix.Diagonal((0.72, 0.40, 0.06, 1.0)), 2)
    for x, h in ((-0.19, 0.48), (0.19, 0.68)):
        add_box(bm, Matrix.Translation((x, 0, 0.06 + h * 0.5)) @ Matrix.Diagonal((0.24, 0.24, h, 1.0)), 0)
        add_box(bm, Matrix.Translation((x, 0, 0.08 + h)) @ Matrix.Diagonal((0.26, 0.26, 0.05, 1.0)), 1)
        add_box(bm, Matrix.Translation((x, 0.125, 0.06 + h * 0.65)) @ Matrix.Diagonal((0.14, 0.02, 0.03, 1.0)), 4)
    return _finish_prop(cname, "Prop_ArchivePlinths", bm, make_mat_list(mats), col, 0.006, is_high)


def build_prop_signal_mast(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_SignalMast_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    seg = 12 if is_high else 8
    add_cyl(bm, seg, 0.22, 0.16, 0.10, Matrix.Translation((0, 0, 0.05)), 2)
    add_cyl(bm, seg, 0.08, 0.04, 0.72, Matrix.Translation((0, 0, 0.46)), 1)
    for hz, w in ((0.38, 0.42), (0.58, 0.30)):
        add_box(bm, Matrix.Translation((0, 0, hz)) @ Matrix.Diagonal((w, 0.04, 0.04, 1.0)), 1)
    add_cyl(bm, 8, 0.09, 0.03, 0.14, Matrix.Translation((0, 0, 0.88)), 5)
    return _finish_prop(cname, "Prop_SignalMast", bm, make_mat_list(mats), col, 0.004, is_high)


def build_prop_task_node_ring(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_TaskNodeRing_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    rseg = 24 if is_high else 12
    for i in range(rseg):
        a = (i / rseg) * math.pi * 2
        m = Matrix.Translation((math.cos(a) * 0.34, math.sin(a) * 0.34, 0.26)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Diagonal((0.045, 0.10, 0.045, 1.0))
        add_box(bm, m, 1)
    for k in range(4):
        a = (k / 4) * math.pi * 2
        add_box(bm, Matrix.Translation((math.cos(a) * 0.34, math.sin(a) * 0.34, 0.26)) @ Matrix.Diagonal((0.10, 0.10, 0.10, 1.0)), 0)
    ret = bmesh.ops.create_icosphere(bm, subdivisions=0, radius=0.12)
    for v in ret["verts"]:
        v.co.z += 0.26
        for f in v.link_faces:
            f.material_index = 5
    return _finish_prop(cname, "Prop_TaskNodeRing", bm, make_mat_list(mats), col, 0.0, False)


def build_prop_brand_pylon(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_BrandPylon_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    add_cyl(bm, 6, 0.26, 0.14, 0.68, Matrix.Translation((0, 0, 0.36)), 1)
    add_cyl(bm, 6, 0.28, 0.26, 0.08, Matrix.Translation((0, 0, 0.06)), 0)
    add_box(bm, Matrix.Translation((0, 0.18, 0.36)) @ Matrix.Diagonal((0.04, 0.04, 0.44, 1.0)), 4)
    return _finish_prop(cname, "Prop_BrandPylon", bm, make_mat_list(mats), col, 0.005, is_high)


def build_prop_glass_panels(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_GlassPanels_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    add_box(bm, Matrix.Translation((0, 0, 0.04)) @ Matrix.Diagonal((0.58, 0.28, 0.08, 1.0)), 2)
    for sx, h, rot in ((-0.16, 0.50, 0.28), (0.16, 0.58, -0.28)):
        m = Matrix.Translation((sx, 0, 0.08 + h * 0.5)) @ Matrix.Rotation(rot, 4, "Z")
        add_box(bm, m @ Matrix.Diagonal((0.26, 0.04, h, 1.0)), 1)
        add_box(bm, m @ Matrix.Translation((0, 0.025, 0)) @ Matrix.Diagonal((0.18, 0.015, h * 0.82, 1.0)), 4)
    return _finish_prop(cname, "Prop_GlassPanels", bm, make_mat_list(mats), col, 0.005, is_high)


def build_prop_stock_shuttles(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_StockShuttles_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    add_box(bm, Matrix.Translation((0, 0, 0.03)) @ Matrix.Diagonal((0.66, 0.42, 0.06, 1.0)), 2)
    for sx, h in ((-0.17, 0.24), (0.17, 0.34)):
        add_box(bm, Matrix.Translation((sx, 0, 0.06 + h * 0.5)) @ Matrix.Diagonal((0.24, 0.30, h, 1.0)), 1)
        add_box(bm, Matrix.Translation((sx, 0.155, 0.06 + h * 0.5)) @ Matrix.Diagonal((0.16, 0.02, 0.03, 1.0)), 4)
    return _finish_prop(cname, "Prop_StockShuttles", bm, make_mat_list(mats), col, 0.005, is_high)


def build_prop_dispatch_cube(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_DispatchCube_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    rot = Matrix.Translation((0, 0, 0.34)) @ Matrix.Rotation(0.35, 4, "X") @ Matrix.Rotation(0.55, 4, "Z")
    add_box(bm, rot @ Matrix.Diagonal((0.36, 0.36, 0.36, 1.0)), 0)
    add_box(bm, rot @ Matrix.Diagonal((0.38, 0.38, 0.05, 1.0)), 4)
    add_box(bm, rot @ Matrix.Diagonal((0.39, 0.12, 0.39, 1.0)), 1)
    return _finish_prop(cname, "Prop_DispatchCube", bm, make_mat_list(mats), col, 0.008, is_high)


def build_prop_showcase_pedestal(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_ShowcasePedestal_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    seg = 16 if is_high else 10
    add_cyl(bm, seg, 0.36, 0.32, 0.16, Matrix.Translation((0, 0, 0.08)), 0)
    add_cyl(bm, seg, 0.33, 0.33, 0.02, Matrix.Translation((0, 0, 0.17)), 4, cap_ends=False)
    add_cyl(bm, seg, 0.22, 0.18, 0.16, Matrix.Translation((0, 0, 0.26)), 1)
    add_cyl(bm, seg, 0.10, 0.08, 0.12, Matrix.Translation((0, 0, 0.40)), 5)
    return _finish_prop(cname, "Prop_ShowcasePedestal", bm, make_mat_list(mats), col, 0.005, is_high)


def build_prop_botanical_plates(lod: str, mats: dict):
    is_high = lod == "high"
    cname = f"Prop_BotanicalPlates_{lod}"
    col = ensure_collection(cname)
    bm = bmesh.new()
    add_cyl(bm, 8, 0.06, 0.04, 0.54, Matrix.Translation((0, 0, 0.27)), 2)
    for idx in range(3):
        z = 0.16 + idx * 0.17
        x = (idx - 1) * 0.12
        m = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(0.22, 4, "X") @ Matrix.Rotation(idx * 0.45, 4, "Z")
        add_cyl(bm, 6, 0.24 - idx * 0.04, 0.22 - idx * 0.04, 0.036, m, 1)
        add_cyl(bm, 6, 0.14 - idx * 0.02, 0.14 - idx * 0.02, 0.042, m, 4)
    return _finish_prop(cname, "Prop_BotanicalPlates", bm, make_mat_list(mats), col, 0.004, is_high)
