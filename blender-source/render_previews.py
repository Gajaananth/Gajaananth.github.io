import math
import os
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from citadel_materials import (
    PREVIEWS_DIR,
    reset_scene,
    create_citadel_materials,
)
from build_core import build_core_lod
from build_foundry_arm import build_foundry_arm_lod, build_prop_map_pin_ring
from build_signal_tower import build_signal_tower_lod, build_beacon_pylon_lod


def setup_studio_render(scene):
    scene.render.engine = (
        "BLENDER_EEVEE_NEXT"
        if "BLENDER_EEVEE_NEXT"
        in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
        else "BLENDER_EEVEE"
    )
    scene.render.resolution_x = 960
    scene.render.resolution_y = 720

    world = bpy.data.worlds.new("PreviewWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.006, 0.010, 0.022, 1.0)
    bg.inputs["Strength"].default_value = 1.2

    def add_light(name, kind, loc, energy, color, size=4.0):
        ldata = bpy.data.lights.new(name=name, type=kind)
        ldata.energy = energy
        ldata.color = color
        if hasattr(ldata, "size"):
            ldata.size = size
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = loc
        scene.collection.objects.link(lobj)
        return lobj

    # Key silver light + electric-blue rim light + upper crown fill
    add_light("Key_Silver", "AREA", (6.5, -8.0, 9.5), 1400, (0.86, 0.93, 1.0), 5.5)
    add_light("Rim_Blue", "AREA", (-7.5, 6.5, 9.5), 1100, (0.22, 0.68, 1.0), 5.0)
    add_light("Fill_Soft", "POINT", (0, -7.0, 3.5), 320, (0.50, 0.68, 1.0))
    add_light("Upper_Crown", "AREA", (4.0, -9.0, 16.0), 1000, (0.88, 0.95, 1.0), 4.5)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 38
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam


def shoot(cam, scene, loc, target, out_name):
    cam.location = Vector(loc)
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(PREVIEWS_DIR, out_name)
    bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(PREVIEWS_DIR, exist_ok=True)
    targets = set(sys.argv[sys.argv.index("--") + 1 :]) if "--" in sys.argv else {"core", "arm", "tower"}

    if "core" in targets:
        # 1. Core renders (front, 45°, close-up)
        reset_scene()
        mats = create_citadel_materials()
        build_core_lod("high", mats)
        cam = setup_studio_render(bpy.context.scene)
        shoot(cam, bpy.context.scene, (0, -7.2, 0.1), (0, 0, 0), "core-front.png")
        shoot(cam, bpy.context.scene, (5.2, -5.2, 2.2), (0, 0, 0), "core-45.png")
        shoot(cam, bpy.context.scene, (1.8, -3.1, 0.6), (0, 0, 0), "core-closeup.png")

    if "arm" in targets:
        # 2. Foundry Arm + Map-Pin Ring prop renders (front, 45°, close-up)
        reset_scene()
        mats = create_citadel_materials()
        build_foundry_arm_lod("high", mats)
        build_prop_map_pin_ring("high", mats)
        # Attach prop cleanly under Socket_Payload for preview render
        socket = bpy.data.objects["Socket_Payload"]
        for o in bpy.data.collections["PropMapPinRing_high"].objects:
            if not o.parent:
                o.parent = socket
                o.location = (0, 0, 0.08)
        cam = setup_studio_render(bpy.context.scene)
        shoot(cam, bpy.context.scene, (0, -6.2, 1.55), (0, 0, 1.5), "arm-front.png")
        shoot(cam, bpy.context.scene, (4.4, -4.4, 2.35), (0, 0, 1.5), "arm-45.png")
        shoot(cam, bpy.context.scene, (1.7, -2.2, 1.9), (0, 0.25, 1.45), "arm-closeup.png")

    if "tower" in targets:
        # 3. Signal Tower + 4 Beacon Pylons renders (front, 45°, close-up)
        reset_scene()
        mats = create_citadel_materials()
        build_signal_tower_lod("high", mats)
        build_beacon_pylon_lod("high", mats)
        base_pylon = [o for o in bpy.data.collections["BeaconPylon_high"].objects if not o.parent]
        for i in range(4):
            ang = (i / 4) * math.pi * 2 + math.pi * 0.25
            px, py = math.cos(ang) * 5.6, math.sin(ang) * 5.6
            for src in base_pylon:
                dup = src.copy()
                dup.data = src.data
                bpy.context.scene.collection.objects.link(dup)
                dup.location = (px, py, 0.0)
        for src in base_pylon:
            src.hide_render = True
        cam = setup_studio_render(bpy.context.scene)
        shoot(cam, bpy.context.scene, (0, -24.5, 7.5), (0, 0, 7.2), "tower-front.png")
        shoot(cam, bpy.context.scene, (16.5, -18.5, 10.5), (0, 0, 7.0), "tower-45.png")
        shoot(cam, bpy.context.scene, (4.8, -6.4, 13.4), (0, 0, 11.4), "tower-closeup.png")


if __name__ == "__main__":
    main()
