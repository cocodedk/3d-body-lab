"""I02, I03, I08 and I09: opens the studio's body in Blender, turns some of its joints, saves, reopens and exports it.

Run by scripts/check-blender.mjs. Says what it measures at each stage in <out>.json; the script compares.
"""

import json
import sys
from pathlib import Path

import bpy  # type: ignore[import-not-found]  # only exists inside Blender

sys.path.insert(0, str(Path(__file__).parent))
from bones import (
    CLIP_FRAMES,
    FROM_BLENDER,
    TO_BLENDER,
    begin,
    character,
    key_turn,
    save_and_reopen,
)

SOURCE, EDITS, OUT = (Path(p) for p in sys.argv[sys.argv.index("--") + 1 :])


def measure(position="POSE", keys_off=False):
    """Every joint and every point of the skin as Blender shows them then, in the axes of the file."""
    arm, skin = character()
    arm.data.pose_position = position
    for key in skin.data.shape_keys.key_blocks[1:] if skin.data.shape_keys else []:
        key.mute = keys_off
    bpy.context.view_layer.update()
    shown = skin.evaluated_get(bpy.context.evaluated_depsgraph_get())
    joints = {}
    for b in arm.pose.bones:
        turn = (b.matrix @ b.bone.matrix_local.inverted()).to_3x3()
        w, x, y, z = (FROM_BLENDER @ turn @ TO_BLENDER).to_quaternion()
        joints[b.name] = [*(FROM_BLENDER @ (arm.matrix_world @ b.head)), x, y, z, w]
    points = [n for v in shown.data.vertices for n in FROM_BLENDER @ (shown.matrix_world @ v.co)]
    return {"joints": joints, "points": points}


begin()
bpy.ops.import_scene.gltf(filepath=str(SOURCE))
bpy.context.scene.frame_set(CLIP_FRAMES[0])
stages = {"rest": measure("REST", keys_off=True), "opened": measure()}
for joint, turn in json.loads(EDITS.read_text()).items():
    key_turn(joint, turn)
save_and_reopen(OUT.with_suffix(".blend"))
bpy.context.scene.frame_set(CLIP_FRAMES[1])
stages["key off"] = measure(keys_off=True)
stages["reopened"] = measure()
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_animation_mode="ACTIONS")
OUT.with_suffix(".json").write_text(json.dumps({"version": bpy.app.version_string, **stages}))
