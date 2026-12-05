import math
import os
import bpy
import bmesh
from mathutils import Vector

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(REPO_ROOT, "public", "models")
PREVIEWS_DIR = os.path.join(REPO_ROOT, "docs", "previews")
FALLBACK_DIR = os.path.join(REPO_ROOT, "public", "fallback")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_collection(name: str):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link_to_collection(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def wire_vertex_ao_material(mat, base_rgba):
    """Wires the 'Col' vertex color attribute into Principled BSDF Base Color so glTF exports COLOR_0."""
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    vcol = nt.nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    mix.inputs["A"].default_value = base_rgba
    nt.links.new(vcol.outputs["Color"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])


def create_citadel_materials():
    """Shared PBR materials tuned for obsidian, brushed silver, and restrained blue seams."""
    mats = {}

    # 1. Obsidian (near-black, slightly glossy metallic armor)
    m_obs = bpy.data.materials.new("Citadel_Obsidian")
    m_obs.use_nodes = True
    bsdf = m_obs.node_tree.nodes["Principled BSDF"]
    obs_color = (0.014, 0.019, 0.032, 1.0)
    bsdf.inputs["Base Color"].default_value = obs_color
    bsdf.inputs["Metallic"].default_value = 0.78
    bsdf.inputs["Roughness"].default_value = 0.22
    wire_vertex_ao_material(m_obs, obs_color)
    mats["obsidian"] = m_obs

    # 2. Brushed Silver Metal (high metalness, bright crisp catchlights on dark bg)
    m_sil = bpy.data.materials.new("Citadel_BrushedSilver")
    m_sil.use_nodes = True
    bsdf = m_sil.node_tree.nodes["Principled BSDF"]
    sil_color = (0.82, 0.87, 0.94, 1.0)
    bsdf.inputs["Base Color"].default_value = sil_color
    bsdf.inputs["Metallic"].default_value = 0.94
    bsdf.inputs["Roughness"].default_value = 0.30
    wire_vertex_ao_material(m_sil, sil_color)
    mats["silver"] = m_sil

    # 3. Dark Slate (structural housings & secondary plinth trims)
    m_slate = bpy.data.materials.new("Citadel_Slate")
    m_slate.use_nodes = True
    bsdf = m_slate.node_tree.nodes["Principled BSDF"]
    slate_color = (0.042, 0.064, 0.115, 1.0)
    bsdf.inputs["Base Color"].default_value = slate_color
    bsdf.inputs["Metallic"].default_value = 0.72
    bsdf.inputs["Roughness"].default_value = 0.34
    wire_vertex_ao_material(m_slate, slate_color)
    mats["slate"] = m_slate

    # 3b. Recessed Groove Matte Obsidian (panel lines, cable conduits, cylinder sleeves)
    m_recess = bpy.data.materials.new("Citadel_Recess")
    m_recess.use_nodes = True
    bsdf = m_recess.node_tree.nodes["Principled BSDF"]
    rec_color = (0.008, 0.012, 0.022, 1.0)
    bsdf.inputs["Base Color"].default_value = rec_color
    bsdf.inputs["Metallic"].default_value = 0.38
    bsdf.inputs["Roughness"].default_value = 0.52
    wire_vertex_ao_material(m_recess, rec_color)
    mats["recess"] = m_recess

    # 4. Restrained Electric Blue Emission (stays rich electric blue under Filmic/ACES)
    m_blue = bpy.data.materials.new("Citadel_ElectricBlue")
    m_blue.use_nodes = True
    bsdf = m_blue.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.02, 0.32, 1.0, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.08
    bsdf.inputs["Roughness"].default_value = 0.16
    bsdf.inputs["Emission Color"].default_value = (0.02, 0.35, 1.0, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 1.9
    mats["blue_glow"] = m_blue

    # 5. Core Heart Saturated Electric-Blue Emission (visible through obsidian crystal seams)
    m_heart = bpy.data.materials.new("Citadel_CoreHeartGlow")
    m_heart.use_nodes = True
    bsdf = m_heart.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.015, 0.30, 1.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.12
    bsdf.inputs["Emission Color"].default_value = (0.02, 0.36, 1.0, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 1.75
    mats["heart_glow"] = m_heart

    return mats


def add_bevel(obj, width=0.015, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(28)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def set_smooth_by_angle(obj, angle_deg=34):
    mesh = obj.data
    for poly in mesh.polygons:
        poly.use_smooth = True
    bm = bmesh.new()
    bm.from_mesh(mesh)
    angle_rad = math.radians(angle_deg)
    for edge in bm.edges:
        if len(edge.link_faces) == 2:
            edge.smooth = edge.link_faces[0].normal.angle(edge.link_faces[1].normal, 0.0) <= angle_rad
        else:
            edge.smooth = False
    bm.to_mesh(mesh)
    bm.free()


def make_mesh_object(name: str, bm, mat, col, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    link_to_collection(obj, col)
    if mat:
        obj.data.materials.append(mat)
    if smooth:
        set_smooth_by_angle(obj)
    return obj


def bake_vertex_ao(objs, ao_distance=0.85, min_ao=0.55):
    """
    Fast ray-cast hemispherical ambient occlusion baked into glTF COLOR_0 vertex colors
    so dark obsidian crevices and brushed silver grooves retain crisp grounding at zero texture bytes.
    """
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()

    # 8 well-distributed local normal-hemisphere sample directions
    sample_dirs = [
        Vector((0.0, 0.0, 1.0)),
        Vector((0.65, 0.0, 0.76)),
        Vector((-0.65, 0.0, 0.76)),
        Vector((0.0, 0.65, 0.76)),
        Vector((0.0, -0.65, 0.76)),
        Vector((0.55, 0.55, 0.62)),
        Vector((-0.55, 0.55, 0.62)),
        Vector((0.55, -0.55, 0.62)),
    ]

    for obj in objs:
        if obj.type != "MESH":
            continue
        mesh = obj.data
        mat_world = obj.matrix_world
        rot_world = mat_world.to_3x3()

        color_attr = mesh.color_attributes.get("Col")
        if color_attr is None:
            color_attr = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        mesh.color_attributes.active_color = color_attr

        # Cache AO per vertex index
        vert_ao = [1.0] * len(mesh.vertices)
        for vi, v in enumerate(mesh.vertices):
            wp = mat_world @ v.co
            wn = (rot_world @ v.normal).normalized()
            if wn.length_squared < 1e-6:
                continue

            # Construct orthonormal tangent basis around world normal
            ref = Vector((0, 0, 1)) if abs(wn.z) < 0.9 else Vector((1, 0, 0))
            tangent = wn.cross(ref).normalized()
            bitangent = wn.cross(tangent).normalized()

            hits = 0
            origin = wp + wn * 0.008
            for sd in sample_dirs:
                ray_dir = (tangent * sd.x + bitangent * sd.y + wn * sd.z).normalized()
                hit, _, _, _, _, _ = scene.ray_cast(depsgraph, origin, ray_dir, distance=ao_distance)
                if hit:
                    hits += 1
            raw_ao = 1.0 - (hits / len(sample_dirs)) * (1.0 - min_ao)
            vert_ao[vi] = max(min_ao, min(1.0, raw_ao))

        for poly in mesh.polygons:
            for li in poly.loop_indices:
                vi = mesh.loops[li].vertex_index
                c = vert_ao[vi]
                color_attr.data[li].color = (c, c, c, 1.0)


def count_collection_tris(col_name: str) -> int:
    col = bpy.data.collections[col_name]
    total = 0
    for obj in col.objects:
        if obj.type != "MESH":
            continue
        depsgraph = bpy.context.evaluated_depsgraph_get()
        eval_obj = obj.evaluated_get(depsgraph)
        mesh = eval_obj.to_mesh()
        mesh.calc_loop_triangles()
        total += len(mesh.loop_triangles)
        eval_obj.to_mesh_clear()
    return total


def export_draco_glb(col_name: str, filename: str) -> tuple[str, int, float]:
    os.makedirs(MODELS_DIR, exist_ok=True)
    out_path = os.path.join(MODELS_DIR, filename)
    tris = count_collection_tris(col_name)

    bpy.ops.object.select_all(action="DESELECT")
    col = bpy.data.collections[col_name]
    for obj in col.objects:
        obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_materials="EXPORT",
        export_yup=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=12,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=10,
        export_draco_color_quantization=8,
    )
    size_kb = os.path.getsize(out_path) / 1024.0
    print(f"[GLB] {filename}: {tris} tris, {size_kb:.1f} KB")
    return out_path, tris, size_kb


def make_empty(name: str, location=(0, 0, 0), col=None, parent=None):
    empty = bpy.data.objects.new(name, None)
    empty.empty_display_type = "PLAIN_AXES"
    empty.empty_display_size = 0.25
    empty.location = location
    if col:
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


def wrap_collection_under_root(col_name: str, root_name: str, bake_ao=True):
    col = bpy.data.collections[col_name]
    existing = list(col.objects)
    root = make_empty(root_name, (0, 0, 0), col)
    meshes = []
    for obj in existing:
        if obj.parent is None:
            obj.parent = root
        if obj.type == "MESH":
            meshes.append(obj)
    if bake_ao and meshes:
        bake_vertex_ao(meshes)
    return root, count_collection_tris(col_name)


def export_collections_bundle(col_names: list[str], filename: str):
    os.makedirs(MODELS_DIR, exist_ok=True)
    out_path = os.path.join(MODELS_DIR, filename)
    total_tris = 0
    bpy.ops.object.select_all(action="DESELECT")
    for cname in col_names:
        ctris = count_collection_tris(cname)
        total_tris += ctris
        print(f"  [ASSET] {cname}: {ctris} tris")
        for obj in bpy.data.collections[cname].objects:
            obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_materials="EXPORT",
        export_yup=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=12,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=10,
        export_draco_color_quantization=8,
    )
    size_kb = os.path.getsize(out_path) / 1024.0
    print(f"[BUNDLE] {filename}: {total_tris} tris, {size_kb:.1f} KB")
    return out_path, total_tris, size_kb
