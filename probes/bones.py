"""What the Blender probes share: the axes of a glTF file, the one skinned character of a scene, and keying a joint."""

import bpy  # type: ignore[import-not-found]  # only exists inside Blender
from mathutils import Matrix, Quaternion  # type: ignore[import-not-found]

FRAMES_PER_SECOND = 30
# The clip of the studio, LimbPose, holds one pose over these frames.
CLIP_FRAMES = (0, 1)
# glTF has Y up, Blender has Z up.
FROM_BLENDER = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
TO_BLENDER = FROM_BLENDER.transposed()


def begin():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FRAMES_PER_SECOND
    bpy.context.scene.frame_start, bpy.context.scene.frame_end = CLIP_FRAMES


def character():
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    return arm, next(o for o in bpy.data.objects if o.type == "MESH" and o.parent == arm)


def key_turn(name, numbers):
    """Turns a joint against the one before it, as an artist does. The turn is x, y, z, w in the axes of the file."""
    x, y, z, w = numbers
    bone = character()[0].pose.bones[name]
    own = bone.bone.matrix_local.to_3x3()
    turn = own.inverted() @ TO_BLENDER @ Quaternion((w, x, y, z)).to_matrix() @ FROM_BLENDER @ own
    bone.rotation_mode = "QUATERNION"
    bone.rotation_quaternion = turn.to_quaternion()
    for frame in CLIP_FRAMES:
        bone.keyframe_insert("rotation_quaternion", frame=frame)


def save_and_reopen(path):
    bpy.ops.wm.save_as_mainfile(filepath=str(path))
    bpy.ops.wm.open_mainfile(filepath=str(path))
