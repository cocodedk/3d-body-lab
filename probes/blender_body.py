"""I02 to I10: opens a character that comes from the studio in Blender, turns some of its joints, saves, reopens and exports it.

Run by scripts/check-blender.mjs and scripts/check-native.mjs. Says what it measures at each stage in <out>.json; the script compares.
"""

import json
import sys
from pathlib import Path

import bpy  # type: ignore[import-not-found]  # only exists inside Blender

sys.path.insert(0, str(Path(__file__).parent))
from bones import CLIP_FRAMES, begin, key_turn, measure, open_glb, save_and_reopen

SOURCE, EDITS, OUT = (Path(p) for p in sys.argv[sys.argv.index("--") + 1 :])


begin()
open_glb(SOURCE)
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
