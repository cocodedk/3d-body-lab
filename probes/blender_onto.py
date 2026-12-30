"""I06 and I07: puts the pose that came back from the studio onto the character it was made with, in its own Blender project.

Run by scripts/check-native.mjs. There the character still has its driver, so its own correction follows the new pose.
"""

import json
import sys
from pathlib import Path

import bpy  # type: ignore[import-not-found]  # only exists inside Blender

sys.path.insert(0, str(Path(__file__).parent))
from bones import CLIP_FRAMES, measure, show_clip

PROJECT, RETURNED, OUT = (Path(p) for p in sys.argv[sys.argv.index("--") + 1 :])

bpy.ops.wm.open_mainfile(filepath=str(PROJECT))
own = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(RETURNED))
for guest in set(bpy.data.objects) - own:
    bpy.data.objects.remove(guest)
show_clip()
bpy.context.scene.frame_set(CLIP_FRAMES[1])
OUT.write_text(json.dumps(measure()))
