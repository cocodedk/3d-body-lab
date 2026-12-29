"""Run with Blender in background factory mode and two GLB paths after --."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Quaternion

if not bpy.app.background or not bpy.app.factory_startup:
    raise RuntimeError("Use --background --factory-startup for this isolated probe")
args = sys.argv[sys.argv.index("--") + 1:]
source, result = [Path(p).resolve() for p in args[:2]]
if result.exists():
    raise FileExistsError(result)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
assert set(bpy.context.scene.objects.keys()) == {"Eye.L", "Eye.R"}
# Optional known edit in Blender Z-up coordinates. World +Z corresponds to glTF +Y.
if "--edit" in args:
    eye = bpy.data.objects["Eye.L"]
    eye.rotation_mode = 'QUATERNION'
    eye.rotation_quaternion = Quaternion((0, 0, 1), math.radians(12))
bpy.ops.export_scene.gltf(filepath=str(result), export_format="GLB", export_animations=False)
assert result.is_file()
