"""I01 and P03: opens the exchange arm in Blender, bends it, saves, reopens and exports it.

Run by scripts/probe-blender.sh. Every stage is measured against fixtures/arm-landmarks.json, worked out by hand.
"""

import json
import sys
from pathlib import Path

import bpy  # type: ignore[import-not-found]  # only exists inside Blender
from mathutils import Quaternion, Vector  # type: ignore[import-not-found]

SOURCE, RECORD, OUT = (Path(p) for p in sys.argv[sys.argv.index("--") + 1 :])
SAME_PLACE_METRES = 0.00001
FRAMES_PER_SECOND = 30
CLIP = "LimbPose"
CLIP_FRAMES = (0, 1)
EXPORT = {
    "export_format": "GLB",
    "export_yup": True,
    "export_skins": True,
    "export_extras": True,
    "export_animations": True,
    "export_animation_mode": "ACTIONS",
    "export_force_sampling": True,
    "export_rest_position_armature": True,
    "export_armature_object_remove": True,
}

record = json.loads(RECORD.read_text())


def blender(p):
    """glTF has Y up, Blender has Z up."""
    return Vector((p[0], -p[2], p[1]))


def scene():
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    skin = next(o for o in bpy.data.objects if o.type == "MESH" and o.parent == arm)
    return arm, skin


def rest_vertices(skin):
    """The vertex at each marked point, found by its place at rest."""
    found = {}
    for name, place in record["landmarks"].items():
        want = blender(place["rest"])
        near = min(skin.data.vertices, key=lambda v: (v.co - want).length)
        if (near.co - want).length > SAME_PLACE_METRES:
            raise SystemExit(f"no vertex at {name}")
        found[name] = near.index
    return found


def measure(stage, pose):
    arm, skin = scene()
    vertices = rest_vertices(skin)
    bpy.context.view_layer.update()
    shown = skin.evaluated_get(bpy.context.evaluated_depsgraph_get())
    joints = max(
        ((arm.matrix_world @ arm.pose.bones[n].head) - blender(p[pose])).length for n, p in record["joints"].items()
    )
    points = max(
        ((shown.matrix_world @ shown.data.vertices[vertices[n]].co) - blender(p[pose])).length
        for n, p in record["landmarks"].items()
    )
    print(f"PROBE {stage}: joints within {joints * 1000:.6f} mm, skin within {points * 1000:.6f} mm")


def bend():
    arm, _ = scene()
    for name, (x, y, z, w) in record["bend"].items():
        bone = arm.pose.bones[name]
        own = bone.bone.matrix_local.to_3x3()
        turn = own.inverted() @ Quaternion((w, *blender((x, y, z)))).to_matrix() @ own
        bone.rotation_mode = "QUATERNION"
        bone.rotation_quaternion = turn.to_quaternion()
        for frame in CLIP_FRAMES:
            bone.keyframe_insert("rotation_quaternion", frame=frame)
    arm.animation_data.action.name = CLIP


def survived():
    arm, skin = scene()
    material = skin.data.materials[0]
    colour = material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value
    weights = {tuple(round(g.weight, 4) for g in v.groups if g.weight) for v in skin.data.vertices}
    print("PROBE bones:", {b.name: b.parent.name if b.parent else None for b in arm.data.bones})
    print("PROBE weights:", sorted(weights))
    print("PROBE material:", material.name, [round(c, 4) for c in colour])
    print("PROBE marks:", "kept" if "landmarks" in skin.data or "landmarks" in skin else "lost")


bpy.ops.wm.read_factory_settings(use_empty=True)
print("PROBE version:", bpy.app.version_string, bpy.app.build_hash.decode())
bpy.context.scene.render.fps = FRAMES_PER_SECOND
bpy.context.scene.frame_start, bpy.context.scene.frame_end = CLIP_FRAMES
bpy.ops.import_scene.gltf(filepath=str(SOURCE))
survived()
measure("opened at rest", "rest")
bend()
measure("bent", "bent")
project = str(OUT / "arm.blend")
bpy.ops.wm.save_as_mainfile(filepath=project)
bpy.ops.wm.open_mainfile(filepath=project)
measure("saved and reopened", "bent")
bpy.ops.export_scene.gltf(filepath=str(OUT / "arm-from-blender.glb"), **EXPORT)
print("PROBE settings:", EXPORT)
