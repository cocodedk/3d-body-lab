"""I01 and P03: opens the exchange arm in Blender, bends it, saves, reopens and exports it.

Run by scripts/probe-blender.sh. Every stage is measured against fixtures/arm-landmarks.json, worked out by hand.
"""

import json
import sys
from pathlib import Path

import bpy  # type: ignore[import-not-found]  # only exists inside Blender
from mathutils import Vector  # type: ignore[import-not-found]

sys.path.insert(0, str(Path(__file__).parent))
from bones import TO_BLENDER, begin, character, key_turn, save_and_reopen

SOURCE, RECORD, OUT = (Path(p) for p in sys.argv[sys.argv.index("--") + 1 :])
SAME_PLACE_METRES = 0.00001
CLIP = "LimbPose"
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
    return TO_BLENDER @ Vector(p)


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
    arm, skin = character()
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
    for name, turn in record["bend"].items():
        key_turn(name, turn)
    character()[0].animation_data.action.name = CLIP


def survived():
    arm, skin = character()
    material = skin.data.materials[0]
    colour = material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value
    weights = {tuple(round(g.weight, 4) for g in v.groups if g.weight) for v in skin.data.vertices}
    print("PROBE bones:", {b.name: b.parent.name if b.parent else None for b in arm.data.bones})
    print("PROBE weights:", sorted(weights))
    print("PROBE material:", material.name, [round(c, 4) for c in colour])
    print("PROBE marks:", "kept" if "landmarks" in skin.data or "landmarks" in skin else "lost")


begin()
print("PROBE version:", bpy.app.version_string, bpy.app.build_hash.decode())
bpy.ops.import_scene.gltf(filepath=str(SOURCE))
survived()
measure("opened at rest", "rest")
bend()
measure("bent", "bent")
save_and_reopen(OUT / "arm.blend")
measure("saved and reopened", "bent")
bpy.ops.export_scene.gltf(filepath=str(OUT / "arm-from-blender.glb"), **EXPORT)
print("PROBE settings:", EXPORT)
